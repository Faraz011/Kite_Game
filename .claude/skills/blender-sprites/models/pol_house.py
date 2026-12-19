"""An old-city (pol) house with a flat terrace, tilted a little so the terrace floor shows.

Framed 11 x 11 units whatever the variant (render with --padding 0): the house is 10 wide and
centred, the terrace's front edge is at z = 7.2, and what stands on the roof goes up to 11. Render part "house", draw people on the
terrace, then draw part "front" (the low front parapet, same frame) over their feet.

params (all optional):
    part     house | front                     "house"
    wall     hex colour of the plaster         "#e9a58d"
    trim     hex colour of mouldings           "#fff1d8"
    wood     hex colour of shutters, balcony   "#2f7f86"
    plan     0-5: which windows, balcony and rooftop things   0
    tilt     degrees the camera looks down     11
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402

TOP, W, DEEP = 7.2, 9.96, 5.0
FRONT = -DEEP / 2


def window(m, x, z, w, h, c, shut=True, point=0.16):
    S.sheet(m, S.arch(x, z - 0.1, w + 0.34, h + 0.3, point=point), FRONT - 0.07, c["trim"], "surround", 0.1)
    S.sheet(m, S.arch(x, z, w, h, point=point * 0.8), FRONT - 0.09, c["dark"], "hole", 0.02)
    S.box(m, x, FRONT - 0.2, z - 0.22, w + 0.6, 0.36, 0.13, c["trim"], 0.03, "sill")
    if shut:
        for d in (-1, 1):
            sh = S.box(m, 0, 0, 0, w * 0.5, 0.06, h * 0.72, c["wood"], 0.015, "shutter")
            sh.location = (x + d * (w * 0.5 + w * 0.22), FRONT - 0.2, z)
            sh.rotation_euler = (0, 0, d * math.radians(-18))
            for k in range(4):
                sl = S.box(m, 0, -0.05, h * (0.1 + 0.15 * k), w * 0.36, 0.03, h * 0.05, c["wood2"], 0, "slat")
                sl.location, sl.rotation_euler = sh.location, sh.rotation_euler
    else:
        for k in (-0.25, 0, 0.25):
            S.tube(m, [(x + k * w, FRONT - 0.12, z), (x + k * w, FRONT - 0.12, z + h * 0.82)], 0.03, c["wood"], "bar")


def balcony(m, x, z, w, c):
    """A jharokha: brackets, carved rail, slim columns and a curved little roof."""
    y = FRONT - 0.55
    for d in (-0.8, 0, 0.8):
        S.tube(m, [(x + d * w / 2, FRONT, z - 0.75), (x + d * w / 2, FRONT - 0.35, z - 0.5), (x + d * w / 2, y - 0.3, z)], 0.09, c["wood2"], "bracket")
    S.box(m, x, y, z, w, 1.1, 0.16, c["trim"], 0.03)
    S.sheet(m, S.arch(x, z + 0.16, w * 0.62, 2.0, point=0.2), FRONT - 0.06, c["dark"], "door", 0.02)
    S.box(m, x, y - 0.5, z + 0.16, w, 0.09, 0.6, c["wood"], 0.02, "rail")
    n = max(3, int(w / 0.5))
    for i in range(n):
        S.sheet(m, S.arch(x - w / 2 + w * (i + 0.5) / n, z + 0.27, w / n * 0.5, 0.38, 6), y - 0.56, c["wood2"], "jali", 0.02)
    for i in range(4):
        S.tube(m, [(x - w * 0.47 + w * 0.94 * i / 3, y - 0.45, z + 0.7), (x - w * 0.47 + w * 0.94 * i / 3, y - 0.45, z + 2.05)], 0.065, c["trim"], "column")
    S.box(m, x, y, z + 2.02, w * 1.16, 1.4, 0.13, c["trim"], 0.04)
    S.lathe(m, [(w * 0.56, 0), (w * 0.54, 0.14), (w * 0.42, 0.36), (w * 0.22, 0.52), (0.05, 0.6), (0.04, 0.8)], c["wood"], x, y, z + 2.14, 28, 0.5, "cupola")


def rooftop(m, plan, c, rnd):
    z, back = TOP, DEEP / 2 - 0.9
    if plan in (0, 3):  # the stair room, with a small chhatri or a water tank on it
        x = -3.1 if plan == 0 else 3.0
        S.box(m, x, back, z, 2.5, 1.7, 1.75, c["wall2"], 0.03)
        S.box(m, x, back, z + 1.75, 2.8, 1.95, 0.14, c["trim"], 0.03)
        S.box(m, x + 0.2, back - 0.88, z, 0.85, 0.06, 1.45, c["wood"], 0.02)
        if plan == 0:
            S.lathe(m, [(0.5, 0), (0.52, 0.1), (0.52, 0.62), (0.46, 0.72), (0.16, 0.78)], c["tank"], x - 0.4, back, z + 1.89, name="tank")
    if plan in (1, 4):  # a black plastic tank on a stand
        x = 3.2 if plan == 1 else -3.2
        for dx in (-0.5, 0.5):
            S.box(m, x + dx, back, z, 0.14, 0.8, 0.55, c["trim"])
        S.lathe(m, [(0.72, 0), (0.74, 0.1), (0.72, 0.3), (0.75, 0.4), (0.72, 0.62), (0.75, 0.72), (0.7, 1.15), (0.25, 1.35), (0.25, 1.45)], c["tank"], x, back, z + 0.55, name="tank")
    if plan in (1, 2, 5):  # washing on a line
        x0, x1 = (-4.0, 0.6) if plan != 2 else (-0.4, 4.2)
        for x in (x0, x1):
            S.tube(m, [(x, back, z), (x, back, z + 1.75)], 0.05, c["wood2"], "pole")
        pts = [(x0 + (x1 - x0) * i / 12, back, z + 1.7 - 0.3 * math.sin(math.pi * i / 12)) for i in range(13)]
        S.tube(m, pts, 0.018, c["dark"], "line")
        for i, col in enumerate(("#f4c542", "#e4557f", "#fff4e0", "#3d9aa1", "#ef8a3c")):
            a, b = pts[1 + i * 2], pts[2 + i * 2]
            h = 0.75 + 0.35 * rnd.random()
            S.sheet(m, [(a[0] - 0.05, a[2]), (a[0] + 0.03, a[2] - h), (b[0] + 0.12, b[2] - h * 0.95), (b[0] + 0.05, b[2])], back - 0.03, S.material(col, 0.85, 0.12), "cloth")
    if plan in (2, 5):  # a dish and potted tulsi
        x = -3.4 if plan == 2 else 3.6
        S.tube(m, [(x, back, z), (x, back, z + 0.8)], 0.05, c["tank"], "mast")
        d = S.lathe(m, [(0.05, 0), (0.35, 0.06), (0.55, 0.2), (0.57, 0.2)], S.material("#e8e4da", 0.5), name="dish")
        d.location, d.rotation_euler = (x, back - 0.1, z + 0.95), (math.radians(62), 0, math.radians(25))
    if plan in (3, 5):  # a small chhatri pavilion
        x = -2.9 if plan == 3 else -0.2
        if plan == 3:
            for dx in (-0.75, 0.75):
                for dy in (-0.45, 0.45):
                    S.tube(m, [(x + dx, back + dy, z), (x + dx, back + dy, z + 1.3)], 0.075, c["trim"], "post")
            S.box(m, x, back, z + 1.28, 2.0, 1.4, 0.12, c["trim"], 0.03)
            S.lathe(m, [(0.82, 0), (0.86, 0.15), (0.7, 0.5), (0.35, 0.78), (0.07, 0.9), (0.04, 1.15)], c["wood"], x, back, z + 1.4, 32, 0.8, "dome")
    for i in range(2 + plan % 2):
        x = -4.4 + 0.55 * i if plan % 2 else 4.4 - 0.55 * i
        S.lathe(m, [(0.14, 0), (0.2, 0.28), (0.22, 0.3)], S.material("#b85a36", 0.8), x, back + 0.3, z, 16, name="pot")
        S.ball(m, x, back + 0.3, z + 0.5, 0.25, 0.22, 0.28, S.material("#4d8a45", 0.9), "leaves", 12)


def build(params):
    g = params.get
    root = S.empty("pol_house")
    S.frame(root, -5.5, 5.5, 0, 11)
    m = S.empty("tilted", root)
    tilt = math.radians(float(g("tilt", 11)))
    m.rotation_euler = (tilt, 0, 0)
    # Keep the terrace's front edge at z = TOP after tilting about the origin.
    m.location = (0, 0, TOP - (TOP * math.cos(tilt) + FRONT * math.sin(tilt)))
    wall, trim, wood = g("wall", "#e9a58d"), g("trim", "#fff1d8"), g("wood", "#2f7f86")
    c = {"wall": S.material(wall, 0.9), "wall2": S.material(S.mix(wall, "#ffffff", 0.18), 0.9), "trim": S.material(trim, 0.8),
         "wood": S.material(wood, 0.6), "wood2": S.material(S.mix(wood, "#1c1020", 0.4), 0.6),
         "dark": S.material("#3b2a3c", 0.9), "tank": S.material("#3c3b46", 0.5), "floor": S.material(S.mix(wall, "#ead2b2", 0.6), 0.95)}
    plan = int(g("plan", 0)) % 6
    rnd = random.Random(plan + 11)

    if g("part", "house") == "front":  # a low wall with a cut pattern, over people's feet
        S.box(m, 0, FRONT + 0.12, TOP, W, 0.24, 0.5, c["wall2"], 0.02)
        S.box(m, 0, FRONT + 0.1, TOP + 0.5, W + 0.04, 0.4, 0.13, c["trim"], 0.03)
        for i in range(12):
            x = -W / 2 + W * (i + 0.5) / 12
            S.sheet(m, [(x, TOP + 0.08), (x + 0.2, TOP + 0.26), (x, TOP + 0.44), (x - 0.2, TOP + 0.26)], FRONT - 0.02, c["wood2"], "cut", 0.01)
        return root

    S.box(m, 0, 0, -0.1, W, DEEP, TOP, c["wall"])
    S.box(m, 0, 0, TOP - 0.12, W, DEEP, 0.12, c["floor"])
    S.box(m, 0, DEEP / 2 - 0.12, TOP, W, 0.24, 0.8, c["wall2"], 0.02)
    S.box(m, 0, DEEP / 2 - 0.12, TOP + 0.8, W, 0.36, 0.12, c["trim"], 0.02)
    for d in (-1, 1):
        S.box(m, d * (W / 2 - 0.12), 0, TOP, 0.24, DEEP, 0.62, c["wall2"], 0.02)
    S.box(m, 0, FRONT - 0.12, TOP - 0.32, W, 0.42, 0.3, c["trim"], 0.04, "cornice")
    for i in range(20):
        S.box(m, -W / 2 + W * (i + 0.5) / 20, FRONT - 0.1, TOP - 0.58, 0.17, 0.3, 0.26, c["trim"], 0.02, "dentil")
    S.box(m, 0, FRONT - 0.07, 3.35, W, 0.22, 0.22, c["trim"], 0.03, "course")
    S.box(m, 0, FRONT - 0.07, -0.1, W, 0.22, 0.22, c["trim"], 0.03, "course")
    for d in (-1, 1):
        S.box(m, d * (W / 2 - 0.24), FRONT - 0.05, -0.1, 0.44, 0.16, TOP - 0.5, c["wall2"], 0.02, "pilaster")

    for z, row in ((4.15, 0), (0.85, 1)):
        kind = (plan + row) % 3
        if kind == 0:
            window(m, -3.2, z, 1.1, 1.85, c)
            window(m, 3.2, z, 1.1, 1.85, c)
            balcony(m, 0, z - 0.35, 2.7, c) if row == 0 else window(m, 0, z, 1.3, 1.85, c, False)
        elif kind == 1:
            for x in (-3.35, -1.1, 1.15, 3.4):
                window(m, x, z, 0.95, 1.8, c, x in (-3.35, 1.15))
        else:
            balcony(m, -2.3, z - 0.35, 2.9, c)
            window(m, 1.35, z, 1.05, 1.8, c)
            window(m, 3.55, z, 1.05, 1.8, c, False)
    rooftop(m, plan, c, rnd)
    return root
