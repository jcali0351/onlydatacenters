"""GAME-ASSET-FIDELITY-003 · KIT-002 · the modelling kernel of the server parts kit.

Everything a part is made of goes through this file, so that every part is built the same way:

    frame       millimetres; X to the right as you face the part, D is depth behind its front plane, Z is up.
                In Blender that is (x, d, z) in metres. In a loaded .glb it is +X right, +Y up, front facing +Z (as KIT-001).
    pieces      every solid is a closed piece of its own with its faces turned outward. Pieces may run into each other;
                they never share a plane that faces the same way (check() finds those, because they flicker on screen).
    edges       real chamfers on the closest level only; normals are weighted by face area, so flat faces stay flat.
    levels      a part is built three times, p.lod = 0, 1, 2 (close, middle, far), by the same function.
    nodes       part_* nodes hold the meshes; a node that moves (a rotor, a latch) gets a pivot of its own.
    anchors     snap_* empties, as KIT-001: two parts join by putting one anchor exactly on another.

Owner: Fable (visual direction). Looks only.
"""
import bpy, bmesh, math
from contextlib import contextmanager
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

MM = 0.001
VERSION = "KIT-002"
UV_MM = 100.0            # one UV unit is 100 mm on every face that carries no picture: one texel density for the whole kit
SHARP = math.radians(58)  # edges that turn more than this stay hard

AXES = {   # a frame whose local Z runs along the named part axis (right-handed, so nothing is mirrored)
    "z": Matrix.Identity(4),
    "d": Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1))),   # local (u, v, t) -> x = v, d = t, z = u
    "x": Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))),   # local (u, v, t) -> x = t, d = u, z = v
}


# ------------------------------------------------------------------------------------------------------------ paths
def fillet(pts, radius, n=4):
    """A polyline with its corners rounded to `radius` (mm), n pieces a corner. Ends stay where they are."""
    pts = [Vector(p) for p in pts]
    if len(pts) < 3 or radius <= 0 or n < 1: return pts
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]; u, v = (a - b), (c - b); lu, lv = u.length, v.length
        if lu < 1e-9 or lv < 1e-9: continue
        u, v = u / lu, v / lv; ang = u.angle(v)
        if ang > math.pi - 1e-4: out.append(b); continue
        cut = min(radius / math.tan(ang / 2), lu * 0.499, lv * 0.499); r = cut * math.tan(ang / 2)
        p0, p1 = b + u * cut, b + v * cut; centre = b + (u + v).normalized() * (r / math.sin(ang / 2))
        a0, a1 = (p0 - centre), (p1 - centre); turn = a0.angle(a1); axis = a0.cross(a1)
        if axis.length < 1e-12: out.append(b); continue
        axis.normalize()
        for k in range(n + 1): out.append(centre + Matrix.Rotation(turn * k / n, 3, axis) @ a0)
    out.append(pts[-1])
    return out


def bezier(p0, p1, p2, p3, n=12):
    p0, p1, p2, p3 = Vector(p0), Vector(p1), Vector(p2), Vector(p3)
    return [p0 * (1 - t) ** 3 + p1 * 3 * t * (1 - t) ** 2 + p2 * 3 * t * t * (1 - t) + p3 * t ** 3 for t in (k / n for k in range(n + 1))]


def rounded_rect(x0, x1, y0, y1, r=0.0, n=3):
    """The outline of a rectangle with rounded corners, counter-clockwise, as (u, v) pairs."""
    (x0, x1), (y0, y1) = sorted((x0, x1)), sorted((y0, y1)); r = max(0.0, min(r, (x1 - x0) / 2 - 1e-6, (y1 - y0) / 2 - 1e-6))
    if r <= 0 or n < 1: return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    out = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(n + 1): a = math.radians(a0 + 90 * k / n); out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def inset(poly, c):
    """A simple counter-clockwise outline moved inward by c (each edge keeps its direction)."""
    n = len(poly); out = []
    for i in range(n):
        p0, p1, p2 = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % n])
        e0, e1 = (p1 - p0).normalized(), (p2 - p1).normalized(); n0, n1 = Vector((-e0.y, e0.x)), Vector((-e1.y, e1.x))
        m = n0 + n1; k = m.dot(n0)
        out.append(tuple(p1 + (m * (c / k) if abs(k) > 1e-9 else n0 * c)))
    return out


# ------------------------------------------------------------------------------------------------------------ a part
class Shell:
    """One closed piece while it is being put together, in the millimetres of the frame it is built in."""
    def __init__(self): self.v = []; self.f = []
    def vert(self, x, y, z): self.v.append((x, y, z)); return len(self.v) - 1
    def face(self, idx, mat, uv=None): self.f.append((list(idx), mat, uv))


def orient(s):
    """Turn a closed shell's faces outward if it was put together inside out."""
    vol = 0.0
    for idx, _, _ in s.f:
        a = Vector(s.v[idx[0]])
        for i in range(1, len(idx) - 1): vol += a.dot(Vector(s.v[idx[i]]).cross(Vector(s.v[idx[i + 1]])))
    if vol < 0: s.f = [(idx[::-1], mat, (uv[::-1] if uv else uv)) for idx, mat, uv in s.f]
    return s


class Part:
    def __init__(self, key, spec, lod=0, version=VERSION):
        self.key, self.spec, self.lod, self.version = key, spec, lod, version
        self.nodes = {}; self.pivots = {"part_body": Vector((0, 0, 0))}; self.node = "part_body"; self.props = {}
        self.stack = [Matrix.Identity(4)]; self.anchors = {}; self.mats = []; self.shells = 0; self.problems = []; self.open_ok = set()

    # ---- the three levels
    def bevel(self, r, r1=0.0): return r if self.lod == 0 else (r1 if self.lod == 1 else 0.0)
    def seg(self, n0, n1, n2): return (n0, n1, n2)[self.lod]
    def upto(self, lod): return self.lod <= lod

    # ---- where things go
    @contextmanager
    def frame(self, origin=(0, 0, 0), axis="z", turn=0.0, about="z", mirror=False, matrix=None):
        """Build in a frame of its own: moved to `origin`, its Z along part axis `axis`, turned `turn` degrees about its own
        `about` axis, and mirrored left to right if asked."""
        m = Matrix.Translation(Vector(origin)) @ AXES[axis]
        if turn: m = m @ Matrix.Rotation(math.radians(turn), 4, about.upper() if about != "d" else "Y")
        if mirror: m = m @ Matrix.Diagonal((-1, 1, 1, 1))
        if matrix is not None: m = m @ matrix
        self.stack.append(self.stack[-1] @ m)
        try: yield self
        finally: self.stack.pop()

    @contextmanager
    def into(self, node, pivot=None):
        """Put what follows in a node of its own. pivot: its origin in part millimetres, for a piece that turns or slides."""
        prev = self.node; self.node = node
        if pivot is not None: self.pivots[node] = self.stack[-1] @ Vector(pivot)
        self.pivots.setdefault(node, Vector((0, 0, 0)))
        try: yield self
        finally: self.node = prev

    def anchor(self, name, x, d, z, out=None, **props):
        """A snap anchor. out: the part axis its +Z should look along ("-d" is out of the front, "+d" out of the rear, ...)."""
        m = self.stack[-1]; self.anchors[name] = {"at": tuple(m @ Vector((x, d, z))), "out": out, "props": props}

    def mat(self, name):
        if name not in self.mats: self.mats.append(name)
        return self.mats.index(name)

    # ---- putting a finished piece into the part
    def commit(self, s, smooth=True, closed=True):
        m = self.stack[-1]; flip = m.determinant() < 0
        if self.node not in self.nodes:
            b = bmesh.new(); self.nodes[self.node] = {"bm": b, "uv": b.loops.layers.uv.new("UVMap"), "sid": b.faces.layers.int.new("shell"), "flat": b.faces.layers.int.new("flat"), "pic": b.faces.layers.int.new("pic")}
        nd = self.nodes[self.node]; b = nd["bm"]; self.shells += 1
        if not closed: self.open_ok.add(self.shells)
        vs = [b.verts.new(m @ Vector(p)) for p in s.v]
        for idx, mat, uv in s.f:
            if len(set(idx)) < 3: continue
            order = idx[::-1] if flip else idx
            try: f = b.faces.new([vs[i] for i in order])
            except ValueError: self.problems.append("%s: a face was made twice in %s" % (self.key, self.node)); continue
            f.material_index = self.mat(mat); f[nd["sid"]] = self.shells; f[nd["flat"]] = 0 if smooth else 1; f.smooth = True
            if uv is not None:
                f[nd["pic"]] = 1
                for loop, i in zip(f.loops, order): loop[nd["uv"]].uv = uv[idx.index(i)]
        return self.shells

    # ---- solids
    def box(self, mat, x0, x1, d0, d1, z0, z1, bevel=0.0, smooth=True, **faces):
        """A box. bevel: a chamfer of that many mm on all twelve edges. faces: left, right, front, rear, bottom or top = another material."""
        (x0, x1), (d0, d1), (z0, z1) = sorted((x0, x1)), sorted((d0, d1)), sorted((z0, z1))
        assert x1 > x0 and d1 > d0 and z1 > z0, (self.key, mat, x0, x1, d0, d1, z0, z1)
        c = min(bevel, (x1 - x0) * .45, (d1 - d0) * .45, (z1 - z0) * .45); s = Shell(); lo, hi = (x0, d0, z0), (x1, d1, z1)
        names = (("left", "right"), ("front", "rear"), ("bottom", "top")); centre = Vector(((x0 + x1) / 2, (d0 + d1) / 2, (z0 + z1) / 2))

        def add(idx, m):
            a, b2, c2 = (Vector(s.v[i]) for i in idx[:3]); n = (b2 - a).cross(c2 - b2)
            mid = sum((Vector(s.v[i]) for i in idx), Vector()) / len(idx)
            s.face(idx if n.dot(mid - centre) > 0 else idx[::-1], m)
        if c <= 1e-6:
            v = {(i, j, k): s.vert((x0, x1)[i], (d0, d1)[j], (z0, z1)[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
            for ax in range(3):
                for side in (0, 1):
                    o = [a for a in range(3) if a != ax]; idx = []
                    for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)): key = [0, 0, 0]; key[ax] = side; key[o[0]] = p; key[o[1]] = q; idx.append(v[tuple(key)])
                    add(idx, faces.get(names[ax][side], mat))
            return self.commit(s, smooth=False)
        v = {}
        for i in (0, 1):
            for j in (0, 1):
                for k in (0, 1):
                    corner = (i, j, k)
                    for ax in range(3):      # the vertex of this corner that lies on the face across axis `ax`
                        p = [(lo[a] + c if corner[a] == 0 else hi[a] - c) for a in range(3)]; p[ax] = lo[ax] if corner[ax] == 0 else hi[ax]
                        v[(corner, ax)] = s.vert(*p)
        for ax in range(3):
            o = [a for a in range(3) if a != ax]
            for side in (0, 1):
                idx = []
                for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)): key = [0, 0, 0]; key[ax] = side; key[o[0]] = p; key[o[1]] = q; idx.append(v[(tuple(key), ax)])
                add(idx, faces.get(names[ax][side], mat))
        for ax in range(3):                  # the chamfer along each of the four edges that run in direction `ax`
            o = [a for a in range(3) if a != ax]
            for p in (0, 1):
                for q in (0, 1):
                    k0 = [0, 0, 0]; k0[o[0]] = p; k0[o[1]] = q; k1 = list(k0); k1[ax] = 1
                    add([v[(tuple(k0), o[0])], v[(tuple(k1), o[0])], v[(tuple(k1), o[1])], v[(tuple(k0), o[1])]], mat)
        for corner in ((i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)): add([v[(corner, 0)], v[(corner, 1)], v[(corner, 2)]], mat)
        return self.commit(s, smooth=smooth)

    def revolve(self, mat, profile, segs=16, c=(0, 0, 0), axis="z", caps=True, closed_profile=False, smooth=True, start=0.0):
        """Turn a profile of (radius, height) points about an axis. An open profile runs up the outside, bottom to top; a closed one
        runs counter-clockwise in the (radius, height) half plane. A radius of 0 makes a point; other ends are capped if caps."""
        s = Shell(); rings = []
        with self.frame(c, axis):
            for r, t in profile:
                if r <= 1e-9: rings.append([s.vert(0, 0, t)])
                else: rings.append([s.vert(r * math.cos(start + 2 * math.pi * k / segs), r * math.sin(start + 2 * math.pi * k / segs), t) for k in range(segs)])
            pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed_profile else [])
            for a, b in pairs:
                for k in range(segs):
                    k1 = (k + 1) % segs
                    if len(a) == 1 and len(b) == 1: continue
                    if len(a) == 1: s.face([a[0], b[k1], b[k]], mat)
                    elif len(b) == 1: s.face([a[k], a[k1], b[0]], mat)
                    else: s.face([a[k], a[k1], b[k1], b[k]], mat)
            if caps and not closed_profile:
                if len(rings[0]) > 1: s.face(rings[0][::-1], mat)
                if len(rings[-1]) > 1: s.face(rings[-1], mat)
            return self.commit(s, smooth=smooth, closed=caps or closed_profile)

    def cyl(self, mat, c, axis, r, h, segs=16, bevel=0.0, smooth=True, start=0.0):
        """A cylinder that starts at c and runs h mm along the axis (h < 0: back along it)."""
        if h < 0: c = list(c); c[{"x": 0, "d": 1, "z": 2}[axis]] += h; h = -h
        b = min(bevel, r * .45, h * .45)
        prof = [(r - b, 0), (r, b), (r, h - b), (r - b, h)] if b > 1e-6 else [(r, 0), (r, h)]
        return self.revolve(mat, prof, segs, c, axis, smooth=smooth, start=start)

    def tube(self, mat, c, axis, r_out, r_in, h, segs=16, bevel=0.0, start=0.0):
        """A ring: a cylinder with a bore through it."""
        b = min(bevel, (r_out - r_in) * .45, h * .45)
        prof = [(r_out - b, 0), (r_out, b), (r_out, h - b), (r_out - b, h), (r_in + b, h), (r_in, h - b), (r_in, b), (r_in + b, 0)] if b > 1e-6 else [(r_out, 0), (r_out, h), (r_in, h), (r_in, 0)]
        return self.revolve(mat, prof, segs, c, axis, closed_profile=True, start=start)

    def prism(self, mat, outline, t0, t1, bevel=0.0, smooth=True, cap_mat=None):
        """Push a counter-clockwise outline of (u, v) points from height t0 to t1 along the frame's Z. bevel chamfers both ends."""
        t0, t1 = sorted((t0, t1)); s = Shell(); n = len(outline); b = min(bevel, (t1 - t0) * .45); cm = cap_mat or mat
        area = sum(outline[i][0] * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * outline[i][1] for i in range(n))
        if area < 0: outline = outline[::-1]
        if b > 1e-6:
            small = inset(outline, b); rings = [[s.vert(u, v, t0) for u, v in small], [s.vert(u, v, t0 + b) for u, v in outline], [s.vert(u, v, t1 - b) for u, v in outline], [s.vert(u, v, t1) for u, v in small]]
        else: rings = [[s.vert(u, v, t0) for u, v in outline], [s.vert(u, v, t1) for u, v in outline]]
        for a, bb in zip(rings, rings[1:]):
            for k in range(n): s.face([a[k], a[(k + 1) % n], bb[(k + 1) % n], bb[k]], mat)
        s.face(rings[0][::-1], cm); s.face(rings[-1], cm)
        return self.commit(s, smooth=smooth)

    def ring(self, mat, outer, inner, t0, t1, smooth=True, wall_mat=None):
        """A flat piece between two outlines of the same number of (u, v) points, from t0 to t1 along the frame's Z:
        a frame round an opening of any shape. Point k of one outline is joined to point k of the other."""
        t0, t1 = sorted((t0, t1)); n = len(outer); assert n == len(inner) and n >= 3, (self.key, "a ring needs two outlines of one length"); s = Shell(); wm = wall_mat or mat
        O0 = [s.vert(u, v, t0) for u, v in outer]; O1 = [s.vert(u, v, t1) for u, v in outer]; I0 = [s.vert(u, v, t0) for u, v in inner]; I1 = [s.vert(u, v, t1) for u, v in inner]
        for k in range(n):
            j = (k + 1) % n
            s.face([O0[k], O0[j], O1[j], O1[k]], mat); s.face([I0[j], I0[k], I1[k], I1[j]], wm)
            s.face([O1[k], O1[j], I1[j], I1[k]], mat); s.face([O0[j], O0[k], I0[k], I0[j]], mat)
        return self.commit(orient(s), smooth=smooth)

    def sweep(self, mat, pts, r, segs=8, caps=True, smooth=True, radii=None, flat=None):
        """A round bar along a path of points (mm). radii: one radius for each point. flat: (width, height) for a flat cable."""
        pts = [Vector(p) for p in pts]; keep = [pts[0]]
        for q in pts[1:]:
            if (q - keep[-1]).length > 1e-6: keep.append(q)
        pts = keep; n = len(pts); assert n >= 2, (self.key, "a sweep needs two points")
        tan = [((pts[min(i + 1, n - 1)] - pts[i]).normalized() + (pts[i] - pts[max(i - 1, 0)]).normalized()) for i in range(n)]
        tan[0] = (pts[1] - pts[0]).normalized(); tan[-1] = (pts[-1] - pts[-2]).normalized(); tan = [t.normalized() for t in tan]
        ref = Vector((0, 0, 1)) if abs(tan[0].z) < .9 else Vector((1, 0, 0)); u = tan[0].cross(ref).normalized(); s = Shell(); rings = []
        for i in range(n):
            if i:
                axis = tan[i - 1].cross(tan[i])
                if axis.length > 1e-9: u = Matrix.Rotation(tan[i - 1].angle(tan[i]), 3, axis.normalized()) @ u
            u = (u - tan[i] * u.dot(tan[i])).normalized(); v = tan[i].cross(u); ri = radii[i] if radii else r; ring = []
            for k in range(segs):
                a = 2 * math.pi * k / segs; cu, cv = math.cos(a), math.sin(a)
                if flat: w, h = flat; e = 4.0; cu, cv = math.copysign(abs(cu) ** (2 / e), cu) * w / 2, math.copysign(abs(cv) ** (2 / e), cv) * h / 2
                else: cu, cv = cu * ri, cv * ri
                ring.append(s.vert(*(pts[i] + u * cu + v * cv)))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for k in range(segs): s.face([a[k], a[(k + 1) % segs], b[(k + 1) % segs], b[k]], mat)
        if caps: s.face(rings[0][::-1], mat); s.face(rings[-1], mat)
        return self.commit(s, smooth=smooth, closed=caps)

    def plate(self, mat, axis, at, t, ur, vr, rects=(), rounds=(), round_n=12, wall_mat=None, back=True):
        """A flat sheet of real thickness with openings cut through it, on one grid so no edge ends part way along another.
        axis "d": the sheet lies at depth `at` and is t mm thick toward +d (t < 0: toward -d); u is X and v is Z.
        axis "x": at X = at; u is D and v is Z.   axis "z": at height at; u is X and v is D.
        rects: (u0, u1, v0, v1) openings. rounds: (cu, cv, r) round holes, each in a square cell of its own.
        back=False leaves the far face out, for a sheet whose back is never seen. Returns how many openings were cut."""
        (u0, u1), (v0, v1) = sorted(ur), sorted(vr); wm = wall_mat or mat; cells = []
        for cu, cv, r in rounds:
            h = r * 1.5
            if cu - h <= u0 or cu + h >= u1 or cv - h <= v0 or cv + h >= v1: h = min(cu - u0, u1 - cu, cv - v0, v1 - cv)
            assert h > r * 1.05, (self.key, "a round hole is too close to the edge of its plate", cu, cv, r)
            cells.append((cu - h, cu + h, cv - h, cv + h, cu, cv, r))
        us = sorted({u0, u1, *[q for r in rects for q in r[:2] if u0 < q < u1], *[q for c in cells for q in c[:2] if u0 < q < u1]})
        vs = sorted({v0, v1, *[q for r in rects for q in r[2:4] if v0 < q < v1], *[q for c in cells for q in c[2:4] if v0 < q < v1]})
        us = [a for i, a in enumerate(us) if i == 0 or a - us[i - 1] > 1e-7]; vs = [a for i, a in enumerate(vs) if i == 0 or a - vs[i - 1] > 1e-7]
        nu, nv = len(us) - 1, len(vs) - 1

        def state(i, j):     # 0 solid, 1 a cut opening, 2.. inside round cell number state-2
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            for k, c in enumerate(cells):
                if c[0] < cu < c[1] and c[2] < cv < c[3]: return k + 2
            return 1 if any(r[0] < cu < r[1] and r[2] < cv < r[3] for r in rects) else 0
        grid = [[state(i, j) for j in range(nv)] for i in range(nu)]
        at3 = {"d": lambda u, v, w: (u, w, v), "x": lambda u, v, w: (w, u, v), "z": lambda u, v, w: (u, v, w)}[axis]
        ccw = (axis == "d") == (t > 0)         # whether an outline that runs counter-clockwise in (u, v) faces out of the near side
        s = Shell(); near, far = {}, {}

        def gi(vals, x): return min(range(len(vals)), key=lambda q: abs(vals[q] - x))

        def vn(i, j):
            if (i, j) not in near: near[(i, j)] = s.vert(*at3(us[i], vs[j], at))
            return near[(i, j)]

        def vf(i, j):
            if (i, j) not in far: far[(i, j)] = s.vert(*at3(us[i], vs[j], at + t))
            return far[(i, j)]

        def quad(idx, m, outward): s.face(idx if outward else idx[::-1], m)
        for i in range(nu):
            for j in range(nv):
                if grid[i][j]: continue
                quad([vn(i, j), vn(i + 1, j), vn(i + 1, j + 1), vn(i, j + 1)], mat, ccw)
                if back: quad([vf(i, j), vf(i + 1, j), vf(i + 1, j + 1), vf(i, j + 1)], mat, not ccw)
                for di, dj, a, b in ((-1, 0, (i, j + 1), (i, j)), (1, 0, (i + 1, j), (i + 1, j + 1)), (0, -1, (i, j), (i + 1, j)), (0, 1, (i + 1, j + 1), (i, j + 1))):
                    ii, jj = i + di, j + dj
                    if 0 <= ii < nu and 0 <= jj < nv and grid[ii][jj] != 1: continue      # a wall only where the sheet ends or an opening begins
                    quad([vn(*a), vn(*b), vf(*b), vf(*a)], wm, not ccw)
        for k, (a0, a1, b0, b1, cu, cv, r) in enumerate(cells):
            i0, i1, j0, j1 = gi(us, a0), gi(us, a1), gi(vs, b0), gi(vs, b1)
            edge = [(i, j0) for i in range(i0, i1)] + [(i1, j) for j in range(j0, j1)] + [(i, j1) for i in range(i1, i0, -1)] + [(i0, j) for j in range(j1, j0, -1)]
            ang = lambda ij: math.atan2(vs[ij[1]] - cv, us[ij[0]] - cu) % (2 * math.pi)
            first = min(range(len(edge)), key=lambda q: ang(edge[q])); edge = edge[first:] + edge[:first]
            cn = [s.vert(*at3(cu + r * math.cos(2 * math.pi * q / round_n), cv + r * math.sin(2 * math.pi * q / round_n), at)) for q in range(round_n)]
            cf = [s.vert(*at3(cu + r * math.cos(2 * math.pi * q / round_n), cv + r * math.sin(2 * math.pi * q / round_n), at + t)) for q in range(round_n)]
            oa = [ang(e) for e in edge]; oa = [a if q == 0 or a >= oa[0] - 1e-9 else a + 2 * math.pi for q, a in enumerate(oa)]
            i = j = 0; no, ni = len(edge), round_n
            while i < no or j < ni:       # zip the square's edge to the circle, always advancing the side that is behind
                ao = oa[i + 1] if i + 1 < no else oa[0] + 2 * math.pi; ai = 2 * math.pi * (j + 1) / ni
                if j >= ni or (i < no and ao <= ai):
                    tri = [edge[i], edge[(i + 1) % no]]; quad([vn(*tri[0]), vn(*tri[1]), cn[j % ni]], mat, ccw)
                    if back: quad([vf(*tri[0]), vf(*tri[1]), cf[j % ni]], mat, not ccw)
                    i += 1
                else:
                    quad([vn(*edge[i % no]), cn[(j + 1) % ni], cn[j]], mat, ccw)
                    if back: quad([vf(*edge[i % no]), cf[(j + 1) % ni], cf[j]], mat, not ccw)
                    j += 1
            for q in range(round_n): quad([cn[q], cn[(q + 1) % round_n], cf[(q + 1) % round_n], cf[q]], wm, ccw)
        self.commit(s, smooth=False, closed=back)
        return len(rects) + len(rounds)

    def honeycomb(self, mat, axis, at, t, ur, vr, pitch=5.0, web=1.0, rim=2.0, back=True, wall_mat=None):
        """A sheet with a field of six-sided vent holes, all quads. pitch: hole centre to hole centre; web: metal left between
        holes; rim: the solid border. The field is fitted to the space, so the pitch comes out slightly larger than asked."""
        (u0, u1), (v0, v1) = sorted(ur), sorted(vr); wm = wall_mat or mat
        n = max(1, int((u1 - u0 - 2 * rim) // pitch)); rows = max(1, int((v1 - v0 - 2 * rim) // (pitch * 0.8660254)))
        px, pz = (u1 - u0 - 2 * rim) / n, (v1 - v0 - 2 * rim) / rows; R = (min(px, pz / 0.8660254) - web) / 1.7320508
        assert R > 0.2, (self.key, "honeycomb holes too small", px, pz, web)
        at3 = {"d": lambda u, v, w: (u, w, v), "x": lambda u, v, w: (w, u, v), "z": lambda u, v, w: (u, v, w)}[axis]
        ccw = (axis == "d") == (t > 0); s = Shell(); near, far = {}, {}; holes = 0

        def vx(store, key, u, v, w):
            if key not in store: store[key] = s.vert(*at3(u, v, w))
            return store[key]
        gu = lambda j: u0 + rim + j * px / 2
        gv = lambda k: v0 + rim + k * pz
        P = lambda store, w, j, k: vx(store, ("g", j, k), gu(j), gv(k), w)

        def quad(idx, m, outward): s.face(idx if outward else idx[::-1], m)
        for k in range(rows):
            cellsk = [(j, j + 2) for j in range(0, 2 * n, 2)] if k % 2 == 0 else [(0, 1)] + [(j, j + 2) for j in range(1, 2 * n - 1, 2)] + [(2 * n - 1, 2 * n)]
            for j0, j1 in cellsk:
                for store, w, outward in ((near, at, ccw), (far, at + t, not ccw)):
                    if store is far and not back: continue
                    if j1 - j0 == 1: quad([P(store, w, j0, k), P(store, w, j1, k), P(store, w, j1, k + 1), P(store, w, j0, k + 1)], mat, outward); continue
                    cu, cv = gu(j0 + 1), (gv(k) + gv(k + 1)) / 2
                    H = [vx(store, ("h", j0, k, q), cu + R * math.cos(math.radians(a)), cv + R * math.sin(math.radians(a)), w) for q, a in enumerate((-150, -90, -30, 30, 90, 150))]
                    O = [P(store, w, j0, k), P(store, w, j0 + 1, k), P(store, w, j1, k), P(store, w, j1, k + 1), P(store, w, j0 + 1, k + 1), P(store, w, j0, k + 1)]
                    for q in range(6): quad([O[q], O[(q + 1) % 6], H[(q + 1) % 6], H[q]], mat, outward)
                if j1 - j0 == 2:
                    holes += 1; Hn = [near[("h", j0, k, q)] for q in range(6)]; Hf = [vx(far, ("h", j0, k, q), *self._hex(gu(j0 + 1), (gv(k) + gv(k + 1)) / 2, R, q), at + t) for q in range(6)]
                    for q in range(6): quad([Hn[q], Hn[(q + 1) % 6], Hf[(q + 1) % 6], Hf[q]], wm, ccw)
        # the solid border, and the sheet's own edge
        ring = [(j, 0) for j in range(2 * n)] + [(2 * n, k) for k in range(rows)] + [(j, rows) for j in range(2 * n, 0, -1)] + [(0, k) for k in range(rows, 0, -1)]
        def corner_fix(j, k):           # the border's outer vertex for grid point (j, k): straight out, and the corners go to the corners
            u, v = gu(j), gv(k)
            if k == 0 or k == rows: v = v0 if k == 0 else v1
            if j == 0 or j == 2 * n: u = u0 if j == 0 else u1
            return u, v
        for store, w, outward in ((near, at, ccw), (far, at + t, not ccw)):
            if store is far and not back: continue
            for q in range(len(ring)):
                a, b = ring[q], ring[(q + 1) % len(ring)]
                A = vx(store, ("o",) + a, *corner_fix(*a), w); B = vx(store, ("o",) + b, *corner_fix(*b), w)
                if rim > 1e-6: quad([A, B, P(store, w, *b), P(store, w, *a)], mat, outward)
        if back:
            for q in range(len(ring)):
                a, b = ring[q], ring[(q + 1) % len(ring)]; key = ("o",) if rim > 1e-6 else ("g",)
                quad([near[key + a], near[key + b], far[key + b], far[key + a]], wm, not ccw)
        self.commit(s, smooth=False, closed=back)
        return holes

    @staticmethod
    def _hex(cu, cv, R, q):
        a = math.radians((-150, -90, -30, 30, 90, 150)[q]); return cu + R * math.cos(a), cv + R * math.sin(a)

    def label(self, pic, axis, at, ur, vr, uv, facing=-1, lift=0.05, mat="label", quarter=0, round_n=0):
        """A flat picture on a surface: one quad `lift` mm proud of the plane `at`, looking along -axis (facing -1) or +axis (+1).
        uv: (u0, v0, u1, v1) of the picture's rectangle in its sheet, v measured up from the bottom. quarter: turn the picture
        by that many quarter circles. Not for use inside a mirrored frame: the picture would read backwards."""
        (u0, u1), (v0, v1) = sorted(ur), sorted(vr); w = at + lift * facing
        at3 = {"d": lambda u, v: (u, w, v), "x": lambda u, v: (w, u, v), "z": lambda u, v: (u, v, w)}[axis]
        s = Shell(); idx = [s.vert(*at3(u0, v0)), s.vert(*at3(u1, v0)), s.vert(*at3(u1, v1)), s.vert(*at3(u0, v1))]
        uvs = [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]
        right_handed = (axis == "d") == (facing < 0)      # whether (u, v) is seen the right way round from the side it faces
        if not right_handed: uvs = [uvs[1], uvs[0], uvs[3], uvs[2]]
        uvs = uvs[quarter % 4:] + uvs[:quarter % 4]
        if not right_handed: idx = idx[::-1]; uvs = uvs[::-1]
        if round_n:                                       # a round label: the circle inside that rectangle, with round_n corners
            P = [Vector(s.v[i]) for i in idx]; s = Shell(); idx = []; U = uvs; uvs = []
            for k in range(round_n):
                fu, fv = .5 + .5 * math.cos(2 * math.pi * k / round_n), .5 + .5 * math.sin(2 * math.pi * k / round_n); w = ((1 - fu) * (1 - fv), fu * (1 - fv), fu * fv, (1 - fu) * fv)
                idx.append(s.vert(*sum((P[i] * w[i] for i in range(4)), Vector()))); uvs.append((sum(U[i][0] * w[i] for i in range(4)), sum(U[i][1] * w[i] for i in range(4))))
        s.face(idx, mat + ":" + pic, uvs)
        return self.commit(s, smooth=False, closed=False)

    # ---- finishing: normals, light and shade, UVs, and the checks
    def finish(self, ao=True):
        """Turn the pieces into Blender meshes. Returns {node: mesh}, and fills self.report."""
        out = {}; tris = 0; report = {"nodes": {}, "shells": self.shells}
        for node, nd in self.nodes.items():
            b = nd["bm"]; b.verts.index_update(); b.faces.index_update(); b.verts.ensure_lookup_table(); b.faces.ensure_lookup_table(); b.normal_update()
            piv = self.pivots.get(node, Vector((0, 0, 0)))
            for f in b.faces:
                if f.calc_area() < 1e-7: self.problems.append("%s %s: a face has no area" % (self.key, node))
            # every piece must be closed: each of its edges joins exactly two faces
            bad = {}
            for e in b.edges:
                if len(e.link_faces) != 2:
                    sid = e.link_faces[0][nd["sid"]] if e.link_faces else 0
                    if sid not in self.open_ok: bad[sid] = bad.get(sid, 0) + 1
            if bad: self.problems.append("%s %s: %d open or doubled edges in %d pieces" % (self.key, node, sum(bad.values()), len(bad)))
            vol = {}                                    # a closed piece put together inside out has a negative volume
            for f in b.faces:
                o = f.verts[0].co; vol[f[nd["sid"]]] = vol.get(f[nd["sid"]], 0.0) + sum(o.dot(f.verts[i].co.cross(f.verts[i + 1].co)) for i in range(1, len(f.verts) - 1))
            inside = [sid for sid, v in vol.items() if v < -1e-9 and sid not in self.open_ok and sid not in bad]
            if inside: self.problems.append("%s %s: %d pieces are inside out" % (self.key, node, len(inside)))
            # UVs: a real-size projection along the face's main direction, unless the face carries a picture
            for f in b.faces:
                if f[nd["pic"]]: continue
                n = f.normal; ax = max(range(3), key=lambda a: abs(n[a]))
                for loop in f.loops:
                    p = loop.vert.co
                    uv = (p.y, p.z) if ax == 0 else (p.x, p.z) if ax == 1 else (p.x, p.y)
                    sign = 1 if n[ax] > 0 else -1
                    loop[nd["uv"]].uv = ((uv[0] * (sign if ax != 1 else -sign)) / UV_MM, uv[1] / UV_MM)
        # normals and shade, fan by fan: the faces round a vertex that no hard edge separates share one normal and one shade
        tree = None
        if ao and self.lod < 2:
            verts, polys = [], []
            for node, nd in self.nodes.items():
                base = len(verts); verts += [v.co.copy() for v in nd["bm"].verts]; polys += [[base + v.index for v in f.verts] for f in nd["bm"].faces]
            tree = BVHTree.FromPolygons(verts, polys, all_triangles=False, epsilon=0.0)
        size = self.size()[2]; reach = max(6.0, min(45.0, 0.22 * max(size)))
        for node, nd in self.nodes.items():
            b = nd["bm"]; piv = self.pivots.get(node, Vector((0, 0, 0))); col = b.loops.layers.float_color.new("Col"); nl = b.loops.layers.float_vector.new("kit_normal")
            for e in b.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0.0) < SHARP and not any(f[nd["flat"]] for f in e.link_faces)
            for v in b.verts:
                around = list(v.link_loops); rank = {l: i for i, l in enumerate(around)}; left = set(around)     # always in the mesh's own order, so two builds agree to the last bit
                for first in around:
                    if first not in left: continue
                    left.discard(first); fan = [first]; grow = [first]
                    while grow:
                        l = grow.pop()
                        for e in (l.edge, l.link_loop_prev.edge):
                            if not e.smooth: continue
                            for f in e.link_faces:
                                for l2 in f.loops:
                                    if l2.vert is v and l2 in left: left.discard(l2); fan.append(l2); grow.append(l2)
                    fan.sort(key=rank.get); n = Vector()
                    for l in fan: n += l.face.normal * (l.face.calc_area() * l.calc_angle())
                    n = n.normalized() if n.length > 1e-12 else fan[0].face.normal.copy()
                    shade = self._shade(tree, v.co, n, reach, max(max(e.calc_length() for e in l.face.edges) for l in fan)) if tree else 1.0
                    for l in fan: l[nl] = n; l[col] = (shade, shade, shade, 1.0)
            me = bpy.data.meshes.new(node)
            if piv.length > 0: bmesh.ops.translate(b, verts=b.verts, vec=-piv)
            bmesh.ops.transform(b, matrix=Matrix.Diagonal((MM, MM, MM, 1)), verts=b.verts)
            n_tris = sum(len(f.verts) - 2 for f in b.faces); tris += n_tris; report["nodes"][node] = {"triangles": n_tris, "faces": len(b.faces), "vertices": len(b.verts)}
            b.to_mesh(me); b.free()
            got = [0.0] * (3 * len(me.loops)); me.attributes["kit_normal"].data.foreach_get("vector", got)
            me.attributes.remove(me.attributes["kit_normal"]); me.attributes.remove(me.attributes["shell"]); me.attributes.remove(me.attributes["flat"]); me.attributes.remove(me.attributes["pic"])
            me.normals_split_custom_set([tuple(got[i:i + 3]) for i in range(0, len(got), 3)])
            out[node] = me
        self.nodes = {}; self.tris = tris; report["triangles"] = tris; self.report = report
        return out

    def _shade(self, tree, co, n, reach, longest):
        """How open a point is to the room, 1 = fully: rays over the half space its normal looks into."""
        t1 = n.orthogonal().normalized(); t2 = n.cross(t1); hit = 0.0; origin = co + n * 0.02
        for a, b, c in _RAYS:
            d = t1 * a + t2 * b + n * c; loc, _, _, dist = tree.ray_cast(origin, d, reach)
            if loc is not None: hit += (1.0 - dist / reach) ** 2 * c
        occ = hit / _RAYSUM
        occ *= min(1.0, 2.5 * reach / max(longest, 1e-6))      # a long face has too few points to carry a soft shadow: go easy on it
        return round(max(0.30, 1.0 - 0.85 * occ), 3)

    def size(self):
        """(low corner, high corner, extent) of everything built so far, in part millimetres."""
        lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
        for nd in self.nodes.values():
            for v in nd["bm"].verts:
                for a in range(3): lo[a] = min(lo[a], v.co[a]); hi[a] = max(hi[a], v.co[a])
        return lo, hi, hi - lo

    def flicker(self, tol=0.012, min_area=0.05):
        """Faces of different pieces that lie in one plane, face the same way and overlap: they would flicker on screen.
        Returns a list of (node, place in mm, overlap in mm2). Call before finish()."""
        buckets = {}
        for node, nd in self.nodes.items():
            b = nd["bm"]; b.normal_update()
            for f in b.faces:
                n = f.normal
                if n.length < .5: continue
                for half in (0.0, 0.5):
                    key = (round(n.x, 2), round(n.y, 2), round(n.z, 2), half, math.floor(n.dot(f.verts[0].co) / tol + half))
                    buckets.setdefault(key, []).append((node, f, f[nd["sid"]]))
        found = []; seen = set()
        for key, faces in buckets.items():
            if len(faces) < 2 or len({s for _, _, s in faces}) < 2: continue
            n = Vector(key[:3]).normalized(); t1 = n.orthogonal().normalized(); t2 = n.cross(t1); flat = []
            for node, f, sid in faces:
                pts = [(v.co.dot(t1), v.co.dot(t2)) for v in f.verts]
                pieces = [pts] if len(pts) <= 4 else [[pts[i] for i in tri] for tri in tessellate_polygon([[Vector((q[0], q[1], 0)) for q in pts]])]     # an outline with a dent is compared triangle by triangle
                flat.append((min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts), pieces, sid, node, f))
            flat.sort(key=lambda q: q[0])
            for i, a in enumerate(flat):
                for b2 in flat[i + 1:]:
                    if b2[0] >= a[1] - 1e-6: break
                    if a[5] == b2[5] or b2[2] >= a[3] - 1e-6 or b2[3] <= a[2] + 1e-6: continue
                    pair = (min(id(a[7]), id(b2[7])), max(id(a[7]), id(b2[7])))
                    if pair in seen: continue
                    area = sum(_overlap(x, y) for x in a[4] for y in b2[4])
                    if area > min_area:
                        seen.add(pair); c = a[7].calc_center_median(); found.append((a[6], (round(c.x, 2), round(c.y, 2), round(c.z, 2)), round(area, 2)))
        return found


def _overlap(p, q):
    """Area two convex outlines in a plane have in common."""
    def area(poly): return abs(sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))) / 2
    def ccw(poly): return poly if sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) > 0 else poly[::-1]
    out = ccw(list(p)); clip = ccw(list(q))
    for i in range(len(clip)):
        a, b = clip[i], clip[(i + 1) % len(clip)]; inp, out = out, []
        if not inp: return 0.0
        side = lambda pt: (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0])
        for j in range(len(inp)):
            c, d = inp[j], inp[(j + 1) % len(inp)]; sc, sd = side(c), side(d)
            if sc >= 0: out.append(c)
            if (sc > 0 and sd < 0) or (sc < 0 and sd > 0):
                k = sc / (sc - sd); out.append((c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k))
    return area(out) if len(out) >= 3 else 0.0


def _rays(n=40):
    out = []
    for i in range(n):        # a fixed, even spread over the half space, so the same part always shades the same
        u = (i + 0.5) / n; phi = 2.399963229728653 * i; c = math.sqrt(1.0 - u); s = math.sqrt(u)
        out.append((s * math.cos(phi), s * math.sin(phi), c))
    return out


_RAYS = _rays(); _RAYSUM = sum(c for _, _, c in _RAYS)
