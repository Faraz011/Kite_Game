# PROTOTYPE - NOT FOR PRODUCTION
"""Pack the rendered sheets into a few .webp atlases, and into art.js for the page. Usage: pack.py <renders> <assets folder>"""
import sys, io, base64, json, os
from PIL import Image
src, dst = sys.argv[1:3]; os.makedirs(dst + "/sprites", exist_ok=True)
HAZE = (214, 233, 238)
def frames(n, s):
    im = Image.open(f"{src}/{n}.png").convert("RGBA")
    return [im.crop((x, y, x + s, y + s)) for y in range(0, im.height, s) for x in range(0, im.width, s)]
def haze(im, f):  # further things take on the colour of the air
    r = Image.new("RGBA", im.size, HAZE + (255,)); out = Image.blend(im, r, f); out.putalpha(im.getchannel("A")); return out
art = {}
def sheet(name, ims, cols, box=None, scale=1.0, q=88, **meta):
    if box: ims = [i.crop(box) for i in ims]
    if scale != 1: ims = [i.resize((round(i.width * scale), round(i.height * scale)), Image.LANCZOS) for i in ims]
    w, h = ims[0].size; S = Image.new("RGBA", (w * cols, h * -(-len(ims) // cols)))
    for k, i in enumerate(ims): S.paste(i, (k % cols * w, k // cols * h))
    b = io.BytesIO(); S.save(b, "WEBP", quality=q, method=6, alpha_quality=95)
    open(f"{dst}/sprites/{name}.webp", "wb").write(b.getvalue())
    ox, oy, ppu = meta.pop("ox"), meta.pop("oy"), meta.pop("ppu")
    bx, by = box[:2] if box else (0, 0)
    art[name] = dict(w=w, h=h, cols=cols, n=len(ims), ox=round((ox - bx) * scale, 2), oy=round((oy - by) * scale, 2), ppu=round(ppu * scale, 2), src="data:image/webp;base64," + base64.b64encode(b.getvalue()).decode())
    print(f"{name:12} {S.size} {len(b.getvalue()) // 1024} KB")
# ox, oy: the model's own origin in a frame (kites: the bridle; people and houses: the ground). ppu: px per model unit
sheet("you", frames("kite_you", 384)[:12], 4, (16, 8, 368, 376), ox=192, oy=167, ppu=158)
sheet("rival", frames("kite_rival", 384)[:12], 4, (16, 8, 368, 376), ox=192, oy=160, ppu=151)
sheet("flyYou", frames("flyer_you", 320)[:8], 8, (80, 80, 244, 320), ox=160, oy=312, ppu=113.4)
sheet("flyRival", frames("flyer_rival", 320)[:8], 8, (80, 80, 244, 320), ox=160, oy=312, ppu=113.4)
crowd = []
for i in range(6): crowd += frames(f"crowd{i}_idle", 192)[:6] + frames(f"crowd{i}_cheer", 192)[:8]
sheet("crowd", crowd, 14, (36, 28, 166, 192), ox=96, oy=187, ppu=68, q=85)
sheet("charkhi", frames("charkhi", 320)[:6], 3, (8, 66, 312, 254), ox=160, oy=160, ppu=140)
sheet("house", [frames(f"house{i}", 704)[0] for i in range(6)], 3, (32, 14, 672, 704), ox=352, oy=704, ppu=64, scale=0.8, q=84)
sheet("front", [frames(f"front{i}", 704)[0] for i in range(6)], 2, (32, 192, 672, 250), ox=352, oy=704, ppu=64, scale=0.8)
sheet("houseFar", [haze(frames(f"house{i}", 704)[0], .48) for i in range(6)], 6, (32, 14, 672, 704), ox=352, oy=704, ppu=64, scale=0.36, q=80)
sheet("landmark", [haze(frames(n, 384)[0], .4) for n in ("temple", "clock", "dome", "palm")], 4, ox=192, oy=376, ppu=36.8, scale=0.8, q=84)
sheet("cloud", [frames(f"cloud{i}", 512)[0] for i in (1, 2, 3, 4)], 2, (16, 130, 496, 380), ox=256, oy=335, ppu=50, q=80)
sheet("farKite", [haze(frames("kite_far_" + c, 128)[0], .3) for c in "abc"], 3, ox=64, oy=56, ppu=52)
open(dst + "/art.js", "w", encoding="utf-8").write("// PROTOTYPE - NOT FOR PRODUCTION\n// The sprites of assets/sprites/, embedded so the page also works opened from disk. Made by assets/source/pack.py.\nwindow.ART = " + json.dumps(art, separators=(",", ":")) + ";\n")
print("art.js", os.path.getsize(dst + "/art.js") // 1024, "KB")
