"""Run from repository root with Playwright and Chromium installed."""
import hashlib
import json
import sys
from pathlib import Path


skin = json.loads(Path("app/data/skins/forescapades.json").read_text())
samples = skin["samples"]
# Baseline digests cover all saved rating values, including both meter axes.
for key, digest in {'for-baptist-1689': '70bfb0be38c5a61cf2f5ad24e99c0f95b96037be48e179794a93a9cb3cf12794', 'for-baptist-2000': '4eee87ebac494bc4111dc807f6e6f956a1722867bd4a440ccac55c2c86304d49', 'for-baptist': '262df72b72aacde636e8c245067f306fbac06e3af36978468331dda6b2b69ec3', 'for-baptist-1963': '5e68218f99ebcda4a7b2430fce68ac78ba6c0ee94b247b0ef770c29fff891cf2'}.items():
    raw = json.dumps(samples[key]["payload"]["ratings"], sort_keys=True, separators=(",", ":"))
    assert hashlib.sha256(raw.encode()).hexdigest() == digest, key
assert samples["for-baptist"]["legacyOnly"]
assert samples["for-baptist"]["payload"]["profileName"] == "Baptist creed"
family = {k: e for k, e in samples.items() if e.get("familyKey") == "for-baptist"}
assert len(family) == 11
topics = {t["id"]: t for c in skin["categories"] for sc in c.get("subcategories",[c]) for t in sc["topics"]}
for k, e in family.items():
    assert e["links"] and e["history"] and e["count"] == len(e["payload"]["ratings"])
    if e["date"] == "present":
        assert set(e["ratingEvidence"]) == set(e["payload"]["ratings"])
        assert e["about"] == e["payload"]["aboutMe"]
        links = {link["url"] for link in e["links"]}
        for tid, rating in e["payload"]["ratings"].items():
            assert set(rating["advocacy"]) - {"intensity"} <= {p["key"] for p in topics[tid]["poles"]}
            assert set(rating) == {"advocacy"}
            poles = set(rating["advocacy"]) - {"intensity"}
            evidence = e["ratingEvidence"][tid]
            assert poles and set(evidence) == poles
            assert rating["advocacy"]["intensity"] == max(rating["advocacy"][p] for p in poles)
            for source in evidence.values():
                assert source["source"] in links and source["source"].startswith("https://")
                assert source["passage"] and source["scope"] in {
                    "named-source", "alliance-example", "tradition-example", "historical-model"
                }
src = Path("app/js/skin-loader/03-taxonomy-loader-layout.js").read_text()
menu = src[src.index("  function rebuildSampleMenu("):src.index("  function ensureRosterAddActions(")]
print("Migration and rating schema checks passed")
if "--data-only" in sys.argv:
    sys.exit(0)
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.set_content('<main><div id="profileSampleMenu"></div><div id="profileArchetypeMenu"></div></main>')
    page.evaluate("""() => {
        window.SX={SX_WIRE_SAMPLE_SUBMENU(entry,menu,back){
          entry.onclick=()=>menu.hidden=false;
          back.onclick=()=>menu.hidden=true;
          menu.onclick=e=>window.loaded=e.target.closest('[data-sample-profile]')?.dataset.sampleProfile;
        }};
        window.ensureRosterAddActions=()=>{};
        window.currentSkinId=()=>'forescapades';
    }""")
    page.add_script_tag(content=menu)
    page.evaluate("(s)=>{window.fixture=s;rebuildSampleMenu(s);rebuildSampleMenu(s)}",samples)
    page.get_by_text("Baptist", exact=True).click(timeout=2500)
    panel = page.locator("#profileStackMenu-for-baptist")
    assert panel.locator("summary").count() == 10
    assert panel.locator(".sample-stack-load-all").count() == 0
    assert not page.locator('[data-sample-profile="for-baptist"]').count()
    for summary in panel.locator("summary").all():
        summary.focus()
        summary.press("Enter")
        details = summary.locator("..")
        buttons = details.locator("[data-sample-profile]")
        if summary.inner_text() == "Southern Baptist":
            assert buttons.all_inner_texts()[0].endswith("(1963)")
            assert buttons.all_inner_texts()[1].endswith("(2000)")
        for button in buttons.all():
            button.click(timeout=2000)
            assert page.evaluate("window.loaded") == button.get_attribute("data-sample-profile")
        summary.click()
    panel.locator(".sample-menu-back").click()
    assert panel.is_hidden()
    page.evaluate("rebuildSampleMenu({})")
    assert panel.count() == 0
    page.evaluate("delete SX.SX_WIRE_SAMPLE_SUBMENU; rebuildSampleMenu(fixture)")
    assert page.locator("#profileArchetypeMenu summary").count() == 10
    browser.close()
print("Baptist navigation, dated order, fallback, cleanup and rating preservation passed")
