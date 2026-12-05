"""Regenerate normalized component fixtures from the corrected Rev 4.2 reference."""
import importlib.util, pathlib, json
root=pathlib.Path(__file__).resolve().parents[1]
path=root/'docs/collaboration/RESEARCH/2026-12-03-gemineigh-archetype-projection-tests.py'
spec=importlib.util.spec_from_file_location('projection_ref',path)
ref=importlib.util.module_from_spec(spec);spec.loader.exec_module(ref)
out=[]
for skin in ref.rev42.SKINS:
    c=ref.precompute_skin(skin)
    ids=c['cat'].order
    keys=c['headline_keys']
    # Reference does not exclude fantasy-only; compare precisely where that
    # flag is absent. Production UI separately preserves fantasy exclusions.
    profiles={k:{i:{'components':c['comp'][k][i],'blocked':c['marks'][k][i][0],'favorite':c['marks'][k][i][1]} for i in ids} for k in keys}
    expected={u:{a:(None if (r:=ref.score_rev42_kernel(c,u,a)) is None else [r['score'],r['shared']]) for a in keys} for u in keys}
    out.append({'receipts':{u:ref.distinctive_drivers_and_divergences(c,u) for u in keys},'labels':{i:c['cat'].topics[i].get('name',i) for i in ids},'skin':skin,'ids':ids,'shares':c['cat'].share,'keys':keys,'profiles':profiles,'expected':expected})
print(json.dumps(out,separators=(',',':')))
