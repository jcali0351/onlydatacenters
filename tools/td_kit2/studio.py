"""KIT-002 · the photo studio: a backdrop, soft lights and a camera, for the review pictures of the parts.

Everything is made here in code: no downloaded backdrop or light picture, so nothing to license.
Rendered with Cycles, on the graphics card when there is one.

Owner: Fable (visual direction).
"""
import bpy, math
from mathutils import Vector


def bounds(objects):
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    for o in objects:
        if o.type != "MESH": continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            for a in range(3): lo[a] = min(lo[a], w[a]); hi[a] = max(hi[a], w[a])
    return lo, hi


def cycles(scene, samples=256, size=(1920, 1080), gpu=True):
    scene.render.engine = "CYCLES"; scene.cycles.samples = samples; scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = size; scene.render.resolution_percentage = 100; scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.color_mode = "RGB"; scene.render.image_settings.compression = 90
    try: scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception: pass
    used = "CPU"
    if gpu:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            for kind in ("OPTIX", "CUDA"):
                try: prefs.compute_device_type = kind
                except Exception: continue
                prefs.get_devices(); devs = [d for d in prefs.devices if d.type == kind]
                if devs:
                    for d in prefs.devices: d.use = d.type == kind
                    scene.cycles.device = "GPU"; used = kind; break
        except Exception: pass
    if used == "CPU": scene.cycles.device = "CPU"
    return used


def light(name, at, size, power, aim=(0, 0, 0), colour=(1, 1, 1), shape=None):
    d = bpy.data.lights.new(name, "AREA"); d.energy = power; d.color = colour
    if shape: d.shape = "RECTANGLE"; d.size, d.size_y = shape
    else: d.size = size
    o = bpy.data.objects.new(name, d); o.location = at; bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); return o


def stage(objects, floor=(0.30, 0.31, 0.33), world=0.25, scale=None):
    """A curved backdrop under and behind the objects, three soft lights and a dim room. Returns the size it was built for."""
    scene = bpy.context.scene; lo, hi = bounds(objects); mid = (lo + hi) / 2; s = scale or max((hi - lo).length, 0.02)
    me = bpy.data.meshes.new("k2_backdrop"); n = 12; verts = []; faces = []; w = 14 * s; back = 5 * s; rise = 6 * s; rad = 1.6 * s
    prof = [(-6 * s, 0.0), (back - rad, 0.0)] + [(back - rad + rad * math.sin(math.pi / 2 * k / n), rad - rad * math.cos(math.pi / 2 * k / n)) for k in range(1, n + 1)] + [(back, rise)]
    for y, z in prof: verts += [(mid.x - w / 2, mid.y + y, lo.z + z), (mid.x + w / 2, mid.y + y, lo.z + z)]
    for k in range(len(prof) - 1): faces.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    me.from_pydata(verts, [], faces); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    m = bpy.data.materials.new("k2_backdrop"); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*floor, 1); b.inputs["Roughness"].default_value = 0.55; me.materials.append(m)
    o = bpy.data.objects.new("k2_backdrop", me); scene.collection.objects.link(o)
    p = s * s * 90.0      # light power grows with the area to be lit
    light("k2_key", mid + Vector((-1.8 * s, -2.2 * s, 2.6 * s)), 2.4 * s, p * 1.0, mid)
    light("k2_fill", mid + Vector((2.6 * s, -1.6 * s, 1.2 * s)), 3.0 * s, p * 0.35, mid, (0.92, 0.96, 1.0))
    light("k2_rim", mid + Vector((0.6 * s, 2.6 * s, 2.2 * s)), 1.0 * s, p * 0.9, mid, shape=(3.2 * s, 0.5 * s))
    light("k2_top", mid + Vector((0, 0, 3.4 * s)), 3.0 * s, p * 0.25, mid)
    wd = bpy.data.worlds.new("k2_room"); wd.use_nodes = True; bg = next(x for x in wd.node_tree.nodes if x.type == "BACKGROUND"); bg.inputs["Color"].default_value = (0.55, 0.58, 0.62, 1); bg.inputs["Strength"].default_value = world; scene.world = wd
    return s


def camera(objects, turn=35.0, lift=28.0, lens=85.0, fill=0.80, aim=None, fstop=None):
    """A camera that looks at the objects from `turn` degrees round (0 is straight at the front) and `lift` degrees up,
    far enough for them to fill `fill` of the picture."""
    scene = bpy.context.scene; lo, hi = bounds(objects); mid = Vector(aim) if aim else (lo + hi) / 2; r = (hi - lo).length / 2
    cam = bpy.data.cameras.new("k2_camera"); cam.lens = lens; cam.sensor_width = 36.0; ob = bpy.data.objects.new("k2_camera", cam); scene.collection.objects.link(ob); scene.camera = ob
    aspect = scene.render.resolution_x / scene.render.resolution_y; half = math.atan(18.0 / lens) / max(1.0, 1.0 / aspect) if aspect >= 1 else math.atan(18.0 * aspect / lens)
    half_v = math.atan(18.0 / lens / aspect) if aspect >= 1 else math.atan(18.0 / lens); dist = r / math.sin(min(half, half_v)) / fill
    a, e = math.radians(turn), math.radians(lift); ob.location = mid + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    ob.rotation_euler = (mid - ob.location).to_track_quat("-Z", "Y").to_euler(); cam.clip_start = dist * 0.02; cam.clip_end = dist * 20
    if fstop: cam.dof.use_dof = True; cam.dof.focus_distance = dist; cam.dof.aperture_fstop = fstop
    return ob


def shoot(path, samples=None):
    scene = bpy.context.scene
    if samples: scene.cycles.samples = samples
    jpg = str(path).lower().endswith(".jpg"); scene.render.image_settings.file_format = "JPEG" if jpg else "PNG"
    if jpg: scene.render.image_settings.quality = 90
    scene.render.filepath = str(path); bpy.ops.render.render(write_still=True); return path


def wire(objects, thickness=0.00012, colour=(0.02, 0.45, 1.0)):
    """Show every edge of the meshes as a thin bright line over a flat grey, to judge the topology."""
    clay = bpy.data.materials.new("k2_clay"); clay.use_nodes = True; b = next(x for x in clay.node_tree.nodes if x.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (0.42, 0.42, 0.43, 1); b.inputs["Roughness"].default_value = 0.7
    line = bpy.data.materials.new("k2_wire"); line.use_nodes = True; nt = line.node_tree; nt.nodes.clear(); em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*colour, 1); em.inputs["Strength"].default_value = 1.2
    out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], out.inputs[0])
    for o in objects:
        if o.type != "MESH": continue
        o.data.materials.clear(); o.data.materials.append(clay); o.data.materials.append(line)
        for poly in o.data.polygons: poly.material_index = 0
        md = o.modifiers.new("k2_wire", "WIREFRAME"); md.thickness = thickness; md.use_replace = False; md.material_offset = 1; md.use_even_offset = False
