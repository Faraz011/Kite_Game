"""The charkhi: a turned-wood reel with two rims, wound string and long handles.

Lies along X, so the front view shows it side on. animate() rolls it once about its own
axle: the rims' painted studs and the string's winds move, so it reads as spinning.

params (all optional):
    string   hex colour of the wound string   "#3a2a86"
    wood     hex colour of rims and handles   "#c27a34"
    paint    hex colour of the rims' studs    "#ffd166"
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402

STUDS = 4  # one loop turns by one stud, so few frames still loop


def along_x(ob):
    ob.rotation_euler = (0, math.radians(90), 0)
    return ob


def build(params):
    string = params.get("string", "#3a2a86")
    wood, paint = params.get("wood", "#c27a34"), params.get("paint", "#ffd166")
    root = S.empty("charkhi")
    S.frame(root, -1.0, 1.0, -0.56, 0.56)
    turn = S.empty("turn", root)
    m, dark, gold = S.material(wood, 0.35), S.material(S.mix(wood, "#2a1410", 0.45), 0.35), S.material(paint, 0.5, 0.2)
    for d in (-1, 1):  # handles with turned beads
        prof = [(0.05, 0.4), (0.09, 0.5), (0.1, 0.58), (0.06, 0.64), (0.07, 0.8), (0.085, 0.92), (0.05, 0.985), (0.01, 1.0)]
        prof = prof if d > 0 else [(r, -h) for r, h in reversed(prof)]
        along_x(S.lathe(turn, prof, dark, name="handle"))
        a, b = (0.4, 0.52) if d > 0 else (-0.52, -0.4)
        e = 0.03
        along_x(S.lathe(turn, [(0.46, a), (0.52, a + e), (0.52, b - e), (0.46, b)], m, name="rim"))
        along_x(S.lathe(turn, [(0.525, (a + b) / 2 - 0.014), (0.53, (a + b) / 2), (0.525, (a + b) / 2 + 0.014)], dark, name="groove"))
        for i in range(STUDS * 2):
            an = math.pi * i / STUDS
            if i % 2 == 0:
                S.ball(turn, (a + b) / 2, 0.52 * math.cos(an), 0.52 * math.sin(an), 0.04, 0.05, 0.05, gold, "stud", 12)
    along_x(S.lathe(turn, [(0.33, -0.4), (0.39, -0.3), (0.4, 0.0), (0.39, 0.3), (0.33, 0.4)], S.material(string, 0.45, 0.12), name="thread"))
    light, deep = S.material(S.mix(string, "#ffffff", 0.45), 0.5, 0.15), S.material(S.mix(string, "#000000", 0.35), 0.5)
    for k in range(STUDS):  # crossed winds that show the spin
        for dirn, mat in ((1, light), (-1, deep)):
            pts = []
            for i in range(25):
                f = i / 24
                an = 2 * math.pi * (k / STUDS + dirn * 0.35 * f)
                r = 0.405 - 0.06 * abs(2 * f - 1) ** 3
                pts.append((-0.39 + 0.78 * f, r * math.cos(an), r * math.sin(an)))
            S.tube(turn, pts, 0.014, mat, "wind")
    return root


def animate(root, t):
    turn = next(c for c in root.children if c.name.startswith("turn"))
    turn.rotation_euler = (2 * math.pi * t / STUDS, 0, 0)
