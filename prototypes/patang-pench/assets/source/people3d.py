# PROTOTYPE - NOT FOR PRODUCTION
"""People and hands with natural proportions, for mesh3d.py.

Each is a set of tapered limbs fused into one skin (voxel remesh), coloured by the nearest limb and
bent into its poses by bones. Metres, Z up, facing -Y. A person is 1.7 tall.
"""
import math

import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector


def hexc(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def limb(bm, a, b, ra, rb, flat=1.0, side=(1, 0, 0), seg=14):
    """A tapered capsule from a to b; flat squashes it across `side`'s normal."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length or 1e-6; z = d.normalized() if d.length > 1e-6 else Vector((0, 0, 1))
    x = Vector(side) - z * Vector(side).dot(z); x = x.normalized() if x.length > 1e-4 else z.orthogonal().normalized(); y = z.cross(x); rings = []
    prof = [(-math.cos(i / 5 * math.pi / 2) * ra, math.sin(i / 5 * math.pi / 2) * ra) for i in range(6)] + [(L + math.sin(i / 5 * math.pi / 2) * rb, math.cos(i / 5 * math.pi / 2) * rb) for i in range(6)]
    for h, r in prof:
        r = max(r, 1e-5); rings.append([bm.verts.new(a + z * h + (x * math.cos(t) + y * math.sin(t) * flat) * r) for t in (j / seg * 2 * math.pi for j in range(seg))])
    for p, q in zip(rings, rings[1:]):
        for j in range(seg): bm.faces.new((p[j], p[(j + 1) % seg], q[(j + 1) % seg], q[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])


def fuse(parts, voxel, smooth, tris):
    bm = bmesh.new()
    for p in parts: limb(bm, p["a"], p["b"], p["ra"], p["rb"], p.get("flat", 1), p.get("side", (1, 0, 0)))
    me = bpy.data.meshes.new("skin"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("skin", me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = voxel
    m = ob.modifiers.new("s", "SMOOTH"); m.factor = 0.5; m.iterations = smooth
    m = ob.modifiers.new("t", "TRIANGULATE")
    bpy.context.view_layer.update(); n = len(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)
    m = ob.modifiers.new("d", "DECIMATE"); m.ratio = min(1, tris / max(1, n)); bpy.context.view_layer.update()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); mm = ev.to_mesh(); mm.calc_loop_triangles()
    V = np.array([v.co for v in mm.vertices]); F = np.array([t.vertices for t in mm.loop_triangles]); return V, F


def segdist(V, a, b):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((V - a) @ d) / max(d @ d, 1e-12), 0, 1)
    return np.linalg.norm(V - a - t[:, None] * d, axis=1), t


def bend(V, bones, rest, pose, power, near=0.12):
    """bones: name -> (joint, joint, reach). Every point follows its nearest bones; closer than near (m), all count the same."""
    W, out = [], []
    for n, (i, j, r) in bones.items():
        dist, _ = segdist(V, rest[i], rest[j]); W.append(1 / np.maximum(dist / r, near) ** power)
        a, b, c, d = (Vector(x) for x in (rest[i], rest[j], pose[i], pose[j])); R = (b - a).rotation_difference(d - c).to_matrix() if (b - a).length > 1e-6 else Matrix.Identity(3)
        s = (d - c).length / max((b - a).length, 1e-6); s = 1 if abs(s - 1) < 0.02 else s
        ax = np.array((b - a).normalized()); q = V - np.array(rest[i]); q = q + np.outer(q @ ax, ax) * (s - 1); out.append(q @ np.array(R).T + np.array(pose[i]))
    W = np.array(W); W /= W.sum(0); return np.einsum("bv,bvk->vk", W, np.array(out))


def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def listed(V, F, col):
    N = normals(V, F); v = [Vector(p) for p in V]; n = [Vector(p) for p in N]
    return [tuple(v[i] for i in f) for f in F], [tuple(n[i] for i in f) for f in F], [tuple(c) for c in col], [0] * len(F)


# ---- People ------------------------------------------------------------------------------------------------
def joints(**over):
    J = {"hip": (0, 0.0, 0.95), "waist": (0, 0.0, 1.08), "chest": (0, 0.005, 1.32), "neck": (0, 0.01, 1.45), "head": (0, -0.01, 1.60), "crown": (0, 0.0, 1.66)}
    for s, d in (("l", -1), ("r", 1)):
        J.update({f"sh_{s}": (d * 0.175, 0.01, 1.405), f"el_{s}": (d * 0.235, 0.03, 1.13), f"wr_{s}": (d * 0.25, -0.05, 0.885), f"fi_{s}": (d * 0.25, -0.08, 0.79),
                  f"hj_{s}": (d * 0.085, 0, 0.92), f"kn_{s}": (d * 0.1, -0.015, 0.5), f"an_{s}": (d * 0.11, 0.015, 0.085), f"to_{s}": (d * 0.125, -0.14, 0.035)})
    J.update(over); return J


BONES = {"spine": ("hip", "chest", 1.5), "neck": ("chest", "neck", 1.2), "head": ("neck", "crown", 1.3)}
for _s in "lr":
    BONES.update({f"ua_{_s}": (f"sh_{_s}", f"el_{_s}", 0.62), f"fa_{_s}": (f"el_{_s}", f"wr_{_s}", 0.6), f"ha_{_s}": (f"wr_{_s}", f"fi_{_s}", 0.6), f"th_{_s}": (f"hj_{_s}", f"kn_{_s}", 0.9), f"sn_{_s}": (f"kn_{_s}", f"an_{_s}", 0.8), f"ft_{_s}": (f"an_{_s}", f"to_{_s}", 0.8)})


def arm(side, hand, out=0.06, back=0.1):
    """Elbow and fingers for a wrist at `hand`: the arm keeps its two lengths."""
    d = -1 if side == "l" else 1; S0 = Vector(joints()[f"sh_{side}"]); H = Vector(hand); u, f = 0.283, 0.260; v = H - S0; L = min(v.length, (u + f) * 0.985); v = v.normalized(); H = S0 + v * L
    k = (u * u - f * f + L * L) / (2 * L); h = math.sqrt(max(u * u - k * k, 0)); p = Vector((d * 0.5, 0.45, -0.75)); p = (p - v * p.dot(v)).normalized(); E = S0 + v * k + p * h
    tip = H + ((H - E).normalized() * 0.75 + Vector((0, -0.4, 0.15))).normalized() * 0.1
    return {f"el_{side}": tuple(E), f"wr_{side}": tuple(H), f"fi_{side}": tuple(tip)}


def person(wear="shirt", cloth="#7d8fa8", trim="#e8e0d0", legs="#3a4250", skin="#8a5a3a", hair="#15100e", head="short", poses=(), tris=1700, voxel=0.013, size=1.0):
    J = joints(); P = []
    def add(a, b, ra, rb, c, **k): P.append({"a": J[a] if isinstance(a, str) else a, "b": J[b] if isinstance(b, str) else b, "ra": ra, "rb": rb, "c": c, **k})
    add("hip", "waist", 0.135, 0.125, "top", flat=0.72); add("waist", "chest", 0.128, 0.150, "top", flat=0.68); add((-0.12, 0.01, 1.385), (0.12, 0.01, 1.385), 0.068, 0.068, "top")
    add("chest", "neck", 0.075, 0.052, "top"); add((0, 0.012, 1.43), (0, 0.0, 1.53), 0.05, 0.048, "skin")
    add((0, -0.002, 1.635), (0, -0.028, 1.555), 0.083, 0.058, "skin", flat=1.08); add((0, -0.088, 1.585), (0, -0.098, 1.572), 0.011, 0.014, "skin")
    for d in (-1, 1): add((d * 0.079, 0.008, 1.612), (d * 0.079, 0.012, 1.588), 0.014, 0.011, "skin")
    add((0, 0.026, 1.655), (0, 0.032, 1.60), 0.089, 0.076, "hair")
    if head == "bun": add((0, 0.12, 1.62), (0, 0.125, 1.60), 0.045, 0.045, "hair")
    if head == "long": add((0, 0.075, 1.62), (0, 0.10, 1.25), 0.07, 0.045, "hair", flat=0.5)
    if head == "cap": add((0, 0.01, 1.675), (0, 0.012, 1.655), 0.094, 0.096, "trim"); add((-0.04, -0.12, 1.652), (0.04, -0.12, 1.652), 0.03, 0.03, "trim", flat=0.3, side=(0, 1, 0))
    for s, d in (("l", -1), ("r", 1)):
        add(f"sh_{s}", f"el_{s}", 0.056, 0.043, "top"); m = tuple((np.array(J[f"el_{s}"]) * 0.75 + np.array(J[f"wr_{s}"]) * 0.25))
        if wear == "kurta": add(f"el_{s}", f"wr_{s}", 0.044, 0.036, "top")
        else: add(m, f"wr_{s}", 0.036, 0.026, "skin")
        add(f"wr_{s}", f"fi_{s}", 0.028, 0.026, "skin", flat=0.62); add(tuple(np.array(J[f"wr_{s}"]) + (0, -0.025, -0.02)), tuple(np.array(J[f"wr_{s}"]) + (0, -0.06, -0.045)), 0.012, 0.011, "skin")
        if wear != "sari":
            add(f"hj_{s}", f"kn_{s}", 0.088, 0.062, "legs"); add(f"kn_{s}", f"an_{s}", 0.060, 0.048, "legs"); add(tuple(np.array(J[f"an_{s}"]) + (0, 0.02, -0.035)), f"to_{s}", 0.042, 0.034, "dark", flat=0.8)
    if wear == "kurta":
        for x in (-0.085, -0.03, 0.03, 0.085): add((x * 0.8, 0, 1.0), (x * 1.5, 0.0, 0.60), 0.105, 0.075, "top", flat=1.0)
    if wear == "sari":
        for x in (-0.08, 0.0, 0.08): add((x * 0.8, 0, 0.98), (x * 1.5, 0, 0.09), 0.115, 0.095, "top")
        add((-0.13, -0.06, 1.02), (0.12, -0.075, 1.37), 0.055, 0.05, "top", flat=0.6); add((0.13, 0.06, 1.39), (0.12, 0.14, 0.72), 0.055, 0.06, "top", flat=0.5)
    V, F = fuse(P, voxel, 2, tris); mid = V[F].mean(1); cols = {"top": cloth, "skin": skin, "hair": hair, "trim": trim, "legs": legs, "dark": "#1e1a1a"}
    best, who = np.full(len(mid), 1e9), np.zeros(len(mid), int)
    for i, p in enumerate(P):
        d, t = segdist(mid, p["a"], p["b"]); d = d - (p["ra"] + (p["rb"] - p["ra"]) * t) * (1 if p.get("flat", 1) > 0.9 else 0.85); d = d - (0.004 if p["c"] == "hair" else 0); m = d < best; best[m] = d[m]; who[m] = i
    if wear == "sari": pass
    rng = np.random.default_rng(3); C = np.array([hexc(cols[P[i]["c"]]) for i in who])
    fold = 1 + 0.10 * np.sin(mid[:, 0] * 46 + np.sin(mid[:, 2] * 9) * 2) * np.isin([P[i]["c"] for i in who], ("top", "legs")); C = C * fold[:, None]
    face = (mid[:, 1] < -0.055) & (np.abs(mid[:, 2] - 1.607) < 0.009) & (np.abs(np.abs(mid[:, 0]) - 0.030) < 0.017); C[face] = hexc("#1a1210")
    out = []
    for over in poses or ({},):
        Q = bend(V, BONES, J, {**J, **over}, 5.0) if over else V
        out.append(listed(Q * size, F, C))
    return out


REST = {**arm("l", (-0.24, -0.06, 0.88)), **arm("r", (0.24, -0.06, 0.88))}
CHEER = [{**arm("l", (-0.30, -0.06, 1.88)), **arm("r", (0.34, -0.10, 1.78))}, {**arm("l", (-0.20, -0.08, 1.90)), **arm("r", (0.22, -0.04, 1.91))}]
REEL = [{**arm("r", (0.12, -0.36, 1.42)), **arm("l", (-0.08, -0.30, 1.12))}, {**arm("r", (0.10, -0.36, 1.66)), **arm("l", (-0.20, -0.12, 0.95))}, {**arm("r", (0.22, -0.10, 0.95)), **arm("l", (-0.08, -0.36, 1.64))}, {**arm("r", (0.14, -0.42, 1.55)), **arm("l", (-0.14, -0.42, 1.48))}]
HOLD = [{**arm("r", (0.17, -0.36, 1.10)), **arm("l", (-0.17, -0.36, 1.10))}, {**arm("r", (0.17, -0.38, 1.13)), **arm("l", (-0.17, -0.38, 1.13))}]


# ---- Your own hand ------------------------------------------------------------------------------------------
# The right hand, palm down, fingers forward (-Y): wrist at the origin, the arm behind it. The left hand is its mirror image.
KN = {"i": (-0.031, 0.090, 0.004), "m": (-0.0095, 0.096, 0.008), "r": (0.012, 0.091, 0.005), "p": (0.031, 0.081, -0.003)}
LEN = {"i": (0.045, 0.027, 0.021), "m": (0.049, 0.031, 0.022), "r": (0.045, 0.029, 0.021), "p": (0.035, 0.021, 0.019)}
RAD = {"i": (0.0098, 0.0088, 0.0078), "m": (0.0100, 0.0090, 0.0080), "r": (0.0096, 0.0086, 0.0076), "p": (0.0086, 0.0077, 0.0068)}


def hand_joints(curl, spread, thumb):
    J = {"el": (0.015, -0.30, -0.035), "wr": (0, 0, 0), "pc": (0, 0.05, 0)}
    for k, n in enumerate("imrp"):
        x, y, z = KN[n]; J[n + "0"] = (x, y, z); a = 0.0; yaw = (k - 1.4) * spread
        for j in range(3):
            a += curl[j] * (1 + 0.06 * (k - 1)); L = LEN[n][j]; x += math.sin(yaw) * math.cos(a) * L; y += math.cos(yaw) * math.cos(a) * L; z -= math.sin(a) * L; J[n + str(j + 1)] = (x, y, z)
    for j, p in enumerate(thumb): J["t" + str(j)] = p
    return {k: (v[0], -v[1], v[2]) for k, v in J.items()}


LOOSE = hand_joints((0.28, 0.42, 0.25), 0.10, ((-0.020, 0.018, -0.008), (-0.045, 0.048, -0.020), (-0.062, 0.078, -0.028), (-0.067, 0.104, -0.034)))
GRIP = hand_joints((1.42, 1.72, 1.05), 0.0, ((-0.020, 0.018, -0.008), (-0.043, 0.050, -0.030), (-0.036, 0.083, -0.050), (-0.010, 0.094, -0.066)))


def hand(sleeve="#c9772b", skin="#9a6440"):
    J = LOOSE; P = []
    def add(a, b, ra, rb, c="skin", **k): P.append({"a": J[a] if isinstance(a, str) else a, "b": J[b] if isinstance(b, str) else b, "ra": ra, "rb": rb, "c": c, **k})
    for n in "imrp":
        add((KN[n][0] * 0.42, 0.004, -0.004), n + "0", 0.0150, 0.0125); add(n + "0", n + "1", *RAD[n][:2]); add(n + "1", n + "2", RAD[n][1], RAD[n][2]); add(n + "2", n + "3", RAD[n][2], RAD[n][2] * 0.86)
    add("t0", "t1", 0.0175, 0.0135); add("t1", "t2", 0.0128, 0.0112); add("t2", "t3", 0.0110, 0.0088); add((0.022, -0.02, -0.008), (0.028, -0.062, -0.010), 0.0150, 0.0130)
    add((-0.010, 0.02, 0), (-0.008, -0.02, -0.002), 0.0195, 0.0170); add((0.010, 0.02, 0), (0.008, -0.02, -0.002), 0.0195, 0.0170)
    add((0, 0.012, 0), (0.002, 0.10, -0.008), 0.0275, 0.0330, flat=0.68); add((0.002, 0.10, -0.008), (0.004, 0.185, -0.014), 0.0330, 0.0360, flat=0.78)
    V, F = fuse(P, 0.0021, 3, 6400); B = {"fa": ("el", "wr", 2.2), "pa": ("wr", "pc", 2.0)}
    for n in "imrp": B.update({n + str(j): (n + str(j), n + str(j + 1), 1.15) for j in range(3)}); B[n + "k"] = ("pc", n + "0", 1.35)
    B.update({"tt" + str(j): ("t" + str(j), "t" + str(j + 1), 1.15) for j in range(3)}); B["pt"] = ("wr", "t0", 1.4)
    Q = bend(V, B, LOOSE, GRIP, 7.0, 0.004); mid = V[F].mean(1); nor = normals(V, F)[F].mean(1); base = hexc(skin); C = np.repeat(base[None], len(F), 0)
    for n in "imrp":  # creases at the joints, and the nails
        for j, w, s in ((0, 0.010, 0.12), (1, 0.0055, 0.22), (2, 0.0045, 0.2)):
            d = np.linalg.norm(mid - np.array(LOOSE[n + str(j)]), axis=1); C *= (1 - s * np.exp(-((d - RAD[n][min(j, 2)]) / w) ** 2) * (np.abs((mid - np.array(LOOSE[n + str(j)]))[:, 1]) < w))[:, None]
    for n in ("i", "m", "r", "p", "t"):
        a, b = np.array(LOOSE[n + "2"]), np.array(LOOSE[n + "3"]); t = ((mid - a) @ (b - a)) / ((b - a) @ (b - a)); up = np.array((0, -0.35, 1.0)) if n != "t" else np.array((-0.5, -0.2, 0.85)); up = up / np.linalg.norm(up)
        near = np.linalg.norm(mid - b, axis=1) < 0.018; C[near & (t > 0.45) & (t < 1.22) & (nor @ up > 0.80)] = hexc("#c99a7c")
    low = nor[:, 2] < -0.25; C[low & (mid[:, 1] < 0.03)] = C[low & (mid[:, 1] < 0.03)] * np.array((1.28, 1.16, 1.08))  # the palm is lighter
    # the cuff of the kurta: its own loose tube, with folds
    n, m = 40, 30; cv, cf = [], []
    for i in range(m + 1):
        f = i / 12; y = 0.125 + f * 0.185; cx, cz = 0.004 + 0.011 * f, -0.010 - 0.026 * f; r = 0.047 + 0.010 * min(f, 1.6) + 0.0028 * math.sin(f * 19) + (0.0025 if i < 2 else 0)
        for j in range(n):
            t = j / n * 2 * math.pi; q = r * (1 + 0.055 * math.sin(3 * t + f * 7) + 0.03 * math.sin(5 * t - f * 16)); cv.append((cx + math.cos(t) * q, y, cz + math.sin(t) * q * 0.9 - 0.004))
    for i in range(m):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; cf += [(a, c, b), (a, d, c)]
    cv, cf = np.array(cv), np.array(cf); k = normals(cv, cf); 
    if (k[:, 2] * (cv[:, 2] + 0.02)).sum() < 0: cf = cf[:, ::-1]
    cc = np.repeat(hexc(sleeve)[None], len(cf), 0); hem = cv[cf].mean(1)[:, 1] < 0.142; cc[hem] = hexc("#f0e2c4"); out = []
    for W in (V, Q):
        a, b = listed(W, F, C), listed(cv, cf, cc); out.append(tuple(x + y for x, y in zip(a, b)))
    return out
