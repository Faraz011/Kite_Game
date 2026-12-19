#!/usr/bin/env bash
# render.sh — find Blender and run render_sheet.py in it, headless.
#
# Usage: bash .claude/skills/blender-sprites/scripts/render.sh [render_sheet.py options]
#        bash .claude/skills/blender-sprites/scripts/render.sh --which   (print the Blender used)
#
# Blender is looked for in this order: $BLENDER, `blender` on PATH, then the
# standard install folders on Windows, macOS and Linux (newest version first).
# Exit codes: 0 done; 3 Blender not found; anything else is Blender's own.

set -u
HERE="$(cd "$(dirname "$0")" && pwd)"

# Paths in "Program Files" contain a space, so candidates go line by line.
BL=""
while IFS= read -r line; do BL="$line"; break; done < <(
  if [ -n "${BLENDER:-}" ] && [ -x "$BLENDER" ]; then printf '%s\n' "$BLENDER"
  elif command -v blender >/dev/null 2>&1; then command -v blender
  else
    for d in "/c/Program Files/Blender Foundation" "${LOCALAPPDATA:-/nonexistent}/Programs/Blender Foundation"; do
      [ -d "$d" ] && ls -d "$d"/Blender\ */ 2>/dev/null | sort -rV | while IFS= read -r v; do
        [ -x "${v}blender.exe" ] && printf '%s\n' "${v}blender.exe"
      done
    done
    for c in "/Applications/Blender.app/Contents/MacOS/Blender" /snap/bin/blender /usr/bin/blender; do
      [ -x "$c" ] && printf '%s\n' "$c"
    done
  fi
)

if [ -z "$BL" ]; then
  echo "render.sh: Blender not found. Install it (Windows: winget install BlenderFoundation.Blender)," >&2
  echo "or set BLENDER to the path of the blender executable." >&2
  exit 3
fi

if [ "${1:-}" = "--which" ]; then
  printf '%s\n' "$BL"
  "$BL" --version 2>/dev/null | head -1
  exit 0
fi

exec "$BL" --background --factory-startup --python-exit-code 1 \
  --python "$HERE/render_sheet.py" -- "$@"
