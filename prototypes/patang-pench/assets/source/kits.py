# PROTOTYPE - NOT FOR PRODUCTION
"""The choosing screen's pictures: each kite in your colours and the rival's, and a charkhi for each manjha.

    python kits.py jobs <render.sh> <models folder> <renders folder>    render them with the blender-sprites skill
    python kits.py pack <renders folder> <assets folder>                 add them to art.js

Names: kite_<id>_0 (yours), kite_<id>_1 (the rival's), spool_<id>. The kites are the KITS of mesh3d.py.
"""
import ast, base64, io, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "mesh3d.py"), encoding="utf-8").read()
KITS = ast.literal_eval(re.search(r"^KITS = (\{.*?^\})", src, re.S | re.M).group(1))
ORIGIN = {"patang": (192, 167, 158), "tukkal": (192, 160, 151), "cheel": (192, 192, 163), "pari": (192, 153, 144)}  # the bridle in a frame, and px per model unit
THREADS = {"bareilly": "#ff6a1f", "surti": "#ff5fa8", "chhe": "#ffd21a", "nau": "#8a3ffc"}  # the colours of KITS.threads in config.js

if sys.argv[1] == "jobs":
    sh, models, out = sys.argv[2:5]; bash = os.environ.get("BASH_EXE", "bash")
    jobs = [(f"kite_{n}_{i}", "fighter_kite", 384, 6, {"shape": s, "pattern": p, "colors": (h, a)[i]}) for n, (s, p, h, a) in KITS.items() for i in (0, 1)]
    jobs += [(f"spool_{n}", "charkhi", 256, 4, {"string": c}) for n, c in THREADS.items()]
    def run(j):
        name, model, size, line, params = j
        r = subprocess.run([bash, sh, "--model", f"{models}/{model}.py", "--params", json.dumps(params), "--mode", "static", "--size", str(size), "--outline", str(line), "--out", out, "--name", name], capture_output=True, text=True)
        return name, r.returncode, (r.stdout + r.stderr)[-300:] if r.returncode else ""
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, jobs): print(*r, flush=True)
else:
    from PIL import Image
    renders, assets = sys.argv[2:4]; path = assets + "/art.js"; text = open(path, encoding="utf-8").read(); at = text.index("{", text.index("window.ART"))
    art = json.loads(text[at:text.rindex("}") + 1])
    def add(name, file, box, scale, **meta):
        im = Image.open(f"{renders}/{file}.png").convert("RGBA").crop(box); im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS); b = io.BytesIO(); im.save(b, "WEBP", quality=84, method=6, alpha_quality=92)
        ox, oy, ppu = meta["o"]; art[name] = dict(w=im.width, h=im.height, cols=1, n=1, ox=round((ox - box[0]) * scale, 2), oy=round((oy - box[1]) * scale, 2), ppu=round(ppu * scale, 2), src="data:image/webp;base64," + base64.b64encode(b.getvalue()).decode())
        open(f"{assets}/sprites/{name}.webp", "wb").write(b.getvalue()); print(name, im.size, len(b.getvalue()), "bytes")
    for n, (s, *_) in KITS.items():
        for i in (0, 1):
            if (n, i) == ("tukkal", 1): continue  # the fluttering sheet "rival" is this one; chand0 is here for the choosing screen, "you" flies
            add(f"{n}{i}", f"kite_{n}_{i}", (16, 8, 368, 376), 1, o=ORIGIN[s])
    for n in THREADS: add("spool_" + n, "spool_" + n, (6, 52, 250, 204), 0.66, o=(128, 128, 112))
    open(path, "w", encoding="utf-8", newline="\n").write(text[:at] + json.dumps(art, separators=(",", ":")) + ";\n"); print("art.js", os.path.getsize(path) // 1024, "KB")
