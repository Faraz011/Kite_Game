"""Paper fighter kite with sunlight in the tissue: a wide patang, a swept-wing tukkal, an eagle (cheel) or a fairy (pari).

More finished than patang.py: a smooth curved outline, a painted paper texture (hem, seams,
fibres, light through the sheet), bamboo ribs and a tail that waves. Lies in the X-Z plane
facing -Y, nose up. animate() flutters it over one loop.

params (all optional):
    shape    patang | tukkal | cheel | pari              "patang"
    colors   three hex colours: main, second, accent     ["#f7a400", "#3a2a86", "#fff6e2"]
    pattern  moon | chevron | band | quarters | eye | wings | fan | plain   "moon"
    stick    hex colour of the bamboo                    "#8a5a2c"
    glow     how much light comes through the paper      0.38
    flutter  how strongly animate() moves the sail       1.0
    tex      texture size in px                          512
"""

import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _shared as S  # noqa: E402

CENTRE = (0.0, 0.1)
RINGS, AROUND = 14, 120
X0, Z0, SPAN = -1.1, -1.1, 2.2  # the square the texture covers


def quad(a, b, c, n):
    """Points on a curve from a to c, pulled towards b, without the last one."""
    out = []
    for i in range(n):
        t = i / n
        out.append(tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r for p, q, r in zip(a, b, c)))
    return out


def outline(shape):
    """Right side from the nose to the foot, then mirrored."""
    n = AROUND // 6
    if shape == "tukkal":
        right = (quad((0, 1.0), (0.2, 0.64), (1.0, 0.46), n) + quad((1.0, 0.46), (0.9, 0.2), (0.66, 0.0), n)
                 + quad((0.66, 0.0), (0.34, -0.36), (0, -0.66), n))
        foot = (0, -0.66)
    elif shape == "cheel":  # an eagle from below: long wings, a waist, a spread tail
        right = (quad((0, 0.98), (0.2, 0.62), (1.04, 0.34), n) + quad((1.04, 0.34), (0.72, 0.02), (0.3, -0.14), n)
                 + quad((0.3, -0.14), (0.3, -0.44), (0.44, -0.78), n // 2) + quad((0.44, -0.78), (0.2, -0.6), (0, -0.66), n // 2))
        foot = (0, -0.66)
    elif shape == "pari":  # a fairy: two round wings over two small ones
        right = (quad((0, 0.98), (0.5, 1.04), (0.94, 0.56), n) + quad((0.94, 0.56), (1.0, 0.16), (0.56, 0.0), n)
                 + quad((0.56, 0.0), (0.84, -0.32), (0.5, -0.5), n // 2) + quad((0.5, -0.5), (0.24, -0.56), (0, -0.82), n // 2))
        foot = (0, -0.82)
    else:
        right = (quad((0, 1.0), (0.42, 0.62), (0.96, 0.12), int(n * 1.5))
                 + quad((0.96, 0.12), (0.46, -0.3), (0, -0.82), int(n * 1.5)))
        foot = (0, -0.82)
    left = [(-x, z) for x, z in reversed(right[1:])]
    return right + [foot] + left, foot


def paint(shape, pattern, colors, size, edge):
    """The paper, as an sRGB image: pattern, hem, seams, fibres, and the sun behind it."""
    g = (np.arange(size) + 0.5) / size * SPAN
    x, z = np.meshgrid(X0 + g, Z0 + g)
    rgb = [np.array([int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]) for c in colors]
    main, second, accent = (rgb * 3)[:3]
    img = np.ones((size, size, 3)) * main

    def put(mask, col, soft=1.0):
        m = (mask.astype(float) * soft)[..., None]
        img[:] = img * (1 - m) + col * m

    if pattern == "moon":
        put(x < 0, second)
        moon = (np.hypot(x, z - 0.2) < 0.29) & (np.hypot(x - 0.12, z - 0.27) > 0.25)
        put(moon, accent)
        put((np.abs(x) + np.abs(z + 0.36) < 0.1), accent)
    elif pattern == "chevron":
        v = z - 0.42 * np.abs(x)
        put((v < 0.3) & (v > -0.08), second)
        put((v < 0.36) & (v > 0.3), accent)
        put((v < -0.08) & (v > -0.14), accent)
        put(np.hypot(x, z - 0.62) < 0.08, accent)
    elif pattern == "band":
        put((z < 0.3) & (z > -0.15), second)
        put(((z < 0.34) & (z > 0.3)) | ((z < -0.15) & (z > -0.19)), accent)
    elif pattern == "quarters":
        put((x < 0) == (z > 0.1), second)
    elif pattern == "eye":
        put(np.hypot(x, z - 0.1) < 0.42, second)
        put(np.hypot(x, z - 0.1) < 0.24, accent)
        put(np.hypot(x, z - 0.1) < 0.12, main)

    elif pattern == "wings":
        r = np.hypot(x, z - 0.62)
        put((np.abs(x) > 0.2) & (z > -0.2) & ((r * 5.2 + 0.1) % 1 < 0.5), second)
        put((np.abs(x) > 0.86), accent)
        put((z < -0.36) & ((np.abs(x) * 7 + 0.25) % 1 < 0.5), second)
        put(np.hypot(x * 1.1, z - 0.72) < 0.17, accent)
        put(np.hypot(np.abs(x) - 0.06, z - 0.73) < 0.03, second)
    elif pattern == "fan":
        a = np.arctan2(x, z + 0.1)
        put((a / 0.35 + 0.5) % 2 < 1, second)
        put((np.hypot(x, z - 0.12) < 0.27), accent)
        put((np.hypot(x, z - 0.12) < 0.17), main)
        put((np.hypot(x, z - 0.12) < 0.08), second)

    # Distance to the outline, for the folded hem.
    pts = np.array(edge)
    nxt = np.roll(pts, -1, axis=0)
    dist = np.full(x.shape, 9.0)
    for (ax, az), (bx, bz) in zip(pts, nxt):
        dx, dz = bx - ax, bz - az
        t = np.clip(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-12), 0, 1)
        dist = np.minimum(dist, np.hypot(x - ax - t * dx, z - az - t * dz))
    put(dist < 0.045, img * 0.0 + img * 0.72)

    rnd = np.random.default_rng(4)
    coarse = rnd.random((size // 16, size // 16))
    fibre = np.kron(coarse, np.ones((16, 16)))[:size, :size]
    for _ in range(3):
        fibre = (fibre + np.roll(fibre, 7, 0) + np.roll(fibre, 5, 1) + np.roll(fibre, -6, 0)) / 4
    img *= (0.95 + 0.1 * fibre + 0.015 * rnd.random(x.shape))[..., None]
    for k in (-0.55, 0.0, 0.55):  # creases from folding
        img *= (1 - 0.1 * np.exp(-((x * 0.7 + z - k) / 0.012) ** 2))[..., None]
    light = np.clip(0.9 + 0.2 * (z * 0.6 - x * 0.5) + 0.2 * np.exp(-(np.hypot(x + 0.25, z - 0.45) / 0.42) ** 2), 0.7, 1.22)
    img = np.clip(img * light[..., None], 0, 1)
    return np.dstack([img, np.ones((size, size))]).astype(np.float32)


def paper(img, glow):
    size = img.shape[0]
    im = bpy.data.images.new("paper", size, size)
    im.pixels.foreach_set(img.ravel())
    im.update()
    m = bpy.data.materials.new("paper")
    m.use_nodes = True
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = im
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.7
    b.inputs["Emission Strength"].default_value = glow
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    return m


def depth(x, z, t=0.0, amount=0.0):
    """Sides bend back in the wind; the ripple runs down the sail."""
    e = x * x
    return 0.2 * e + amount * 0.05 * math.sin(2 * math.pi * t + 4 * z + 3 * abs(x)) * (0.25 + e)


def build(params):
    shape = params.get("shape", "patang")
    colors = params.get("colors") or ["#f7a400", "#3a2a86", "#fff6e2"]
    glow = float(params.get("glow", 0.38))
    root = S.empty("kite")
    body = S.empty("body", root)
    body["flutter"] = float(params.get("flutter", 1.0))
    edge, foot = outline(shape)

    verts = [(CENTRE[0], depth(*CENTRE), CENTRE[1])]
    for r in range(1, RINGS + 1):
        f = r / RINGS
        for x, z in edge:
            px, pz = CENTRE[0] + (x - CENTRE[0]) * f, CENTRE[1] + (z - CENTRE[1]) * f
            verts.append((px, depth(px, pz), pz))
    n = len(edge)
    faces = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for r in range(RINGS - 1):
        a, b = 1 + r * n, 1 + (r + 1) * n
        faces += [(a + i, a + (i + 1) % n, b + (i + 1) % n, b + i) for i in range(n)]
    mesh = bpy.data.meshes.new("sail")
    mesh.from_pydata(verts, [], faces)
    uv = mesh.uv_layers.new(name="uv")
    for loop in mesh.loops:
        x, _, z = verts[loop.vertex_index]
        uv.data[loop.index].uv = ((x - X0) / SPAN, (z - Z0) / SPAN)
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.materials.append(paper(paint(shape, params.get("pattern", "moon"), colors, int(params.get("tex", 512)), edge), glow))
    sail = bpy.data.objects.new("sail", mesh)
    bpy.context.scene.collection.objects.link(sail)
    sail.parent = body
    sail["rest"] = [tuple(v) for v in verts]

    stick = S.material(params.get("stick", "#8a5a2c"), 0.5)
    S.tube(body, [(0, -0.03, 0.99), (0, -0.04, 0.3), (0, -0.03, foot[1])], 0.02, stick, "spine")
    tip, reach, lift = {"tukkal": (0.46, 0.98, 0.2), "cheel": (0.33, 0.97, 0.18), "pari": (0.52, 0.9, 0.2)}.get(shape, (0.12, 0.94, 0.34))
    bow = []
    for k in range(25):
        x = -reach + 2 * reach * k / 24
        bow.append((x, depth(x, tip) - 0.03, tip + lift * (1 - (x / reach) ** 2)))
    S.tube(body, bow, 0.016, stick, "bow")
    S.ball(body, 0, -0.05, tip + lift, 0.035, 0.03, 0.035, S.material("#fff6e2"), "knot", 12)

    if shape == "cheel":
        pass  # its tail is part of the sail
    elif shape in ("tukkal", "pari"):
        for d, c in ((-1, colors[1]), (1, colors[0])):
            ribbon(body, f"ribbon_{d}", foot, d, c, glow)
    else:
        m = S.material(colors[1], 0.7, glow)
        m2 = S.material(colors[2] if len(colors) > 2 else colors[0], 0.7, glow)
        tail = S.empty("tail", body)
        tail.location = (0, 0, foot[1])
        S.sheet(tail, [(0, 0.08), (0.27, -0.3), (-0.27, -0.3)], 0.0, m, "fin")
        S.sheet(tail, [(0.205, -0.21), (0.235, -0.25), (-0.235, -0.25), (-0.205, -0.21)], -0.01, m2, "stripe")
    return root


def ribbon(parent, name, foot, d, color, glow):
    n = 14
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(0, 0, 0)] * (2 * (n + 1)), [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)])
    mesh.materials.append(S.material(color, 0.7, glow))
    for p in mesh.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    ob["d"], ob["foot"], ob["n"] = d, foot[1], n
    wave(ob, 0.0, 1.0)


def wave(ob, t, amount):
    d, n, z0 = ob["d"], ob["n"], ob["foot"]
    for i in range(n + 1):
        f = i / n
        cx = d * (0.02 + 0.3 * f) + amount * 0.09 * f * math.sin(2 * math.pi * t - 5 * f + d)
        w = 0.035 + 0.05 * f
        z = z0 + 0.06 - 0.62 * f
        y = 0.06 * math.sin(2 * math.pi * t - 6 * f) * f
        ob.data.vertices[2 * i].co = (cx - w, y, z)
        ob.data.vertices[2 * i + 1].co = (cx + w, y + 0.02, z)
    ob.data.update()


def animate(root, t):
    body = root.children[0]
    amount = body.get("flutter", 1.0)
    s = math.sin(2 * math.pi * t)
    for ob in body.children:
        if ob.name.startswith("sail"):
            for v, (x, _, z) in zip(ob.data.vertices, ob["rest"]):
                v.co.y = depth(x, z, t, amount)
            ob.data.update()
        elif ob.name.startswith("ribbon"):
            wave(ob, t, amount)
        elif ob.name.startswith("tail"):
            ob.rotation_euler = (0, math.radians(16 * amount) * s, 0)
    body.rotation_euler = (0, 0, math.radians(9 * amount) * math.sin(2 * math.pi * t + 1.0))
