"""Render a 3D model in Blender to a sprite sheet plus a Phaser atlas (JSON Hash).

Run inside Blender, not with system Python:

    blender --background --factory-startup --python render_sheet.py -- [options]

or through render.sh next to this file, which finds Blender for you.

The model is either a Python module with build(params) (see ../models/README.md)
or an object in a .blend file. Frames are rendered with an orthographic camera
and a transparent background, packed into one PNG, and described in a JSON file
that Phaser loads with this.load.atlas(key, png, json).
"""

import argparse
import importlib.util
import json
import math
import os
import shutil
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Euler, Vector


# --- arguments ----------------------------------------------------------------

def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="render_sheet.py", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    src = p.add_mutually_exclusive_group(required=True)
    src.add_argument("--model", help="model module (.py) that defines build(params)")
    src.add_argument("--blend", help=".blend file to render instead of a model module")
    p.add_argument("--object", help="with --blend: the object to render (default: every mesh/curve)")
    p.add_argument("--params", default="{}", help="JSON object passed to build() and animate()")
    p.add_argument("--mode", choices=["static", "anim", "turntable"], default="static",
                   help="static: one frame; anim: the model's animate(root, t); "
                        "turntable: spin the model about --axis")
    p.add_argument("--frames", type=int, default=1, help="frames for anim/turntable (default 1)")
    p.add_argument("--axis", choices=["X", "Y", "Z"], default="Z", help="turntable axis (default Z)")
    p.add_argument("--view", choices=["front", "iso", "top"], default="front",
                   help="camera direction; front looks along +Y at the X-Z plane (default)")
    p.add_argument("--size", type=int, default=128, help="frame width and height in px (default 128)")
    p.add_argument("--columns", type=int, default=0, help="frames per row (default: near-square sheet)")
    p.add_argument("--padding", type=float, default=0.06, help="empty margin per side, fraction (default 0.06)")
    p.add_argument("--outline", type=int, default=0, help="dark outline width in px, 0 for none")
    p.add_argument("--outline-color", default="#2b1a10", help="outline colour (default #2b1a10)")
    p.add_argument("--engine", choices=["eevee", "workbench", "cycles"], default="eevee")
    p.add_argument("--samples", type=int, default=32, help="render samples for eevee/cycles")
    p.add_argument("--fps", type=int, default=12, help="suggested frame rate, written to the atlas meta")
    p.add_argument("--out", required=True, help="output folder")
    p.add_argument("--name", required=True, help="base name: <name>.png, <name>.json, frames <name>_000")
    p.add_argument("--keep-frames", action="store_true", help="also keep the single-frame PNGs")
    a = p.parse_args(argv)
    try:
        a.params = json.loads(a.params)
        assert isinstance(a.params, dict)
    except Exception:
        p.error("--params must be a JSON object, e.g. '{\"colors\": [\"#e63946\"]}'")
    if a.frames < 1:
        p.error("--frames must be at least 1")
    if a.mode == "static":
        a.frames = 1
    return a


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


# --- scene --------------------------------------------------------------------

def load_module(path):
    spec = importlib.util.spec_from_file_location("sprite_model", os.path.abspath(path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    if not hasattr(mod, "build"):
        sys.exit(f"render_sheet: {path} has no build(params) function")
    return mod


def scene_from_model(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mod = load_module(args.model)
    root = mod.build(args.params)
    if root is None:
        sys.exit("render_sheet: build(params) must return the model's root object")
    animate = getattr(mod, "animate", None)
    add_lights()
    return root, animate


def scene_from_blend(args):
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))
    scene = bpy.context.scene
    for ob in [o for o in scene.objects if o.type == "CAMERA"]:
        bpy.data.objects.remove(ob, do_unlink=True)
    if args.object:
        ob = scene.objects.get(args.object)
        if ob is None:
            sys.exit(f"render_sheet: no object named {args.object!r} in {args.blend}")
        targets = [ob]
        for other in scene.objects:
            if other.type in {"MESH", "CURVE"} and other is not ob and other.parent is None:
                other.hide_render = True
    else:
        targets = [o for o in scene.objects if o.type in {"MESH", "CURVE"} and o.parent is None]
    if not targets:
        sys.exit("render_sheet: nothing to render (no mesh or curve objects)")
    root = bpy.data.objects.new("sprite_root", None)
    scene.collection.objects.link(root)
    for ob in targets:
        mw = ob.matrix_world.copy()
        ob.parent = root
        ob.matrix_world = mw
    if not any(o.type == "LIGHT" for o in scene.objects):
        add_lights()
    return root, None


def add_lights():
    scene = bpy.context.scene
    key = bpy.data.lights.new("key", "SUN")
    key.energy = 3.0
    key_ob = bpy.data.objects.new("key", key)
    key_ob.rotation_euler = Euler((math.radians(55), 0, math.radians(-30)))
    scene.collection.objects.link(key_ob)
    fill = bpy.data.lights.new("fill", "SUN")
    fill.energy = 1.0
    fill_ob = bpy.data.objects.new("fill", fill)
    fill_ob.rotation_euler = Euler((math.radians(70), 0, math.radians(150)))
    scene.collection.objects.link(fill_ob)
    world = bpy.data.worlds.new("sprite_world")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.85, 0.88, 0.95, 1.0)
        bg.inputs[1].default_value = 0.6
    scene.world = world


def set_engine(args):
    scene = bpy.context.scene
    r = scene.render
    if args.engine == "eevee":
        for ident in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                r.engine = ident
                break
            except TypeError:
                continue
        try:
            scene.eevee.taa_render_samples = args.samples
        except AttributeError:
            pass
    elif args.engine == "cycles":
        r.engine = "CYCLES"
        scene.cycles.samples = args.samples
        scene.cycles.device = "CPU"
    else:
        r.engine = "BLENDER_WORKBENCH"
        shading = scene.display.shading
        shading.light = "STUDIO"
        shading.color_type = "MATERIAL"
    r.resolution_x = r.resolution_y = args.size
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "8"
    try:
        scene.view_settings.view_transform = "Standard"
        scene.view_settings.look = "None"
    except TypeError:
        pass


# --- camera framing -----------------------------------------------------------

VIEWS = {
    "front": Euler((math.radians(90), 0, 0)),
    "iso": Euler((math.radians(60), 0, math.radians(45))),
    "top": Euler((0, 0, 0)),
}


def pose(root, animate, args, i):
    t = i / args.frames
    if args.mode == "anim":
        animate(root, t)
    elif args.mode == "turntable":
        rot = list(root.rotation_euler)
        rot["XYZ".index(args.axis)] = 2 * math.pi * t
        root.rotation_euler = rot
    bpy.context.view_layer.update()


def world_corners(root):
    # The evaluated geometry's own vertices, not bound_box: in Blender 5.x a
    # curve's bound_box is padded by about a unit on every side, which would
    # frame the model far too small.
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for ob in [root] + list(root.children_recursive):
        if ob.type not in {"MESH", "CURVE", "SURFACE", "META", "FONT"} or ob.hide_render:
            continue
        ev = ob.evaluated_get(dg)
        mesh = ev.to_mesh()
        if mesh is None:
            continue
        mw = ev.matrix_world
        pts += [mw @ v.co for v in mesh.vertices]
        ev.to_mesh_clear()
    return pts


def frame_camera(root, animate, args):
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("sprite_cam")
    cam_data.type = "ORTHO"
    cam = bpy.data.objects.new("sprite_cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.rotation_euler = VIEWS[args.view]
    bpy.context.view_layer.update()

    # Union of the model's bounds over every frame, so it never leaves the frame
    # and stays the same size from frame to frame.
    pts = []
    for i in range(args.frames):
        pose(root, animate, args, i)
        pts += world_corners(root)
    if not pts:
        sys.exit("render_sheet: the model has no visible geometry")
    rot = cam.rotation_euler.to_matrix()
    inv = rot.transposed()
    local = [inv @ p for p in pts]
    xs = [p.x for p in local]
    ys = [p.y for p in local]
    zs = [p.z for p in local]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    span = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    depth = max(zs) - min(zs)
    cam_data.ortho_scale = span / (1 - 2 * args.padding)
    cam_data.clip_start = 0.01
    cam_data.clip_end = depth + 20
    cam.location = rot @ Vector((cx, cy, max(zs) + 10))
    print(f"render_sheet: framing {max(xs) - min(xs):.3f} x {max(ys) - min(ys):.3f} units, "
          f"ortho_scale {cam_data.ortho_scale:.3f}")
    return cam


# --- sheet --------------------------------------------------------------------

def read_png(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return np.flipud(px.reshape(h, w, 4))  # top row first


def add_outline(frame, width, color):
    if width <= 0:
        return frame
    a = frame[..., 3]
    mask = a.copy()
    for _ in range(width):
        grown = mask.copy()
        grown[1:, :] = np.maximum(grown[1:, :], mask[:-1, :])
        grown[:-1, :] = np.maximum(grown[:-1, :], mask[1:, :])
        grown[:, 1:] = np.maximum(grown[:, 1:], mask[:, :-1])
        grown[:, :-1] = np.maximum(grown[:, :-1], mask[:, 1:])
        mask = grown
    out = np.empty_like(frame)
    oa = mask * (1 - a)
    out_a = a + oa
    safe = np.where(out_a > 0, out_a, 1)
    for c in range(3):
        out[..., c] = (frame[..., c] * a + color[c] * oa) / safe
    out[..., 3] = out_a
    return out


def write_png(arr, path):
    h, w, _ = arr.shape
    img = bpy.data.images.new("sheet", w, h, alpha=True)
    img.pixels.foreach_set(np.flipud(arr).astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def main():
    args = parse_args()
    root, animate = scene_from_model(args) if args.model else scene_from_blend(args)
    if args.mode == "anim" and animate is None:
        sys.exit("render_sheet: --mode anim needs the model to define animate(root, t)")
    set_engine(args)
    frame_camera(root, animate, args)

    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="sprites_")
    outline_rgb = hex_rgb(args.outline_color)
    frames = []
    try:
        for i in range(args.frames):
            pose(root, animate, args, i)
            path = os.path.join(tmp, f"{args.name}_{i:03d}.png")
            bpy.context.scene.render.filepath = path
            bpy.ops.render.render(write_still=True)
            frames.append(add_outline(read_png(path), args.outline, outline_rgb))
            if args.keep_frames:
                shutil.copy(path, os.path.join(out_dir, os.path.basename(path)))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    n, s = len(frames), args.size
    cols = args.columns or math.ceil(math.sqrt(n))
    rows = math.ceil(n / cols)
    sheet = np.zeros((rows * s, cols * s, 4), dtype=np.float32)
    atlas = {}
    for i, f in enumerate(frames):
        x, y = (i % cols) * s, (i // cols) * s
        sheet[y:y + s, x:x + s] = f
        atlas[f"{args.name}_{i:03d}"] = {
            "frame": {"x": x, "y": y, "w": s, "h": s},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": s, "h": s},
            "sourceSize": {"w": s, "h": s},
        }
    png = os.path.join(out_dir, f"{args.name}.png")
    write_png(sheet, png)
    meta = {
        "app": "blender-sprites",
        "version": bpy.app.version_string,
        "image": f"{args.name}.png",
        "format": "RGBA8888",
        "size": {"w": cols * s, "h": rows * s},
        "scale": "1",
        "source": {
            "model": args.model, "blend": args.blend, "object": args.object,
            "params": args.params, "mode": args.mode, "frames": args.frames,
            "axis": args.axis, "view": args.view, "engine": args.engine,
            "outline": args.outline, "fps": args.fps,
        },
    }
    with open(os.path.join(out_dir, f"{args.name}.json"), "w", encoding="utf-8") as fh:
        json.dump({"frames": atlas, "meta": meta}, fh, indent=2)
    print(f"render_sheet: wrote {png} ({cols * s}x{rows * s}, {n} frames of {s}px) "
          f"and {args.name}.json")


if __name__ == "__main__":
    main()
