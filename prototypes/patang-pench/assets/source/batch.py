# PROTOTYPE - NOT FOR PRODUCTION
"""Render every job in jobs.json in one Blender. Run only one Blender at a time: several crash each other.

    blender -b --factory-startup --python batch.py -- jobs.json <renders folder>
    python pack.py <renders folder> ..      # then packs them into ../sprites and ../art.js
"""
import sys, json, os, time, traceback, importlib.util
jobs_file, out = sys.argv[sys.argv.index("--")+1:][:2]
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../../../.claude/skills/blender-sprites"))+"/"
spec=importlib.util.spec_from_file_location("rs", ROOT+"scripts/render_sheet.py"); rs=importlib.util.module_from_spec(spec); spec.loader.exec_module(rs)
for j in json.load(open(jobs_file)):
    sys.modules.pop("_shared",None); t=time.time()
    a=["--model",ROOT+f"models/{j['model']}.py","--params",json.dumps(j["params"]),"--samples",str(j.get("samples",16)),"--out",out,"--name",j["name"],"--outline-color","#2a1c33"]
    for k in ("size","frames","mode","outline","padding","columns"):
        if k in j: a+=["--"+k,str(j[k])]
    sys.argv=["x","--"]+a
    try: rs.main(); print("JOB ok",j["name"],round(time.time()-t,1),flush=True)
    except BaseException: traceback.print_exc(); print("JOB FAIL",j["name"],flush=True)
