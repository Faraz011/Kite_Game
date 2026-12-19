# Sprite models

Each file here is a Python module that `scripts/render_sheet.py` loads inside
Blender. It builds a model in code, so a model is reviewable, diffable and
re-rendered with new colours by changing `--params`, with no `.blend` to keep.

## The contract

```python
def build(params: dict) -> bpy.types.Object:
    """Create the model in the current (empty) scene and return its root.

    Every part must be the root or a descendant of it: the renderer frames,
    spins and measures only that tree. The scene already exists; do not add a
    camera or lights (the renderer adds them).
    """

def animate(root: bpy.types.Object, t: float) -> None:   # optional
    """Pose the model at time t in [0, 1). Needed only for --mode anim.

    t = 0 and t = 1 must give the same pose, so the animation loops.
    Change objects and mesh data directly; there is no timeline.
    """
```

Conventions, so sprites from different models match:

- **Facing:** the front view looks along +Y, so build the model's face in the
  X-Z plane facing -Y, with "up" as +Z. In Phaser the sprite then points up
  at rotation 0.
- **Scale:** about 2 units on the longest side. The renderer fits the camera to
  the model, so scale only matters relative to parts of the same model.
- **Colours:** take them from `params` as hex strings, and convert to linear
  for the material (see `to_linear` in `patang.py`), or the PNG comes out too
  light.
- **Docstring:** list every param with its default, as `patang.py` does. The
  skill reads it to know what can be changed.

## Models

| File | What | Animate |
|---|---|---|
| `patang.py` | Indian fighter kite: diamond paper sail, bamboo spine and bow, small tail | flutter: sail ripples, tail swings, kite sways |
| `fighter_kite.py` | Patang or swept-wing tukkal with painted paper, light through the sheet, bamboo ribs | flutter: sail ripples, tail or ribbons wave |
| `rooftop_person.py` | Rounded rooftop character: kurta, sari or shirt; turban, cap, bun; idle, cheer, fly, point, reel (hand over hand) or firki (holds the charkhi) | a loop per pose |
| `charkhi.py` | Turned-wood string reel with wound string | rolls on its axle |
| `pol_house.py` | Old-city house with a flat terrace, plus its front parapet as a separate layer; render with `--padding 0` | none |
| `terrace.py` | The player's own terrace: tiled floor, parapet with marigolds, charkhis, stereo, spare kites, pots; made for the 3D view | none |
| `skyline.py` | Temple, clock tower, dome, palm, or a cloud | none |

`_shared.py` is not a model: it holds the helpers these five use. Render one at a
time: several Blenders running at once crashed on this machine.
