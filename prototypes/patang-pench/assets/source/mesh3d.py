# PROTOTYPE - NOT FOR PRODUCTION
"""Turns the Blender models into small 3D meshes for the game's 3D view (assets/meshes.js).

    blender --background --factory-startup --python mesh3d.py -- <models folder> <out.js> [name ...]

Each mesh is one list of triangles: positions (int16), normals (int8) and colours (uint8) with soft
shadow from nearby shapes baked in. A 4th colour byte marks windows, which light up at night.
People carry three poses in one mesh, so the game can blend them. No network, no Blender file.
"""
import base64, importlib, json, math, os, random, sys, time

import bmesh, bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

A = sys.argv[sys.argv.index("--") + 1:]
MODELS, OUT, ONLY = A[0], A[1], set(A[2:])
sys.path.insert(0, MODELS)
import _shared as S
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people3d as H

BALL, LATHE, TUBE, BOX = S.ball, S.lathe, S.tube, S.box


def detail(q):
    """q < 1 builds rounder things with fewer sides; q < 0.5 also drops bevels."""
    S.ball = lambda p, x, y, z, a, b, c, m, name="ball", seg=24: BALL(p, x, y, z, a, b, c, m, name, max(6, int(seg * q) // 2 * 2))
    S.lathe = lambda p, prof, m, x=0.0, y=0.0, z=0.0, seg=32, squash=1.0, name="lathe", smooth=True, ribs=0: LATHE(p, prof, m, x, y, z, max(8, int(seg * q)), squash, name, smooth, ribs)
    def tube(*a, **k):
        ob = TUBE(*a, **k)
        ob.data.bevel_resolution = max(0, round(3 * q) - (q < 0.5))
        return ob
    S.tube = tube
    S.box = lambda p, x, y, z, w, d, h, m, bevel=0.0, name="box": BOX(p, x, y, z, w, d, h, m, bevel if q >= 0.5 else 0.0, name)


def wipe():
    for d in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for b in list(d):
            d.remove(b)
    S._cache.clear()


def tris(root, skip=()):
    """World-space triangles of everything under root: corner positions, normals, colour, flag."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    P, N, C, F = [], [], [], []
    for ob in sorted(root.children_recursive, key=lambda o: o.name):
        if ob.type not in ("MESH", "CURVE") or ob.name.startswith("frame_") or ob.name.startswith(skip):
            continue
        me = ob.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        mat = ob.data.materials[0] if ob.data.materials else None
        col = tuple(mat.diffuse_color)[:3] if mat else (1, 1, 1)
        lamp = 255 if ob.name.startswith(("hole", "door")) else 0
        mw, mn = ob.matrix_world, ob.matrix_world.to_3x3().inverted_safe().transposed()
        nor = me.corner_normals
        for t in me.loop_triangles:
            a, b, c = (mw @ me.vertices[i].co for i in t.vertices)
            if (b - a).cross(c - a).length < 1e-9:
                continue
            P.append((a, b, c))
            N.append(tuple((mn @ Vector(nor[l].vector)).normalized() for l in t.loops))
            C.append(col); F.append(lamp)
    return P, N, C, F


def split(P, N, C, F, size):
    """Cut long edges, so a big wall can be dark in its corners and light in its middle."""
    p, n, c, f = [], [], [], []
    stack = list(zip(P, N, C, F))
    while stack:
        t, m, col, fl = stack.pop()
        e = [(t[(i + 1) % 3] - t[i]).length for i in range(3)]
        i = e.index(max(e))
        if e[i] <= size:
            p.append(t); n.append(m); c.append(col); f.append(fl)
            continue
        a, b, d = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
        na, nb, nd = m[i], m[(i + 1) % 3], m[(i + 2) % 3]
        h, nh = (a + b) / 2, (na + nb).normalized() if (na + nb).length > 1e-6 else na
        stack += [((a, h, d), (na, nh, nd), col, fl), ((h, b, d), (nh, nb, nd), col, fl)]
    return p, n, c, f


def hemisphere(n):
    out = []
    for i in range(n):
        z = math.sqrt((i + 0.5) / n); r = math.sqrt(1 - z * z); a = i * 2.399963
        out.append((r * math.cos(a), r * math.sin(a), z))
    return out


RAYS = hemisphere(26)


def bake(P, N, reach, ground):
    """How open to the sky each corner is, 0 to 1."""
    tree = BVHTree.FromPolygons([v for t in P for v in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(P))])
    seen, out = {}, []
    for t, m in zip(P, N):
        row = []
        mid = (t[0] + t[1] + t[2]) / 3
        for v, n in zip(t, m):
            key = (round(v.x, 2), round(v.y, 2), round(v.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in seen:
                up = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
                u = n.cross(up).normalized(); w = n.cross(u)
                o = v.lerp(mid, 0.04) + n * 0.02
                hit = 0.0
                for x, y, z in RAYS:
                    d = u * x + w * y + n * z
                    q = tree.ray_cast(o, d, reach)[3]
                    if q is not None:
                        hit += 1 - 0.6 * q / reach
                    elif ground is not None and d.z < -0.05 and (o.z - ground) / -d.z < reach:
                        hit += 0.6
                seen[key] = 1 - hit / len(RAYS)
            row.append(seen[key])
        out.append(row)
    return out


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def b64(a):
    return base64.b64encode(a.tobytes()).decode()


def flip(v):  # Blender's Z up to the game's Y up
    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)


def pack(name, poses, cut=None, reach=1.2, ground=0.0, dark=0.72, front=False):
    P, N, C, F = poses[0]
    if cut:
        P, N, C, F = split(P, N, C, F, cut)
    ao = np.array(bake(P, N, reach, ground))
    if front:  # far off, only what faces the player's terrace is ever seen: no backs, no undersides
        face = [((t[1] - t[0]).cross(t[2] - t[0])).normalized() for t in P]
        keep = [i for i, f in enumerate(face) if f.y < 0.35 and f.z > -0.5]
        P, N, C, F = ([a[i] for i in keep] for a in (P, N, C, F)); ao = ao[keep]
    pos = [flip(np.array([[tuple(v) for v in t] for t in q[0]], np.float64).reshape(-1, 3)) for q in ([(P, N, C, F)] + list(poses[1:]))]
    nor = flip(np.array([[tuple(v) for v in t] for t in N], np.float64).reshape(-1, 3))
    shade = (1 - dark * (1 - ao)).reshape(-1, 1)
    col = np.repeat(np.array(C), 3, 0) * np.clip(shade, 0, 1) ** 1.25
    rgb = (srgb(col) * 255).round().astype(np.uint8)
    flag = np.repeat(np.array(F, np.uint8), 3).reshape(-1, 1)
    assert all(len(p) == len(pos[0]) for p in pos), name
    big = max(np.abs(p).max() for p in pos)
    q = [np.clip(p / big * 32767, -32767, 32767).round().astype(np.int16) for p in pos]
    n8 = (nor * 127).round().astype(np.int8)
    row = np.concatenate([np.concatenate([a.view(np.uint8).reshape(len(a), -1) for a in q], 1), n8.view(np.uint8), rgb, flag], 1)
    uniq, index = np.unique(row, axis=0, return_inverse=True)
    k = len(q) * 6
    out = {"n": int(len(uniq)), "t": int(len(index) // 3), "s": round(float(big), 5),
           "p": [b64(np.ascontiguousarray(uniq[:, i * 6:i * 6 + 6])) for i in range(len(q))],
           "nor": b64(np.ascontiguousarray(uniq[:, k:k + 3])), "col": b64(np.ascontiguousarray(uniq[:, k + 3:k + 7])),
           "i": b64(index.reshape(-1).astype(np.uint32 if len(uniq) > 65535 else np.uint16)), "wide": bool(len(uniq) > 65535)}
    print(f"MESH {name} verts {out['n']} tris {out['t']}", flush=True)
    return out


def model(name, params):
    wipe()
    m = importlib.import_module(name)
    return m, m.build(params)


def paper(name, params, size):
    """The painted sheet as a JPEG, and the kite's frame and tail as a mesh."""
    for old in list(bpy.data.images):
        bpy.data.images.remove(old)  # a paper left from the last kite would be picked up again
    m, root = model("fighter_kite", {**params, "tex": size})
    im = bpy.data.images["paper"]
    path = os.path.join(bpy.app.tempdir, "paper.jpg")
    sc = bpy.context.scene
    sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 78
    sc.view_settings.view_transform = "Standard"
    im.save_render(path, scene=sc)
    tex = base64.b64encode(open(path, "rb").read()).decode()
    edge, foot = m.outline(params.get("shape", "patang"))
    sticks = pack(name, [tris(root, ("sail", "ribbon", "tail"))], reach=0.2, ground=None, dark=0.3)
    return {"tex": tex, "edge": [[round(x, 4), round(z, 4)] for x, z in edge], "foot": foot[1], "sticks": sticks}


K = {
    "kite_a": ({"pattern": "band", "colors": ["#e8743b", "#fff6e2", "#2f7f86"]}, 256),
    "kite_b": ({"pattern": "quarters", "colors": ["#6a9a3a", "#ffd166", "#fff6e2"]}, 256),
    "kite_c": ({"pattern": "eye", "colors": ["#ef86a8", "#fff6e2", "#6b4fa0"]}, 256),
}
# The kites a player can choose (KITS in config.js): shape, pattern, your colours, the rival's colours.
KITS = {
    "chand": ("patang", "moon", ["#f7a400", "#3a2a86", "#fff6e2"], ["#0a8f8a", "#d81e78", "#fff6e2"]),
    "addha": ("patang", "quarters", ["#e8435a", "#ffd166", "#fff6e2"], ["#0fa39b", "#d81e78", "#fff6e2"]),
    "cheel": ("cheel", "wings", ["#5a2d82", "#ff9a2e", "#fff6e2"], ["#0b6f78", "#e0387f", "#fff6e2"]),
    "tukkal": ("tukkal", "chevron", ["#f26a1b", "#1f2f7a", "#fff6e2"], ["#0a8f8a", "#d81e78", "#fff6e2"]),
    "aankh": ("patang", "eye", ["#ffd23c", "#d63a2f", "#fff6e2"], ["#19a89c", "#c2186a", "#fff6e2"]),
    "pari": ("pari", "fan", ["#ff9cba", "#7b3fa0", "#ffe9a8"], ["#12a79d", "#b81b6a", "#d8fff8"]),
}
JOBS = {j["name"]: j["params"] for j in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "jobs.json")))}
out, t0 = {}, time.time()
want = lambda n: not ONLY or n in ONLY
for n, (p, size) in K.items():
    if want(n):
        detail(0.7); out[n] = paper(n, p, size)
for n, (shape, pattern, home, away) in KITS.items():
    if want("k_" + n):
        detail(0.7); p = {"shape": shape, "pattern": pattern}; out["k_" + n] = paper("k_" + n, {**p, "colors": home}, 512)
        out["k_" + n]["tex2"] = paper("k_" + n, {**p, "colors": away}, 384)["tex"]
for n, c in (("reel_you", "#3a2a86"), ("reel_rival", "#00625f")):
    if want(n):
        detail(0.8); _, root = model("charkhi", {"string": c}); out[n] = pack(n, [tris(root)], reach=0.4, ground=None, dark=0.45)
for i in range(6):
    p = {k: v for k, v in JOBS[f"house{i}"].items() if k != "part"}
    for n, q, cut in ((f"house{i}", 0.55, 1.7), (f"far{i}", 0.2, 5.5)):
        if want(n):
            detail(q); whole = [[], [], [], []]
            for part in ("house", "front"):
                _, root = model("pol_house", {**p, "part": part, "tilt": 0})
                for a, b in zip(whole, tris(root, ("slat", "jali", "dentil", "bar", "bracket", "leaves", "cut") if q < 0.5 else ())):
                    a += b
            out[n] = pack(n, [tuple(whole)], cut=cut, reach=1.6, ground=-0.1, front=q < 0.5)
for n in ("temple", "clock", "dome", "palm"):
    if want(n):
        detail(0.4); _, root = model("skyline", JOBS[n]); out[n] = pack(n, [tris(root)], cut=3.0, reach=1.6, front=n != "palm")
if want("terrace"):
    detail(0.75); _, root = model("terrace", {}); out["terrace"] = pack("terrace", [tris(root)], cut=2.0, reach=1.0, ground=None)

# ---- Natural people and your own hands (people3d.py) ----
if want("hand"):
    wipe(); out["hand"] = pack("hand", H.hand(), reach=0.05, ground=None, dark=0.75)
for n, q, ps, hi in (("man_fly", {"wear": "kurta", "cloth": "#1f7f78", "legs": "#e6dfd0"}, H.REEL, 2600), ("kid_reel", {"wear": "shirt", "cloth": "#a83a5c", "trim": "#2f5f8f", "legs": "#39465e", "head": "cap", "size": 0.8}, H.HOLD, 5200)):
    if want(n):
        wipe(); out[n] = pack(n, H.person(poses=ps, tris=hi, voxel=0.011, **q), reach=0.35)
for i, q in enumerate(({"wear": "kurta", "cloth": "#e4dccb", "legs": "#e9e4d8"}, {"wear": "sari", "cloth": "#a8323e", "trim": "#d9a441", "head": "bun"}, {"wear": "shirt", "cloth": "#5b7fa6", "legs": "#2f3540"},
                       {"wear": "shirt", "cloth": "#c9a13a", "legs": "#5a5348", "head": "cap", "trim": "#8c2f2f", "size": 0.82}, {"wear": "sari", "cloth": "#2f7a5a", "head": "long"}, {"wear": "shirt", "cloth": "#d8d4cc", "legs": "#4a5a74", "skin": "#74492e"})):
    if want(f"man{i}"):
        wipe(); out[f"man{i}"] = pack(f"man{i}", H.person(poses=[H.REST] + H.CHEER, **q), reach=0.35)
    if want(f"mini{i}"):  # the same person, for roofs far off
        wipe(); out[f"mini{i}"] = pack(f"mini{i}", H.person(poses=[H.REST] + H.CHEER, tris=420, voxel=0.02, **q), reach=0.35)

if ONLY and os.path.exists(OUT):
    old = open(OUT, encoding="utf-8").read(); old = json.loads(old[old.index("{"):old.rindex("}") + 1]); old.update(out); out = old
with open(OUT + ".new", "w", encoding="utf-8", newline="\n") as f:
    f.write("// PROTOTYPE - NOT FOR PRODUCTION. Made by assets/source/mesh3d.py from the Blender models. Do not edit.\nwindow.MESH = " + json.dumps(out, separators=(",", ":")) + ";\n")
os.replace(OUT + ".new", OUT)
print(f"DONE {len(out)} meshes {os.path.getsize(OUT)} bytes {time.time() - t0:.0f} s", flush=True)
