"""KIT-002 · writes a part as a small, plain .glb straight from its Blender meshes.

Why not Blender's own exporter: this one writes only what the game draws, and says exactly how.
    positions, normals    32-bit floats, in metres, +Y up, front facing +Z
    light and shade       COLOR_0, four bytes a vertex (the shade the kernel worked out; glTF multiplies it into the colour)
    UVs                   only where asked: the closest level, and any face that carries a picture
    one primitive         for each material of each node; vertices that are the same are written once
    pictures              the labels' PNGs, inside the file
Nothing in it needs an extension, so any glTF 2.0 reader can open it. The same meshes go into the source .blend.

Owner: Fable (visual direction).
"""
import json, struct
import numpy as np
from . import mats

F32, U8, U16, U32 = 5126, 5121, 5123, 5125


def _yup(a):      # Blender (x, y, z) -> glTF (x, z, -y)
    out = np.empty_like(a); out[:, 0] = a[:, 0]; out[:, 1] = a[:, 2]; out[:, 2] = -a[:, 1]; return out


def mesh_arrays(me):
    """Per face-corner arrays of a Blender mesh, and its triangles as corner numbers with their material slots."""
    me.calc_loop_triangles(); nl, nt = len(me.loops), len(me.loop_triangles)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    vi = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", vi)
    nrm = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get("vector", nrm)
    uv = np.zeros(nl * 2, np.float32)
    if me.uv_layers: me.uv_layers[0].data.foreach_get("uv", uv)
    col = np.ones(nl * 4, np.float32)
    if "Col" in me.color_attributes: me.color_attributes["Col"].data.foreach_get("color", col)
    tri = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", tri); tm = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", tm)
    return _yup(co[vi]), _yup(nrm.reshape(-1, 3)), uv.reshape(-1, 2), col.reshape(-1, 4)[:, 0], tri.reshape(-1, 3), tm


def write(path, root, extras, nodes, anchors, pictures, uvs=True, generator="td_kit2"):
    """nodes: [(name, mesh, pivot in Blender metres, its material names in slot order)]. anchors: [(name, place in Blender metres,
    rotation (x, y, z, w) in glTF or None, extras)]. pictures: {name: PNG bytes}. uvs: write UVs on every face, not only on pictures.
    Returns what was written: triangles, vertices, bytes."""
    buf = bytearray(); views, accessors, meshes, gnodes = [], [], [], []; used_mats = {}; used_pics = {}; images, textures = [], []

    def view(data, target=None):
        while len(buf) % 4: buf.append(0)
        v = {"buffer": 0, "byteOffset": len(buf), "byteLength": len(data)}
        if target: v["target"] = target
        buf.extend(data); views.append(v); return len(views) - 1

    def accessor(arr, ctype, kind, target, norm=False, minmax=False):
        a = {"bufferView": view(arr.tobytes(), target), "componentType": ctype, "count": int(arr.shape[0]), "type": kind}
        if norm: a["normalized"] = True
        if minmax: a["min"] = [float(x) for x in arr.min(axis=0)]; a["max"] = [float(x) for x in arr.max(axis=0)]
        accessors.append(a); return len(accessors) - 1

    def material(name):
        if name not in used_mats:
            key, _, pic = name.partition(":")
            if pic and pic not in used_pics:
                images.append({"bufferView": view(pictures[pic]), "mimeType": "image/png", "name": "k2_" + pic}); textures.append({"sampler": 0, "source": len(images) - 1}); used_pics[pic] = len(textures) - 1
            used_mats[name] = len(used_mats)
        return used_mats[name]
    total_t = total_v = 0; children = []
    for name, me, pivot, materials in nodes:
        P, N, UV, C, tri, tm = mesh_arrays(me); P = np.round(P, 6) + 0.0; N = np.round(N, 4) + 0.0; UV = np.round(UV, 5) + 0.0      # + 0.0: no minus zero
        UV[:, 1] = 1.0 - UV[:, 1]                                   # glTF measures v down from the top
        shade = np.clip(np.round(C * 255.0), 0, 255).astype(np.uint8); prims = []
        for slot in sorted(set(tm.tolist())):
            mname = materials[slot]; pic = ":" in mname; loops = tri[tm == slot].reshape(-1); want_uv = uvs or pic
            want_col = not pic and bool((shade[loops] < 250).any())
            cols = [P[loops], N[loops]] + ([UV[loops]] if want_uv else []) + ([shade[loops, None].astype(np.float32)] if want_col else [])
            rows = np.ascontiguousarray(np.hstack(cols)); seen = {}; order = []; index = np.empty(len(loops), np.uint32)
            for i, key in enumerate(rows.view(np.dtype((np.void, rows.dtype.itemsize * rows.shape[1]))).ravel().tolist()):
                j = seen.get(key)
                if j is None: j = seen[key] = len(order); order.append(i)
                index[i] = j
            pick = loops[np.array(order, np.int64)]; attr = {"POSITION": accessor(P[pick].astype(np.float32), F32, "VEC3", 34962, minmax=True), "NORMAL": accessor(N[pick].astype(np.float32), F32, "VEC3", 34962)}
            if want_uv: attr["TEXCOORD_0"] = accessor(UV[pick].astype(np.float32), F32, "VEC2", 34962)
            if want_col: s = shade[pick]; attr["COLOR_0"] = accessor(np.stack([s, s, s, np.full_like(s, 255)], axis=1), U8, "VEC4", 34962, norm=True)
            small = len(order) <= 65535
            prims.append({"attributes": attr, "indices": accessor(index.astype(np.uint16 if small else np.uint32), U16 if small else U32, "SCALAR", 34963), "material": material(mname)})
            total_t += len(loops) // 3; total_v += len(order)
        meshes.append({"name": name, "primitives": prims}); n = {"name": name, "mesh": len(meshes) - 1}
        if any(abs(c) > 1e-9 for c in pivot): n["translation"] = [round(pivot[0], 6), round(pivot[2], 6), round(-pivot[1], 6)]
        gnodes.append(n); children.append(len(gnodes))
    for name, at, rot, ex in anchors:
        n = {"name": "snap_" + name, "translation": [round(at[0], 6), round(at[2], 6), round(-at[1], 6)]}
        if rot: n["rotation"] = [round(q, 6) for q in rot]
        if ex: n["extras"] = ex
        gnodes.append(n); children.append(len(gnodes))
    rootnode = {"name": root, "children": children}
    if extras: rootnode["extras"] = extras
    doc = {"asset": {"version": "2.0", "generator": generator}, "scene": 0, "scenes": [{"name": "Scene", "nodes": [0]}], "nodes": [rootnode] + gnodes, "meshes": meshes,
           "materials": [mats.gltf(n, used_pics) for n in used_mats], "accessors": accessors, "bufferViews": views}
    if images: doc["images"] = images; doc["textures"] = textures; doc["samplers"] = [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}]
    while len(buf) % 4: buf.append(0)
    doc["buffers"] = [{"byteLength": len(buf)}]
    js = json.dumps(doc, separators=(",", ":")).encode("utf-8"); js += b" " * (-len(js) % 4)
    out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(buf), b"BIN\0") + bytes(buf)
    with open(path, "wb") as f: f.write(out)
    return {"triangles": total_t, "vertices": total_v, "bytes": len(out), "primitives": sum(len(m["primitives"]) for m in meshes), "materials": len(used_mats)}
