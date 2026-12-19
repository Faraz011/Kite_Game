---
name: blender-sprites
description: "Model game assets in Blender from code and render them to sprite sheets with a Phaser atlas. For kites, props and anything 3D-shaded in a 2D game."
argument-hint: "[model or asset to make, e.g. 'patang red and gold, fluttering' | new model: <what>]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, AskUserQuestion, Bash(bash "*/.claude/skills/blender-sprites/scripts/render.sh" *), Bash(bash .claude/skills/blender-sprites/scripts/render.sh *)
---

# Blender Sprites

Builds assets as Blender models written in Python, renders them headless with a
transparent background, and packs the frames into one PNG plus a JSON atlas
that Phaser loads directly. Models live as code in
`.claude/skills/blender-sprites/models/`, so any sprite can be re-rendered with
new colours or sizes from one command.

Use it when a 3D-shaded or animated sprite is worth more than a flat drawing:
the kite's flutter loop, a cut kite tumbling, a charkhi (spool) spinning,
terrace props. For flat UI and HUD art, draw in code or use a 2D tool instead.

## 1. Check Blender

```bash
bash .claude/skills/blender-sprites/scripts/render.sh --which
```

Exit 3 means Blender is not installed: tell the user, with
`winget install BlenderFoundation.Blender` on Windows, and stop. Do not
install it yourself without their yes.

## 2. Decide what to render

Read `models/README.md` for the models that exist, and the docstring at the
top of a model for its params. Then settle, from the argument or by asking
(one `AskUserQuestion`, only for what the argument leaves open):

| Choice | Options | Default |
|---|---|---|
| Model | an existing one, or a new one (step 3) | — |
| Params | the model's documented params, as JSON | model defaults |
| Mode | `static` one frame; `anim` the model's loop; `turntable` a spin about `--axis` | `static` |
| Frames | 8–16 for a loop; 12–24 for a turntable | 8 |
| Size | frame px; 2× the size it is drawn at in game, for sharp phones | 128 |
| Outline | px of dark outline, which keeps small sprites readable over sky | 0 |
| Output | folder the game loads from: `public/assets/sprites/` for Vite, else `assets/sprites/` | see left |
| Name | lower_snake_case, e.g. `patang_red_flutter` | — |

Before the first write to a folder, ask: "May I write `<name>.png` and
`<name>.json` to `<folder>`?" (CLAUDE.md's collaboration rule). Later renders
to the same folder in this session need no new ask.

## 3. A new model (only when none fits)

Write `models/<name>.py` following the contract in `models/README.md`:
`build(params)` returns the root, optional `animate(root, t)` loops over
t in [0, 1), face in the X-Z plane facing -Y, colours from params as hex,
and a docstring listing every param with its default. Use `patang.py` as the
pattern. Add a row for it to the table in `models/README.md`. Show the user
the model file before rendering with it, as a draft they approve.

## 4. Render

```bash
bash .claude/skills/blender-sprites/scripts/render.sh \
  --model .claude/skills/blender-sprites/models/patang.py \
  --params '{"colors": ["#e63946", "#ffd166"], "pattern": "halves"}' \
  --mode anim --frames 12 --size 128 --outline 2 \
  --out public/assets/sprites --name patang_red_flutter
```

Other options: `--view front|iso|top`, `--axis X|Y|Z` (turntable),
`--engine eevee|workbench|cycles` (eevee default; workbench if eevee fails on
this machine), `--columns N`, `--padding 0.06`, `--fps 12`, `--keep-frames`,
or `--blend file.blend [--object Name]` in place of `--model` to render a model
someone made in Blender by hand. `render.sh --help` lists every option.

A render takes from a few seconds to a minute; the first EEVEE render on a
machine is slowest while shaders compile. Run it in the background if it is
more than 24 frames or above 256 px.

## 5. Check the result yourself

Read the PNG (the Read tool shows images) and say what you see. Check:

- every frame is inside its cell, with nothing cut off at the edges;
- the background is transparent, not grey or black;
- colours match the params (a washed-out look means a colour was not converted
  to linear);
- an `anim` loop's last frame leads smoothly into its first.

If something is wrong, fix the model or the options and render again, before
telling the user it is done.

## 6. Hand it over

Tell the user the two files and the code that loads them:

```ts
// preload()
this.load.atlas('patang_red_flutter', 'assets/sprites/patang_red_flutter.png',
                'assets/sprites/patang_red_flutter.json');
// create()
this.anims.create({
  key: 'patang_red_flutter',
  frames: this.anims.generateFrameNames('patang_red_flutter',
    { prefix: 'patang_red_flutter_', start: 0, end: 11, zeroPad: 3 }),
  frameRate: 12, repeat: -1,
});
this.add.sprite(x, y, 'patang_red_flutter').play('patang_red_flutter');
```

`end` is frames − 1, and `frameRate` is the atlas's `meta.source.fps`. The
atlas's `meta.source` records the exact model, params and options, so anyone
can re-render the sheet. Do not commit unless the user asks.

## Notes for kite games

- The sprite points up at rotation 0. In Phaser, set `sprite.rotation` from the
  kite's heading (+ π/2 if heading is measured from +x), and keep the flutter
  loop playing; do not render rotation frames.
- A cut kite tumbling away: `--mode turntable --axis Z --frames 16`, then
  spin and fall it in code.
- For several kite colours, render one sheet per colour scheme with the same
  frame count, so they share one animation setup.
