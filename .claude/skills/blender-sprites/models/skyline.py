"""Things behind the rooftops: a temple tower, a clock tower, a palm, and soft clouds.

Each stands on z = 0 and is framed 10 x 10 units, except clouds (framed to fit).

params (all optional):
    kind     temple | clock | dome | palm | cloud   "temple"
    color    hex colour of the main part            "#f0c79a"
    trim     hex colour of mouldings                "#fff1d8"
    accent   hex colour of flag, dome or leaves     "#e4553a"
    seed     number: the shape of a cloud           1
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402


def shikhara(root, x, z, r, h, m, trim, accent, flag):
    prof = [(r * (1 - f ** 2.2) + 0.1 * r, h * f) for f in [i / 16 for i in range(16)]]
    S.lathe(root, prof, m, x, 0, z, 64, name="tower", ribs=12)
    for i in range(1, 8):
        f = i / 8
        rr = r * (1 - f ** 2.2) + 0.12 * r
        S.lathe(root, [(rr, 0), (rr * 1.04, 0.05), (rr, 0.1)], trim, x, 0, z + h * f, 48, name="ring")
    S.lathe(root, [(r * 0.2, 0), (r * 0.36, 0.12), (r * 0.36, 0.24), (r * 0.18, 0.34)], trim, x, 0, z + h * 0.94, 32, name="amalaka", ribs=14)
    S.lathe(root, [(0.06, 0), (0.15, 0.14), (0.05, 0.3), (0.02, 0.5)], S.material("#f2b632", 0.3, 0.2), x, 0, z + h * 0.94 + 0.34, 16, name="kalash")
    if flag:
        S.tube(root, [(x, 0, z + h), (x, 0, z + h + 1.5)], 0.035, S.material("#6e3f1c"), "pole")
        S.sheet(root, [(x, z + h + 1.5), (x + 1.2, z + h + 1.25), (x + 0.75, z + h + 1.1), (x + 1.1, z + h + 0.85), (x, z + h + 0.8)], -0.05, accent, "flag")


def cloud(root, seed):
    """A heap of round puffs with a flat underside, biggest in the middle."""
    rnd = random.Random(seed)
    white = S.material("#ffffff", 1.0, 0.3)
    puffs = []
    n = 6 + rnd.randrange(3)
    for i in range(n):
        f = i / (n - 1)
        r = 0.75 + 0.75 * math.sin(math.pi * f) * rnd.uniform(0.8, 1.15)
        puffs.append((-3.6 + 7.2 * f, rnd.uniform(-0.3, 0.3), r * 0.35, r))
    peak = rnd.uniform(-1.1, 1.1)
    for dx, z, r in ((0.0, 1.45, 1.4), (-1.45, 1.0, 1.0), (1.4, 0.95, 1.05), (0.75, 2.1, 0.85)):
        puffs.append((peak + dx * rnd.uniform(0.9, 1.15), rnd.uniform(0, 0.5), z, r))
    for x, y, z, r in puffs:
        ob = S.ball(root, 0, 0, 0, r, r * 0.8, r * 0.92, white, "puff", 40)
        for v in ob.data.vertices:
            v.co.x, v.co.y, v.co.z = v.co.x + x, v.co.y + y, v.co.z + z
            if v.co.z < 0:
                v.co.z *= 0.12


def build(params):
    g = params.get
    kind = g("kind", "temple")
    root = S.empty("skyline")
    if kind == "cloud":
        cloud(root, int(g("seed", 1)))
        return root
    S.frame(root, -5, 5, 0, 10)
    m, trim = S.material(g("color", "#f0c79a"), 0.9), S.material(g("trim", "#fff1d8"), 0.8)
    accent, dark = S.material(g("accent", "#e4553a"), 0.8, 0.15), S.material("#6a4a55", 0.9)
    if kind == "temple":
        S.box(root, 0, 0.5, 0, 7.4, 3, 2.2, m, 0.04)
        S.box(root, 0, 0.5, 2.2, 7.8, 3.3, 0.24, trim, 0.05)
        shikhara(root, 0, 2.3, 1.75, 5.4, m, trim, accent, True)
        for d in (-1, 1):
            shikhara(root, d * 2.7, 2.3, 0.95, 2.7, m, trim, accent, False)
        for x in (-2.6, 0, 2.6):
            S.sheet(root, S.arch(x, 0, 1.15, 1.75, point=0.25), -1.06, dark, "arch", 0.02)
    elif kind == "clock":
        for w, z, h in ((2.6, 0, 3.4), (2.2, 3.4, 2.5), (1.7, 5.9, 1.5)):
            S.box(root, 0, 0, z, w, w, h, m, 0.03)
            S.box(root, 0, 0, z + h - 0.12, w + 0.4, w + 0.4, 0.22, trim, 0.04)
        S.sheet(root, [(0.72 * math.cos(a / 24 * 6.2832), 4.65 + 0.72 * math.sin(a / 24 * 6.2832)) for a in range(24)], -1.14, trim, "dial", 0.02)
        S.tube(root, [(0, -1.2, 5.1), (0, -1.2, 4.65), (0.3, -1.2, 4.5)], 0.05, dark, "hands")
        S.sheet(root, S.arch(0, 0, 1.2, 2.3, point=0.2), -1.33, dark, "arch", 0.02)
        S.sheet(root, S.arch(0, 6.1, 0.8, 1.1, point=0.1), -0.88, dark, "bell", 0.02)
        S.lathe(root, [(0.95, 0), (1.0, 0.2), (0.8, 0.75), (0.4, 1.15), (0.08, 1.35), (0.04, 2.0)], accent, 0, 0, 7.45, 32, name="dome")
    elif kind == "dome":
        S.box(root, 0, 0, 0, 7.6, 4, 2.9, m, 0.04)
        S.box(root, 0, 0, 2.9, 7.9, 4.3, 0.22, trim, 0.04)
        S.lathe(root, [(1.9, 0), (1.9, 0.6), (2.15, 1.1), (2.1, 1.8), (1.5, 2.7), (0.6, 3.3), (0.12, 3.6), (0.05, 4.4)], accent, 0, 0, 3.1, 48, name="dome", ribs=16)
        for d in (-1, 1):
            S.lathe(root, [(0.42, 0), (0.36, 5.4), (0.6, 5.5), (0.6, 5.7), (0.34, 5.75), (0.34, 6.6), (0.5, 6.7), (0.36, 7.2), (0.05, 7.6)], trim, d * 4.2, -0.6, 0, 24, name="minar")
        for x in (-2.5, 0, 2.5):
            S.sheet(root, S.arch(x, 0, 1.5, 2.2, point=0.3), -2.06, dark, "arch", 0.02)
    else:  # palm
        trunk = [(0.5 * math.sin(i / 9 * 1.3), 0, 7.0 * i / 9) for i in range(10)]
        S.tube(root, trunk, 0.2, S.material("#a87a52", 0.9), "trunk", [1.3 - 0.05 * i for i in range(10)])
        tx, tz = trunk[-1][0], trunk[-1][2]
        leaf = [accent, S.material(S.mix(g("accent", "#4d8a45"), "#ffe9a0", 0.25), 0.8, 0.15)]
        for k in range(11):
            a = math.radians(-35 + 25 * k)
            pts_a, pts_b = [], []
            for i in range(9):
                f = i / 8
                x = tx + 3.0 * f * math.cos(a)
                z = tz + 2.2 * f * math.sin(a) * (1 - 0.35 * f) + 0.4 * f - 2.1 * f * f
                w = 0.42 * math.sin(math.pi * min(1, f * 0.92 + 0.08))
                nx, nz = -math.sin(a), math.cos(a)
                pts_a.append((x + nx * w, z + nz * w))
                pts_b.append((x - nx * w, z - nz * w - 0.12))
            S.sheet(root, pts_a + list(reversed(pts_b)), -0.1 - 0.05 * (k % 4), leaf[k % 2], "frond")
    return root
