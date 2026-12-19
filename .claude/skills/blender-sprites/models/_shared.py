"""Helpers the sprite models share: colours, materials, simple solids, tubes, a fixed frame.

Not a model itself (no build()). A model uses it with:

    import os, sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import _shared as S
"""

import math

import bmesh
import bpy


def linear(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in srgb) + (1.0,)


def mix(a, b, t):
    """A hex colour between two hex colours."""
    a, b = a.lstrip("#"), b.lstrip("#")
    return "#" + "".join(
        f"{round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t):02x}" for i in (0, 2, 4))


_cache = {}


def material(hex_color, roughness=0.8, glow=0.0):
    """One material per colour; glow adds a little of its own light, for paper and cloth."""
    key = (hex_color, roughness, glow)
    if key in _cache:
        return _cache[key]
    m = bpy.data.materials.new(f"m_{hex_color}_{roughness}_{glow}")
    c = linear(hex_color)
    m.diffuse_color = c
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = roughness
    if glow:
        b.inputs["Emission Color"].default_value = c
        b.inputs["Emission Strength"].default_value = glow
    _cache[key] = m
    return m


def empty(name, parent=None):
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    return ob


def _add(name, bm, mat, parent, smooth):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    return ob


def box(parent, x, y, z, w, d, h, mat, bevel=0.0, name="box"):
    """A box centred on x and y, standing on z."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x, v.co.y, v.co.z = x + v.co.x * w, y + v.co.y * d, z + (v.co.z + 0.5) * h
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES")
    return _add(name, bm, mat, parent, False)


def ball(parent, x, y, z, rx, ry, rz, mat, name="ball", seg=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    for v in bm.verts:
        v.co.x, v.co.y, v.co.z = v.co.x * rx, v.co.y * ry, v.co.z * rz
    ob = _add(name, bm, mat, parent, True)
    ob.location = (x, y, z)
    return ob


def lathe(parent, profile, mat, x=0.0, y=0.0, z=0.0, seg=32, squash=1.0, name="lathe", smooth=True, ribs=0):
    """Spin a list of (radius, height) about a vertical line. ribs: grooves round it."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            rr = r * (1 + 0.07 * math.cos(ribs * a)) if ribs else r
            ring.append(bm.verts.new((x + rr * math.cos(a), y + rr * math.sin(a) * squash, z + h)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return _add(name, bm, mat, parent, smooth)


def tube(parent, points, radius, mat, name="tube", taper=None):
    """A round stick or limb through points. set_tube() moves it later."""
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 4
    data.use_fill_caps = True
    sp = data.splines.new("POLY")
    sp.points.add(len(points) - 1)
    data.materials.append(mat)
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    set_tube(ob, points, taper)
    return ob


def set_tube(ob, points, taper=None):
    sp = ob.data.splines[0]
    for i, (p, co) in enumerate(zip(sp.points, points)):
        p.co = (*co, 1.0)
        p.radius = taper[i] if taper else 1.0


def sheet(parent, outline, y, mat, name="sheet", thick=0.0):
    """A flat shape in the X-Z plane from a list of (x, z)."""
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y, z)) for x, z in outline])
    if face.calc_area() and thick:
        ext = bmesh.ops.extrude_face_region(bm, geom=[face])
        for v in [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]:
            v.co.y += thick
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _add(name, bm, mat, parent, False)


def arch(x, z, w, h, n=10, point=0.0):
    """Outline of an arched opening: w wide, h tall, standing on z. point: a cusped tip."""
    r = w / 2
    pts = [(x - r, z), (x + r, z)]
    for i in range(n + 1):
        a = math.pi * i / n
        lift = point * (1 - abs(math.cos(a))) ** 3
        pts.append((x + r * math.cos(a), z + h - r + r * math.sin(a) + lift))
    return pts


def frame(root, x0, x1, z0, z1):
    """Fix what the camera frames, so every variant of a model comes out at one scale.

    Two zero-area triangles at opposite corners: measured by the renderer, never drawn.
    """
    for n, (x, z) in enumerate(((x0, z0), (x1, z1))):
        mesh = bpy.data.meshes.new(f"frame_{n}")
        mesh.from_pydata([(x, 0, z)] * 3, [], [(0, 1, 2)])
        ob = bpy.data.objects.new(f"frame_{n}", mesh)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = root
