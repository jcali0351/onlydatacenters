# python pairs.py REVIEW_DIR : two contact sheets, before on the left and after on the right, four viewpoints each
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
review = Path(sys.argv[1])
VIEWS = [("01-door", "From the door"), ("02-front-close", "Front of a bay, close"), ("03-front-oblique", "Fronts, at an angle"), ("04-row-end", "End of the rows"),
         ("05-aisle", "In the aisle between the rows"), ("06-aisle-mid", "Middle of the aisle, a rear"), ("07-rear-close", "Rear of a bay, close"), ("08-outside", "From outside the room")]
W, H, PAD, BAR = 960, 540, 12, 34
try: font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 20)
except Exception: font = ImageFont.load_default()
for n, part in enumerate((VIEWS[:4], VIEWS[4:])):
    sheet = Image.new("RGB", (2 * W + 3 * PAD, len(part) * (H + BAR + PAD) + PAD), (18, 20, 24)); d = ImageDraw.Draw(sheet)
    for r, (name, title) in enumerate(part):
        y = PAD + r * (H + BAR + PAD)
        for c, side in enumerate(("before", "after")):
            x = PAD + c * (W + PAD); im = Image.open(review / side / f"{name}.jpg").resize((W, H), Image.LANCZOS)
            d.text((x + 4, y + 5), f"{title} \u2014 {'before: painted blocks' if side == 'before' else 'after: kit racks'}", fill=(230, 233, 238), font=font); sheet.paste(im, (x, y + BAR))
    out = review / f"pairs-{n + 1}.jpg"; sheet.save(out, quality=86, optimize=True); print(out.name, out.stat().st_size)
