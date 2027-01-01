"""KIT-002 · draws the printed labels of the kit: rating plates, stickers, port numbers.

The labels are the only pictures in the kit, and this file makes them, so there is nothing downloaded to license.
Letters come from Blender's built-in font, turned into outlines and filled here, so the same text always gives the same
pixels. A "barcode" or a "matrix code" drawn here is a pattern from a fixed seed: it encodes nothing.

Every name, number and symbol on a label is made up for the game. No maker's name, logo or certification mark.

    sheet = Sheet("psu", 512, 256)                       one picture, in pixels
    lab = sheet.area(70.0, 30.0)                          a label 70 x 30 mm somewhere on it
    lab.fill(WHITE); lab.text(2, 22, "1600 W", 5.0); lab.barcode(2, 2, 30, 6, seed=7)
    part.label("psu", "z", top, (x0, x1), (d0, d1), lab.uv, facing=+1)

Owner: Fable (visual direction). Looks only.
"""
import struct, zlib
import bpy
import numpy as np

WHITE, PAPER, BLACK, INK, GREY, RED, AMBER, BLUE, GREEN, SILVER = (244, 244, 240), (232, 230, 222), (12, 12, 14), (28, 28, 32), (120, 122, 126), (196, 30, 24), (236, 160, 20), (20, 70, 170), (24, 130, 60), (176, 180, 184)
_glyphs = {}


def _outline(text):
    """The filled triangles of a line of text, 1 unit tall, and its width."""
    if text not in _glyphs:
        cu = bpy.data.curves.new("k2_text", "FONT"); cu.body = text; cu.size = 1.0; cu.resolution_u = 3; cu.align_x = "LEFT"
        ob = bpy.data.objects.new("k2_text", cu); bpy.context.scene.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles()
        co = np.empty(len(me.vertices) * 3, np.float64); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)[:, :2]
        tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", tri)
        tris = co[tri.reshape(-1, 3)] if len(tri) else np.zeros((0, 3, 2)); width = float(co[:, 0].max()) if len(co) else 0.0
        ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); _glyphs[text] = (tris, width)
    return _glyphs[text]


def text_width(text, size): return _outline(text)[1] * size


class Sheet:
    """One picture that holds several labels."""
    def __init__(self, name, width, height, base=(30, 30, 34), over=4):
        self.name, self.w, self.h, self.over = name, width, height, over
        self.px = np.empty((height, width, 3), np.float32); self.px[:] = base; self.shelf = [0, 0, 0]      # x, y, row height, in pixels

    def area(self, w_mm, h_mm, px_mm=None, margin=2):
        """Room for a label of that size. px_mm: pixels a millimetre (default: what fits best up to 8)."""
        ppm = px_mm or min(8.0, (self.w - 2 * margin) / w_mm)
        w, h = int(round(w_mm * ppm)), int(round(h_mm * ppm)); x, y, row = self.shelf
        if x + w + 2 * margin > self.w: x = 0; y += row; row = 0
        assert y + h + 2 * margin <= self.h and w + 2 * margin <= self.w, "the label sheet %s is full" % self.name
        self.shelf = [x + w + 2 * margin, y, max(row, h + 2 * margin)]
        return Label(self, x + margin, y + margin, w, h, ppm)

    def png(self):
        """The picture as PNG bytes (sRGB, 8 bits, no alpha)."""
        img = np.clip(np.round(self.px), 0, 255).astype(np.uint8)[::-1]          # rows top first; y was measured upward
        raw = b"".join(b"\x00" + img[r].tobytes() for r in range(self.h))

        def chunk(tag, data): return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
        return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", self.w, self.h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")

    def image(self):
        """The same picture as a Blender image, packed into the file."""
        img = bpy.data.images.new("k2_" + self.name, self.w, self.h, alpha=False); rgba = np.ones((self.h, self.w, 4), np.float32); rgba[:, :, :3] = np.clip(self.px, 0, 255) / 255.0
        img.colorspace_settings.name = "sRGB"; img.pixels.foreach_set(rgba.ravel()); img.pack(); return img


class Label:
    """One label on a sheet. Its own millimetres, from its bottom left corner."""
    def __init__(self, sheet, x, y, w, h, ppm): self.s, self.x, self.y, self.w, self.h, self.ppm = sheet, x, y, w, h, ppm

    @property
    def uv(self): s = self.s; return (self.x / s.w, self.y / s.h, (self.x + self.w) / s.w, (self.y + self.h) / s.h)
    @property
    def size(self): return self.w / self.ppm, self.h / self.ppm

    def _box(self, x0, y0, x1, y1):
        a = lambda v, lim: int(max(0, min(lim, round(v * self.ppm))))
        return self.x + a(x0, self.w), self.y + a(y0, self.h), self.x + a(x1, self.w), self.y + a(y1, self.h)

    def fill(self, colour): self.rect(0, 0, self.w / self.ppm, self.h / self.ppm, colour); return self
    def rect(self, x0, y0, x1, y1, colour):
        a, b, c, d = self._box(x0, y0, x1, y1); self.s.px[b:d, a:c] = colour; return self

    def frame(self, x0, y0, x1, y1, colour, t=0.3):
        for r in ((x0, y0, x1, y0 + t), (x0, y1 - t, x1, y1), (x0, y0, x0 + t, y1), (x1 - t, y0, x1, y1)): self.rect(*r, colour)
        return self

    def tris(self, tris, colour):
        """Fill triangles given in this label's millimetres, with smooth edges."""
        o = self.s.over; W, H = self.w * o, self.h * o; cov = np.zeros((H, W), bool); t = np.asarray(tris, np.float64) * self.ppm * o
        for (ax, ay), (bx, by), (cx, cy) in t:
            x0, x1 = int(max(0, np.floor(min(ax, bx, cx)))), int(min(W, np.ceil(max(ax, bx, cx)) + 1)); y0, y1 = int(max(0, np.floor(min(ay, by, cy)))), int(min(H, np.ceil(max(ay, by, cy)) + 1))
            if x1 <= x0 or y1 <= y0: continue
            den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(den) < 1e-12: continue
            X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
            l1 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den; l2 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den
            cov[y0:y1, x0:x1] |= (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1)
        a = cov.reshape(self.h, o, self.w, o).mean(axis=(1, 3))[:, :, None].astype(np.float32); view = self.s.px[self.y:self.y + self.h, self.x:self.x + self.w]
        view[:] = view * (1 - a) + np.asarray(colour, np.float32) * a; return self

    def text(self, x, y, s, size, colour=INK, align="left", track=0.0, max_w=None):
        """A line of text with its baseline at y. size: the font's size in mm (capitals come out about 0.7 of it)."""
        if track:                       # letter by letter, with extra room between them
            w = sum(text_width(ch, size) + track for ch in s) - track
            x0 = x - (w if align == "right" else w / 2 if align == "centre" else 0)
            for ch in s:
                if ch != " ": self.text(x0, y, ch, size, colour)
                x0 += (text_width(ch, size) if ch != " " else size * 0.3) + track
            return self
        tris, w = _outline(s); w *= size
        if max_w and w > max_w: size *= max_w / w; w = max_w
        x0 = x - (w if align == "right" else w / 2 if align == "centre" else 0)
        if len(tris): self.tris(tris * size + np.array([x0, y]), colour)
        return self

    def barcode(self, x, y, w, h, seed=1, colour=INK):
        """Bars of a made-up code: a pattern from the seed, not a readable barcode."""
        r = np.random.RandomState(seed); pos = x
        while pos < x + w:
            bar = r.choice((0.25, 0.25, 0.5, 0.75)); gap = r.choice((0.25, 0.25, 0.5))
            if pos + bar <= x + w: self.rect(pos, y, pos + bar, y + h, colour)
            pos += bar + gap
        return self

    def matrix(self, x, y, size, n=14, seed=1, colour=INK):
        """A square of made-up modules with a solid edge, like a matrix code. It encodes nothing."""
        r = np.random.RandomState(seed); m = size / n
        for i in range(n):
            for j in range(n):
                if i == 0 or j == 0 or ((i == n - 1 or j == n - 1) and (i + j) % 2 == 0) or (0 < i < n - 1 and 0 < j < n - 1 and r.rand() < .5): self.rect(x + i * m, y + j * m, x + (i + 1) * m, y + (j + 1) * m, colour)
        return self

    def warning(self, x, y, size, kind="!", colour=AMBER):
        """A warning triangle with its base at y: "!" general, "bolt" electricity, "hot" a hot surface."""
        h = size * 0.866; self.tris([[(x, y), (x + size, y), (x + size / 2, y + h)]], BLACK)
        k = size * 0.13; self.tris([[(x + k * 1.75, y + k), (x + size - k * 1.75, y + k), (x + size / 2, y + h - k * 2)]], colour)
        cx = x + size / 2
        if kind == "bolt": self.tris([[(cx + .02 * size, y + .60 * size), (cx - .10 * size, y + .36 * size), (cx + .03 * size, y + .40 * size)], [(cx - .03 * size, y + .40 * size), (cx + .10 * size, y + .42 * size), (cx - .04 * size, y + .17 * size)]], BLACK)
        elif kind == "hot":
            for dx in (-.09, 0, .09): self.rect(cx + dx * size - .018 * size, y + .30 * size, cx + dx * size + .018 * size, y + .50 * size, BLACK)
            self.rect(cx - .16 * size, y + .20 * size, cx + .16 * size, y + .25 * size, BLACK)
        else: self.rect(cx - .03 * size, y + .30 * size, cx + .03 * size, y + .58 * size, BLACK); self.rect(cx - .03 * size, y + .19 * size, cx + .03 * size, y + .25 * size, BLACK)
        return self
