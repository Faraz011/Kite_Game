# PROTOTYPE - NOT FOR PRODUCTION
"""Packs the photographed surfaces and skies for the 3D view into assets/real.js.

    python real.py <folder with the Poly Haven files> <out.js>

The sources are CC0, from polyhaven.com (names in assets/provenance.yaml). Skies keep the part above
the horizon, stored as 1 - exp(-light), so the game can win back the bright parts.
"""
import base64, io, json, math, os, sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]


def webp(a, q):
    b = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(b, "WEBP", quality=q, method=6)
    return b.getvalue()


def uri(b):
    return "data:image/webp;base64," + base64.b64encode(b).decode()


def hdr(path):
    d = open(path, "rb").read(); i = d.index(b"\n\n") + 2; j = d.index(b"\n", i)
    h, w = (int(x) for x in d[i:j].split()[1::2]); p = j + 1; buf = np.frombuffer(d, np.uint8); out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        assert buf[p] == 2 and buf[p + 1] == 2; p += 4
        for c in range(4):
            x, row = 0, out[y, :, c]
            while x < w:
                n = int(buf[p]); p += 1
                if n > 128: row[x:x + n - 128] = buf[p]; p += 1; x += n - 128
                else: row[x:x + n] = buf[p:p + n]; p += n; x += n
    return out[..., :3].astype(np.float32) * np.exp2(out[..., 3:].astype(np.float32) - 136)


real = {}
# name: file, pixels, mean brightness to settle on, how much of its own hue stays
for n, (f, px, mean, hue) in {"concrete": ("dirty_concrete", 1024, 0.62, 0.7), "stain": ("concrete_wall_003", 1024, 0.7, 0.45), "paint": ("white_rough_plaster", 1024, 0.74, 0.5),
                              "brick": ("brick_wall_006", 1024, 0.46, 0.85)}.items():
    a = np.asarray(Image.open(f"{SRC}/{f}_d.jpg").convert("RGB").resize((px, px), Image.LANCZOS), np.float32) / 255
    g = a.mean(2, keepdims=True); a = g + (a - g) * hue; a *= mean / a.mean()
    b = np.asarray(Image.open(f"{SRC}/{f}_n.jpg").convert("RGB").resize((512, 512), Image.LANCZOS), np.float32)
    real[n] = uri(webp(a * 255, 74)); real[n + "N"] = uri(webp(b, 80))
for n, (f, w, gain) in {"noon": ("kloofendal_48d_partly_cloudy_puresky", 4096, 0.62), "dusk": ("belfast_sunset_puresky", 2048, 0.8)}.items():
    a = hdr(f"{SRC}/{f}.hdr"); h = a.shape[0]; lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    y, x = np.unravel_index(np.argmax(lum), lum.shape); low = round(h * (0.5 + 5 / 180)); top = a[:low]
    k = gain / np.median(lum[: h // 2]) * 0.35; v = 1 - np.exp(-top * k); v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - 0.055)
    b = webp(v * 255, 84); rim = np.median(top[round(h * 0.475):round(h * 0.495)].reshape(-1, 3), 0) * k
    real[n] = uri(b); real[n + "At"] = {"sun": [round((x + 0.5) / a.shape[1], 4), round(90 - (y + 0.5) / h * 180, 2)], "low": -5, "rim": [round(float(c), 4) for c in rim]}
    print(n, v.shape, len(b) // 1000, "KB", real[n + "At"], flush=True)
with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write("// PROTOTYPE - NOT FOR PRODUCTION. Made by assets/source/real.py from CC0 photographs (polyhaven.com). Do not edit.\nwindow.REAL = " + json.dumps(real, separators=(",", ":")) + ";\n")
print({k: len(v) // 1000 for k, v in real.items() if isinstance(v, str)}, os.path.getsize(OUT) // 1000, "KB")
