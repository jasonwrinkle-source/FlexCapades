const { test, expect } = require("./fixtures");
const { openApp } = require("./helpers");

// Squad 11 — Scribe multi-character narration (Phase 1, 2026-11-30).
//
// 10d parses Scribe output into speaker turns (labels, attributed quotes,
// indaba paragraphs), auto-casts distinct persistent voices per speaker,
// renders a casting brief + panel, and plays the cast by per-turn
// sequencing. S11-01 pins the parser/casting contract through the exposed
// __sxScribeNarrate API; S11-02 pins the panel; S11-03 pins Gemini playback
// with the TTS endpoint stubbed at the network layer (no key, no billing):
// each speaker's chunks must request that speaker's cast voice.

const LABEL_SCRIPT = [
  "Maya: We go north at dawn. No debate.",
  "",
  "Jonas: And if the pass is closed?",
  "",
  "Maya: Then we improvise."
].join("\n");

async function loadNarration(page) {
  await openApp(page);
  await page.evaluate(async () => { await window.__sxLoadFeatures(); });
  await page.waitForFunction(() => !!(window.__sxScribeNarrate && window.__sxScribeNarrate.parseScript), null, { timeout: 20000 });
}

test.describe("Squad 11 — multi-character narration", () => {
  test("S11-01 parser attributes turns and casting is distinct, deterministic, persistent", async ({ page }) => {
    await loadNarration(page);
    const out = await page.evaluate((labelScript) => {
      const api = window.__sxScribeNarrate;
      const names = ["Maya", "Jonas"];
      const labelled = api.parseScript(labelScript, names);
      const prose = api.parseScript('The map was older than the road. "We go north at dawn," Maya said. Jonas frowned. "And if the pass is closed?" Jonas asked.', names);
      const indaba = api.parseScript("Maya holds that the pass is the only route worth rating, because the valley floods every spring.\n\nThe two positions meet on one point: nobody crosses in winter.", names);
      const plain = api.parseScript("Just a plain story with no dialogue at all. It rained for three days.", names);
      const castA = api.buildCast(labelled, "Aoede");
      const castB = api.buildCast(labelled, "Aoede");
      api.setSpeakerVoice("Jonas", "Sulafat");
      const castC = api.buildCast(labelled, "Aoede");
      const byId = {};
      labelled.turns.forEach(t => { byId[t.speakerId] = (byId[t.speakerId] || 0) + 1; });
      return {
        labelledSpeakers: labelled.speakers.map(s => s.id),
        labelledTurns: labelled.turns.map(t => t.speakerId),
        proseTurns: prose.turns.map(t => t.speakerId + "|" + t.text),
        indabaTurns: indaba.turns.map(t => t.speakerId),
        plainSpeakers: plain.speakers.length,
        castVoices: castA.map(c => c.name + "=" + c.voice),
        deterministic: JSON.stringify(castA) === JSON.stringify(castB),
        storedJonas: castC.filter(c => c.name === "Jonas")[0].voice,
        catalogSize: api.voiceCatalog().length
      };
    }, LABEL_SCRIPT);
    expect(out.labelledSpeakers).toEqual(["narrator", "spk-maya", "spk-jonas"]);
    expect(out.labelledTurns).toEqual(["spk-maya", "spk-jonas", "spk-maya"]);
    // Prose: narration stays with the narrator; quotes land on their speakers;
    // attribution frames ("Maya said.") are never read aloud as narration.
    expect(out.proseTurns[0]).toContain("narrator|The map was older");
    expect(out.proseTurns.some(t => t.startsWith("spk-maya|We go north"))).toBe(true);
    expect(out.proseTurns.some(t => t.startsWith("spk-jonas|And if the pass"))).toBe(true);
    expect(out.proseTurns.some(t => /\b(Maya|Jonas) (said|asked)\b/.test(t))).toBe(false);
    expect(out.indabaTurns).toEqual(["spk-maya", "narrator"]);
    expect(out.plainSpeakers).toBe(1);
    expect(out.catalogSize).toBe(30);
    const voices = out.castVoices.map(v => v.split("=")[1]);
    expect(new Set(voices).size).toBe(voices.length);
    expect(out.castVoices[0]).toBe("Narrator=Aoede");
    expect(out.deterministic).toBe(true);
    expect(out.storedJonas).toBe("Sulafat");
  });

  test("S11-02 casting panel renders the cast and persists an override", async ({ page }) => {
    await loadNarration(page);
    await page.evaluate((labelScript) => {
      window.__sxDialog.openById("scribeChoiceDialog");
      document.getElementById("sceneBrief").hidden = false;
      document.getElementById("scribeStoryOutputContainer").hidden = false;
      const ta = document.getElementById("scribeStoryText");
      ta.value = labelScript;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }, LABEL_SCRIPT);
    const panel = page.locator("#scribeCastPanel");
    await expect(panel).toBeVisible({ timeout: 10000 });
    await expect(page.locator("#scribeCastSummary")).toContainText("2 characters + narrator");
    await page.locator("#scribeCastToggleBtn").click();
    await expect(page.locator("#scribeCastList > div")).toHaveCount(3);
    await page.locator('#scribeCastList select[data-cast-speaker="spk-maya"]').selectOption("Sulafat");
    const stored = await page.evaluate(() => window.__sxScribeNarrate.getStoredVoice("Maya"));
    expect(stored).toBe("Sulafat");
    await page.locator("#scribeCastBriefBtn").click();
    const brief = page.locator("#scribeCastBrief");
    await expect(brief).toBeVisible();
    await expect(brief).toContainText("CASTING BRIEF");
    await expect(brief).toContainText("Maya — Character — voice: Sulafat");
    await expect(brief).toContainText("never by a speaker's stance");
  });

  test("S11-03 Gemini playback requests each speaker's cast voice", async ({ page }) => {
    const requestedVoices = [];
    const pcmB64 = Buffer.alloc(9600, 0).toString("base64");
    await page.route("**generativelanguage.googleapis.com**", async route => {
      const req = route.request();
      let voice = "";
      try {
        const body = JSON.parse(req.postData() || "{}");
        voice = body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName || "";
      } catch (e) { /* models list call etc. */ }
      if (req.url().includes(":streamGenerateContent") || req.url().includes(":generateContent")) {
        requestedVoices.push(voice);
        const sse = "data: " + JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcmB64 } }] } }] }) + "\n\n";
        await route.fulfill({ status: 200, contentType: "text/event-stream", body: sse });
      } else {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: [] }) });
      }
    });
    await loadNarration(page);
    await page.evaluate((labelScript) => {
      window.__sxDialog.openById("scribeChoiceDialog");
      localStorage.setItem("sx_gemini_byok_api_key", "fleet-test-key");
      document.getElementById("sceneBrief").hidden = false;
      document.getElementById("scribeStoryOutputContainer").hidden = false;
      const ta = document.getElementById("scribeStoryText");
      ta.value = labelScript;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }, LABEL_SCRIPT);
    await expect(page.locator("#scribeCastPanel")).toBeVisible({ timeout: 10000 });
    await page.locator("#scribeStartNarrateBtn").click();
    await expect(page.locator("#scribeNarrateStatus")).toContainText("Playing cast narration", { timeout: 30000 });
    expect(requestedVoices.length).toBeGreaterThanOrEqual(3);
    expect(new Set(requestedVoices).size).toBeGreaterThanOrEqual(2);
  });
});
