"""The player's own terrace for the 3D view: tiled floor, parapet, and what a family brings up on Uttarayan.

The floor is at z = 0, 15 wide (X) and 17 deep (Y). The open sky is towards +Y, the viewer at -Y.

params (all optional):
    wall     hex colour of the parapet plaster   "#e9a58d"
    trim     hex colour of copings               "#fff1d8"
    wood     hex colour of the cut pattern       "#2f7f86"
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402

W, BACK, FRONT = 15.0, -13.0, 2.6  # the flyer stands at 0, 0


def parapet(root, x0, y0, x1, y1, c):
    n = math.hypot(x1 - x0, y1 - y0)
    along_x = abs(x1 - x0) > abs(y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w, d = (n, 0.26) if along_x else (0.26, n)
    S.box(root, cx, cy, 0, w, d, 0.62, c["wall"], 0.02)
    S.box(root, cx, cy, 0.62, w + 0.1, d + 0.16, 0.12, c["trim"], 0.03)
    k = int(n / 0.8)
    for i in range(k):
        f = (i + 0.5) / k
        px, py = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f
        if along_x:
            S.sheet(root, [(px, 0.12), (px + 0.2, 0.32), (px, 0.52), (px - 0.2, 0.32)], py - 0.15, c["wood"], "cut", 0.01)
        S.ball(root, px, py, 0.76, 0.07, 0.07, 0.06, c["gold"] if i % 2 else c["orange"], "marigold", 10)


def pot(root, x, y, r, flower):
    S.lathe(root, [(r * 0.7, 0), (r, r * 1.3), (r * 1.12, r * 1.35), (r * 1.12, r * 1.55), (r * 0.9, r * 1.55)], S.material("#b85a36", 0.85), x, y, 0, 24, name="pot")
    rnd = random.Random(int(x * 10 + y))
    leaf = [S.material("#4d8a45", 0.8), S.material("#6aa651", 0.8), S.material("#3c7440", 0.8)]
    for i in range(16):
        a, q = rnd.random() * 6.28, rnd.random() * r * 1.1
        S.ball(root, x + q * math.cos(a), y + q * math.sin(a), r * (1.7 + rnd.random() * 1.3), r * 0.42, r * 0.42, r * 0.3, leaf[i % 3], "leaf", 8)
        if flower and i % 2:
            S.ball(root, x + q * math.cos(a), y + q * math.sin(a), r * (2.3 + rnd.random() * 1.1), r * 0.2, r * 0.2, r * 0.17, flower, "flower", 8)


def small_kite(root, x, y, z, s, turn, lean, a, b):
    k = S.empty("spare", root)
    k.location, k.rotation_euler, k.scale = (x, y, z), (lean, 0, turn), (s, s, s)
    S.sheet(k, [(0, 1.8), (0.9, 0.95), (0, 0.95)], 0, a, "q1", 0.01)
    S.sheet(k, [(0, 1.8), (-0.9, 0.95), (0, 0.95)], 0, b, "q2", 0.01)
    S.sheet(k, [(0, 0.0), (0.9, 0.95), (0, 0.95)], 0, b, "q3", 0.01)
    S.sheet(k, [(0, 0.0), (-0.9, 0.95), (0, 0.95)], 0, a, "q4", 0.01)
    stick = S.material("#8a5a2c", 0.6)
    S.tube(k, [(0, -0.02, 0), (0, -0.02, 1.8)], 0.02, stick)
    S.tube(k, [(-0.9 + 0.15 * i, -0.02, 0.95 + 0.32 * (1 - (i / 6 - 1) ** 2)) for i in range(13)], 0.016, stick)


def build(params):
    g = params.get
    root = S.empty("terrace")
    wall = g("wall", "#e9a58d")
    c = {"wall": S.material(S.mix(wall, "#ffffff", 0.12), 0.9), "trim": S.material(g("trim", "#fff1d8"), 0.8), "wood": S.material(g("wood", "#2f7f86"), 0.6),
         "gold": S.material("#ffbe1a", 0.7), "orange": S.material("#f0781e", 0.7), "dark": S.material("#2c2430", 0.5)}
    rnd = random.Random(5)
    S.box(root, 0, (FRONT + BACK) / 2, -0.9, W, FRONT - BACK, 0.8, S.material("#a98372", 0.95))
    S.box(root, 0, FRONT + 0.12, -8.5, W, 0.24, 8.4, c["wall"])
    S.box(root, 0, FRONT + 0.2, -0.42, W + 0.3, 0.5, 0.3, c["trim"], 0.03)
    shades = [S.material(S.mix("#d99a72", h, 0.3 * rnd.random()), 0.75) for h in ("#b9684a", "#f3d2ac", "#c97f5c", "#e8b48c", "#d99a72")]
    cream, blue = S.material("#f4e6cf", 0.6), S.material("#3f7f95", 0.6)
    n, t = 15, 1.0
    for i in range(n):
        for j in range(16):
            x, y = -W / 2 + (i + 0.5) * t, FRONT - 0.15 - (j + 0.5) * t
            S.box(root, x, y, -0.1, t * 0.965, t * 0.965, 0.1, rnd.choice(shades), 0.018, "tile")
            if i < n - 1 and j < 15:
                S.box(root, x + t / 2, y - t / 2, -0.1, 0.24, 0.24, 0.108, cream if (i + j) % 2 else blue, 0, "dot").rotation_euler = (0, 0, 0)
    parapet(root, -W / 2, FRONT, W / 2, FRONT, c)
    for d in (-1, 1):
        parapet(root, d * W / 2, BACK, d * W / 2, FRONT, c)
        S.box(root, d * W / 2, FRONT, 0, 0.5, 0.5, 1.0, c["wall"], 0.03)
        S.lathe(root, [(0.3, 0), (0.34, 0.08), (0.22, 0.22), (0.26, 0.4), (0.06, 0.6), (0.03, 0.75)], c["wood"], d * W / 2, FRONT, 1.0, 24, name="finial", ribs=8)
        S.tube(root, [(d * W / 2, FRONT, 0.9), (d * W / 2, FRONT, 2.55)], 0.05, c["wood"], "pole")
    # A striped dhurrie with the day's things on it.
    stripes = ["#d8345f", "#fff0d0", "#f0a21e", "#2f7f86", "#fff0d0", "#7a3f8c"]
    for i in range(12):
        S.box(root, 4.3, -1.6 - i * 0.22, 0, 2.6, 0.22, 0.03, S.material(stripes[i % 6], 0.95), 0, "dhurrie")
    steel = S.material("#cfd3d8", 0.25)
    S.lathe(root, [(0.1, 0), (0.5, 0.02), (0.56, 0.1), (0.53, 0.1), (0.48, 0.04), (0.05, 0.035)], steel, 4.6, -2.3, 0.03, 32, name="thali")
    for i in range(10):
        a = i * 0.9
        S.ball(root, 4.6 + 0.26 * math.cos(a) * (i % 3) / 2, -2.3 + 0.26 * math.sin(a) * (i % 3) / 2, 0.17 + 0.13 * (i > 6), 0.11, 0.11, 0.11, S.material("#c98a3c", 0.8), "laddoo", 12)
    S.lathe(root, [(0.1, 0), (0.13, 0.3), (0.12, 0.3), (0.08, 0.04)], steel, 5.25, -2.6, 0.03, 20, name="glass")
    for x, y, col in ((3.5, -2.1, "#d81e78"), (3.7, -3.2, "#0a8f8a")):  # spare charkhis on their sides
        wood = S.material("#b9722f", 0.4)
        for z, r, h, m in ((0.03, 0.34, 0.08, wood), (0.11, 0.24, 0.42, S.material(col, 0.5)), (0.53, 0.34, 0.08, wood), (0.61, 0.05, 0.35, S.material("#6e3f1c", 0.5))):
            S.lathe(root, [(r, 0), (r, h)], m, x, y, z, 28, name="reel")
    # The music: a red two-speaker box on a stool.
    S.box(root, -5.4, 0.9, 0, 1.2, 0.7, 0.55, S.material("#7a4a2c", 0.7), 0.03, "stool")
    S.box(root, -5.4, 0.9, 0.55, 1.7, 0.55, 0.85, S.material("#c4262e", 0.35), 0.06, "stereo")
    for d in (-1, 1):
        sp = S.lathe(root, [(0.3, 0), (0.3, 0.04), (0.22, 0.04), (0.08, 0.01), (0.07, 0.05), (0.01, 0.06)], c["dark"], name="speaker")
        sp.location, sp.rotation_euler = (-5.4 + d * 0.48, 0.62, 0.95), (math.radians(90), 0, 0)
    S.box(root, -5.4, 0.61, 1.22, 0.5, 0.03, 0.1, S.material("#ffe08a", 0.4), 0, "dial")
    cols = [S.material(h, 0.75, 0.1) for h in ("#f7a400", "#3a2a86", "#d81e78", "#0a8f8a", "#fff0d0", "#e4553a", "#6aa651")]
    for i, (x, turn) in enumerate(((-3.7, 0.15), (-3.1, -0.1), (5.9, 0.1), (6.4, -0.2))):
        small_kite(root, x, FRONT - 0.5, 0, 0.85, turn, math.radians(-16), cols[i], cols[(i * 2 + 3) % 7])
    for x, y, r, f in ((-6.8, 1.9, 0.34, c["orange"]), (-6.75, 0.6, 0.26, None), (6.8, 0.9, 0.3, c["gold"]), (6.85, -0.4, 0.36, S.material("#e4557f", 0.7)), (-6.8, -2.4, 0.36, c["gold"]), (6.7, -4.6, 0.3, None)):
        pot(root, x, y, r, f)
    return root
