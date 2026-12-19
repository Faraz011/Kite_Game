"""Indian fighter kite (patang): diamond paper sail, bamboo spine and bow, small tail.

build(params) makes the kite and returns its root; animate(root, t) makes it
flutter, with t running from 0 to 1 over one loop. The kite lies in the X-Z
plane facing -Y, nose up (+Z), so the default front view shows it as a sprite
pointing up. It is about 2 units tall.

params (all optional):
    colors   list of hex colours, used by the pattern   ["#e63946", "#f1faee"]
    pattern  plain | halves | chand | band | cross       "halves"
    tail     hex colour of the tail (puchhal)            second colour
    stick    hex colour of the spine and bow             "#c49a5a"
    billow   how far the sail curves back at the sides   0.18
    flutter  how strongly animate() moves the sail       1.0
    grid     sail subdivisions per side                  32
"""

import math

import bmesh
import bpy

TOP = (0.0, 0.0, 1.0)
RIGHT = (0.92, 0.0, 0.12)
BOTTOM = (0.0, 0.0, -0.95)
LEFT = (-0.92, 0.0, 0.12)


def hex_rgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)) + (1.0,)


def to_linear(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c[:3]) + (1.0,)


def material(name, hex_color, roughness=0.75):
    m = bpy.data.materials.new(name)
    rgba = to_linear(hex_rgba(hex_color))
    m.diffuse_color = rgba
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
    return m


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def diamond_point(u, v):
    """u runs top->right / left->bottom, v runs top->left / right->bottom."""
    return tuple(
        (1 - u) * (1 - v) * TOP[i] + u * (1 - v) * RIGHT[i] + u * v * BOTTOM[i] + (1 - u) * v * LEFT[i]
        for i in range(3)
    )


def pattern_slot(pattern, x, z, ncolors):
    if ncolors < 2 or pattern == "plain":
        return 0
    if pattern == "halves":
        return 0 if x < 0 else 1
    if pattern == "chand":
        return 1 if (x * x + (z - 0.05) ** 2) < 0.16 else 0
    if pattern == "band":
        return 1 if -0.25 < z < 0.3 else 0
    if pattern == "cross":
        return 1 if (x < 0) == (z > 0.1) else 0
    return 0


def sail_y(x, z, billow, phase=0.0, amount=0.0):
    """Depth of the sail: it curves back towards the sides, and ripples when animated."""
    edge = x * x
    ripple = amount * 0.06 * math.sin(2 * math.pi * phase + 3.0 * z + 2.0 * abs(x)) * (0.3 + edge)
    return billow * edge + ripple


def build(params):
    colors = params.get("colors") or ["#e63946", "#f1faee"]
    pattern = params.get("pattern", "halves")
    tail_color = params.get("tail") or (colors[1] if len(colors) > 1 else colors[0])
    stick_color = params.get("stick", "#c49a5a")
    billow = float(params.get("billow", 0.18))
    n = int(params.get("grid", 32))

    scene = bpy.context.scene
    root = bpy.data.objects.new("patang", None)
    scene.collection.objects.link(root)
    root["billow"] = billow
    root["flutter"] = float(params.get("flutter", 1.0))

    # Sail: a grid over the diamond, each face coloured by the pattern.
    mesh = bpy.data.meshes.new("sail")
    bm = bmesh.new()
    verts = [[None] * (n + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        for j in range(n + 1):
            x, _, z = diamond_point(i / n, j / n)
            verts[i][j] = bm.verts.new((x, sail_y(x, z, billow), z))
    for i in range(n):
        for j in range(n):
            f = bm.faces.new((verts[i][j], verts[i + 1][j], verts[i + 1][j + 1], verts[i][j + 1]))
            c = f.calc_center_median()
            f.material_index = pattern_slot(pattern, c.x, c.z, len(colors))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    for k, col in enumerate(colors[:2] if len(colors) > 1 else colors[:1]):
        mesh.materials.append(material(f"paper_{k}", col))
    sail = bpy.data.objects.new("sail", mesh)
    sail.parent = root
    scene.collection.objects.link(sail)
    sail["rest"] = [tuple(v.co) for v in mesh.vertices]

    stick = material("bamboo", stick_color, 0.6)

    # Spine (dhaddha): straight, top to bottom, just in front of the sail.
    spine = curve_object("spine", [(0, -0.01, TOP[2]), (0, -0.01, BOTTOM[2])], 0.014, stick)
    spine.parent = root
    scene.collection.objects.link(spine)

    # Bow (kamaan): arches up between the side corners and bends back with the sail.
    pts = []
    for k in range(17):
        x = -RIGHT[0] + 2 * RIGHT[0] * k / 16
        z = RIGHT[2] + 0.16 * (1 - (x / RIGHT[0]) ** 2)
        pts.append((x, sail_y(x, z, billow) - 0.012, z))
    bow = curve_object("bow", pts, 0.011, stick)
    bow.parent = root
    scene.collection.objects.link(bow)

    # Tail (puchhal): a small paper triangle under the bottom corner.
    tmesh = bpy.data.meshes.new("tail")
    # Its origin is the bottom corner, so animate() swings it about that point.
    tmesh.from_pydata([(0, 0, 0.04), (-0.2, 0, -0.3), (0.2, 0, -0.3)], [], [(0, 1, 2)])
    tmesh.materials.append(material("tail", tail_color))
    tail = bpy.data.objects.new("tail", tmesh)
    tail.location = (0, 0, BOTTOM[2])
    tail.parent = root
    scene.collection.objects.link(tail)
    return root


def curve_object(name, points, radius, mat):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (*co, 1.0)
    data.materials.append(mat)
    return bpy.data.objects.new(name, data)


def animate(root, t):
    billow = root.get("billow", 0.18)
    amount = root.get("flutter", 1.0)
    for ob in root.children:
        if ob.name.startswith("sail"):
            rest = ob["rest"]
            for v, (x, _, z) in zip(ob.data.vertices, rest):
                v.co.y = sail_y(x, z, billow, t, amount)
            ob.data.update()
        elif ob.name.startswith("tail"):
            # The tail swings side to side about the bottom corner.
            ob.rotation_euler = (0, math.radians(14 * amount) * math.sin(2 * math.pi * t), 0)
    # A slight sway of the whole kite reads as wind.
    root.rotation_euler = (0, math.radians(3 * amount) * math.sin(2 * math.pi * t + 1.0), 0)
