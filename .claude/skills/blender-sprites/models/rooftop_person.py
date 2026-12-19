"""A rounded rooftop character for Uttarayan: kite flyer or someone in the crowd.

Stands on z = 0 facing -Y, about 2 units tall. Every variant is framed the same way
(2.7 units square), so sheets share one scale and the feet sit at the bottom edge.

params (all optional):
    pose     idle | cheer | fly | point | reel | firki   "idle"
             reel: hauls the string hand over hand, then lets it run (both hands free, no charkhi)
             firki: holds a charkhi for the flyer (the charkhi itself is charkhi.py)
    wear     kurta | sari | shirt                        "kurta"
    cloth    hex colour of the clothes                   "#e5793a"
    trim     hex colour of hems, scarf or sari border    "#fff0d0"
    legs     hex colour of the trousers                  "#f3ead8"
    skin     hex colour                                  "#b5764a"
    hair     hex colour                                  "#2a1a1c"
    head     short | bun | long | turban | cap           "short"
    hat      hex colour of the turban or cap             "#d8345f"
    shades   true for sunglasses                         false
    spool    hex colour of the string on the charkhi (pose fly)   "#3a2a86"
    child    true for a smaller figure                   false
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402


def build(params):
    g = params.get
    root = S.empty("person")
    S.frame(root, -1.35, 1.35, 0.0, 2.7)
    k = 0.76 if g("child", False) else 1.0
    body = S.empty("body", root)
    body.scale = (k, k, k)
    body["pose"] = g("pose", "idle")

    cloth, trim = S.material(g("cloth", "#e5793a"), 0.85, 0.06), S.material(g("trim", "#fff0d0"), 0.8, 0.06)
    legs, skin = S.material(g("legs", "#f3ead8"), 0.85), S.material(g("skin", "#b5764a"), 0.6, 0.05)
    hair, dark = S.material(g("hair", "#2a1a1c"), 0.5), S.material("#241722", 0.4)
    wear, head = g("wear", "kurta"), g("head", "short")

    if wear == "sari":
        S.lathe(body, [(0.36, 0.02), (0.37, 0.1), (0.3, 0.5), (0.27, 0.8)], cloth, squash=0.75, name="skirt")
        S.lathe(body, [(0.375, 0.03), (0.38, 0.12)], trim, squash=0.75, name="border")
        S.lathe(body, [(0.26, 0.76), (0.28, 1.0), (0.26, 1.22), (0.12, 1.34)], trim, squash=0.7, name="blouse")
        S.tube(body, [(-0.25, -0.16, 0.78), (-0.02, -0.25, 1.0), (0.2, -0.16, 1.24), (0.22, 0.16, 1.22), (0.3, 0.24, 0.7)],
               0.085, cloth, "pallu")
    else:
        for d in (-1, 1):
            S.tube(body, [(d * 0.13, 0, 0.12), (d * 0.12, 0, 0.7)], 0.105, legs, f"leg{d}")
            S.ball(body, d * 0.14, -0.06, 0.06, 0.11, 0.18, 0.07, dark, f"shoe{d}", 16)
        low = 0.48 if wear == "kurta" else 0.66
        S.lathe(body, [(0.33, low), (0.335, low + 0.05), (0.29, 0.85), (0.29, 1.05), (0.26, 1.24), (0.12, 1.34)],
                cloth, squash=0.75, name="top")
        S.lathe(body, [(0.338, low - 0.005), (0.342, low + 0.055)], trim, squash=0.75, name="hem")
        if wear == "kurta":  # the buttoned front, and a scarf
            S.box(body, 0, -0.222, 0.98, 0.07, 0.02, 0.3, trim, 0.008)
        else:
            S.box(body, 0, -0.225, 0.86, 0.5, 0.03, 0.07, trim, 0.01)

    skull = S.empty("skull", body)
    skull.location = (0, 0, 1.6)
    S.tube(body, [(0, 0, 1.28), (0, 0, 1.45)], 0.085, skin, "neck")
    S.ball(skull, 0, 0, 0, 0.265, 0.25, 0.285, skin, "face")
    for d in (-1, 1):
        S.ball(skull, d * 0.265, 0.02, -0.02, 0.045, 0.04, 0.065, skin, f"ear{d}", 12)
    if g("shades", False):
        for d in (-1, 1):
            S.ball(skull, d * 0.105, -0.225, 0.025, 0.09, 0.045, 0.07, dark, f"lens{d}", 16)
        S.box(skull, 0, -0.245, 0.03, 0.08, 0.02, 0.02, dark)
    else:
        for d in (-1, 1):
            S.ball(skull, d * 0.1, -0.232, 0.02, 0.032, 0.025, 0.045, dark, f"eye{d}", 12)
    S.ball(skull, 0, -0.255, -0.04, 0.035, 0.035, 0.035, skin, "nose", 12)
    S.tube(skull, [(-0.1, -0.225, -0.09), (-0.055, -0.228, -0.133), (0, -0.228, -0.15), (0.055, -0.228, -0.133), (0.1, -0.225, -0.09)], 0.016,
           S.material("#8c3a34", 0.5), "smile")

    S.ball(skull, 0, 0.055, 0.07, 0.285, 0.245, 0.262, hair, "hair")
    if head == "bun":
        S.ball(skull, 0, 0.12, 0.34, 0.13, 0.13, 0.12, hair, "bun", 16)
        S.tube(skull, [(-0.11, 0.1, 0.27), (0, 0.0, 0.29), (0.11, 0.1, 0.27)], 0.03, trim, "flowers")
    elif head == "long":
        S.lathe(skull, [(0.16, -0.62), (0.25, -0.5), (0.28, -0.1), (0.27, 0.08)], hair, y=0.1, squash=0.6, name="long")
    elif head == "turban":
        hat = S.material(g("hat", "#d8345f"), 0.8, 0.08)
        for i, (r, h) in enumerate(((0.3, 0.1), (0.31, 0.17), (0.28, 0.24), (0.2, 0.3))):
            S.ball(skull, (-1) ** i * 0.015, 0.02, h, r, r * 0.95, 0.075, hat, f"wrap{i}")
        S.sheet(skull, [(0.1, 0.3), (0.3, 0.52), (0.16, 0.56), (0.04, 0.36)], -0.05, hat, "turra", 0.03)
    elif head == "cap":
        hat = S.material(g("hat", "#d8345f"), 0.7)
        S.ball(skull, 0, 0.03, 0.12, 0.285, 0.27, 0.2, hat, "cap")
        S.ball(skull, 0, -0.25, 0.12, 0.2, 0.16, 0.03, hat, "peak", 16)

    sleeve = trim if wear == "sari" else cloth
    for side in ("l", "r"):
        S.tube(body, [(0, 0, 0)] * 3, 0.088, sleeve, f"arm_{side}")
        S.tube(body, [(0, 0, 0)] * 2, 0.066, skin, f"fore_{side}")
        S.ball(body, 0, 0, 0, 0.085, 0.085, 0.085, skin, f"hand_{side}", 14)
    if body["pose"] == "fly":
        spool(body, g("spool", "#3a2a86"))
    animate(root, 0.0)
    return root


def spool(body, color):
    s = S.empty("spool", body)
    wood, dark = S.material("#b9722f", 0.5), S.material("#6e3f1c", 0.5)
    S.tube(s, [(-0.46, 0, 0), (0.46, 0, 0)], 0.035, dark, "axle")
    S.tube(s, [(-0.2, 0, 0), (0.2, 0, 0)], 0.15, S.material(color, 0.5, 0.1), "thread")
    for d in (-1, 1):
        S.tube(s, [(d * 0.2, 0, 0), (d * 0.25, 0, 0)], 0.2, wood, f"rim{d}")


def limb(parts, side, elbow, hand):
    d = -1 if side == "l" else 1
    shoulder = (d * 0.25, 0.0, 1.2)
    S.set_tube(parts[f"arm_{side}"], [shoulder, tuple((a + b) / 2 for a, b in zip(shoulder, elbow)), elbow], [1.0, 0.95, 0.9])
    S.set_tube(parts[f"fore_{side}"], [elbow, hand])
    parts[f"hand_{side}"].location = hand


def animate(root, t):
    body = next(c for c in root.children if c.name.startswith("body"))
    parts = {c.name.split(".")[0]: c for c in body.children}
    w, pose = 2 * math.pi * t, body["pose"]
    s, c = math.sin(w), math.cos(w)
    skull = parts["skull"]
    if pose == "cheer":
        hop = abs(math.sin(w)) * 0.14
        body.location = (0, 0, hop)
        limb(parts, "l", (-0.5, -0.05, 1.52), (-0.46 - 0.12 * s, -0.08, 1.98 + 0.05 * c))
        limb(parts, "r", (0.5, -0.05, 1.52), (0.46 - 0.12 * s, -0.08, 1.98 - 0.05 * c))
        skull.rotation_euler = (math.radians(-10), 0, math.radians(7) * s)
    elif pose == "fly":  # one hand draws the string, the other steadies the charkhi
        body.rotation_euler = (0, math.radians(2.5) * s, 0)
        limb(parts, "l", (-0.46, -0.16, 1.08), (-0.3, -0.42, 0.93))
        limb(parts, "r", (0.5, -0.16, 1.12 + 0.12 * s), (0.34, -0.4, 1.32 + 0.24 * s))
        parts["spool"].location = (0.0, -0.46, 0.9)
        skull.rotation_euler = (math.radians(-16), 0, math.radians(14))
    elif pose == "reel":  # ready, right hand high, left hand high, letting it run
        keys = (((0.44, -0.42, 1.62), (-0.22, -0.50, 1.18), 0, 0), ((0.42, -0.42, 2.10), (-0.60, -0.12, 0.98), -8, 9),
                ((0.62, -0.10, 0.98), (-0.40, -0.42, 2.08), -8, -9), ((0.44, -0.52, 1.98), (-0.36, -0.52, 1.88), 9, 0))
        i = int(t * 4) % 4
        f, a, b = t * 4 - int(t * 4), keys[i], keys[(i + 1) % 4]
        mix = lambda u, v: tuple(x + (y - x) * f for x, y in zip(u, v))
        right, left, lean, twist = mix(a[0], b[0]), mix(a[1], b[1]), a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f
        body.rotation_euler = (math.radians(lean), 0, math.radians(twist))
        limb(parts, "r", (0.56, -0.12 + 0.3 * (right[1] + 0.4), 0.5 * right[2] + 0.48), right)
        limb(parts, "l", (-0.54, -0.1 + 0.3 * (left[1] + 0.4), 0.5 * left[2] + 0.48), left)
        skull.rotation_euler = (math.radians(-20 - lean), 0, math.radians(-twist))
    elif pose == "firki":  # both fists round the charkhi's handles, rocking as it spins
        body.rotation_euler = (math.radians(-4 + 3 * s), 0, 0)
        for side, d in (("l", -1), ("r", 1)):
            limb(parts, side, (d * 0.5, -0.12, 0.96 + 0.03 * s), (d * 0.52, -0.5, 1.08 + 0.05 * s))
        skull.rotation_euler = (math.radians(-22), 0, math.radians(12))
    elif pose == "point":
        body.rotation_euler = (0, math.radians(2) * s, 0)
        limb(parts, "l", (-0.44, -0.08, 0.96), (-0.28, -0.24, 0.84))
        limb(parts, "r", (0.52, -0.08, 1.42 + 0.03 * s), (0.82, -0.14, 1.76 + 0.06 * s))
        skull.rotation_euler = (math.radians(-12), 0, math.radians(20))
    else:
        body.rotation_euler = (0, math.radians(2) * s, 0)
        limb(parts, "l", (-0.41, 0.0, 0.94), (-0.4 + 0.03 * s, -0.1, 0.68))
        limb(parts, "r", (0.41, 0.0, 0.94), (0.4 + 0.03 * s, -0.1, 0.68))
        skull.rotation_euler = (math.radians(-9), 0, math.radians(10) * s)
