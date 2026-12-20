const { test, expect } = require("./fixtures");

// Squad 10 — Setter details wiring + framing chips (2026-11-30, owner-
// dispatched via YoBiche; Gemini's proposal, her lane out of tokens).
//
// (i) The Negotiation guide card's discussion-plan prompt dropped the
// Scene Setter details text: negotiationDiscussionPlanPromptText()
// never called setterDetailsSection(), while playGuidePromptText()
// did. The section also hardcoded play-genre heading copy on
// moderation skins. Fix: the discussion-plan builder now appends the
// section (empty details => no section => byte-identical prompt), and
// the section carries moderation copy ("DISCUSSION DETAILS ... into
// the story guide ... binding agreement") on moderation skins.
// The stored agreement and stored request text are untouched — this
// is prompt-build time only.
//
// (ii) One-tap framing chips above #setterDetails and #scribeDetails.
// The active skin supplies presets as panel.detailsChips label/text
// pairs in its JSON; the skin loader's panel appliers render them
// (renderDetailsChips). A tap APPENDS the chip text to the textarea
// (sets it when empty); the text stays editable and flows through the
// existing details wiring. No tap => the textarea is untouched.

const DISCUSSION_SETTER_LABELS = ["Exploratory campfire", "Socratic inquiry", "Structured indaba", "Asymmetry of stakes"];
const SOCRATIC_SETTER = "Frame this as Socratic inquiry: proceed by questions, define the key terms before arguing them, and test each claim against its strongest counterexample.";
const CAMPFIRE_SETTER = "Frame this as an exploratory campfire conversation: curious and unhurried, nobody has to win, and interesting threads are worth following.";
const INDABA_SCRIBE = "Write this as a structured indaba: steelman every voice in its own terms before any reply, and name disagreements precisely rather than smoothing them over.";
const SEX_SETTER_LABELS = ["Slow build", "Teasing & denial", "At home", "Gentle finish"];
const SEX_SCRIBE_LABELS = ["Cabin trip", "Slow build", "Teasing & denial"];
const CABIN_SCRIBE = "Setting: a rainy weekend cabin trip — nowhere to go, nothing to rush.";
const DANCE_SETTER_LABELS = ["Beginner-friendly", "Mostly swing", "No aerials"];

async function openSkin(page, skin) {
  await page.goto(`/qa/app.html?verified=1&utm_source=fleet&skin=${skin}#app/map`);
  await page.waitForLoadState("domcontentloaded");
  const enter = page.getByRole("button", { name: /I am 18 or older/i });
  if (await enter.isVisible().catch(() => false)) {
    await enter.click();
    await page.waitForURL(/\/qa\/app\.html/, { timeout: 8000 });
  }
  await page.locator("#sxBootDialog").waitFor({ state: "hidden", timeout: 30_000 });
}

function chipLabels(page, boxId) {
  return page.evaluate((id) => {
    const box = document.getElementById(id);
    return {
      hidden: box ? box.hidden : null,
      labels: box ? [...box.querySelectorAll("button")].map((b) => b.textContent) : []
    };
  }, boxId);
}

test.describe("Squad 10 — Setter details wiring + framing chips", () => {
  test("C1 polis: discussion chips render above the Setter details box", async ({ page }) => {
    await openSkin(page, "poliscapades");
    const chips = await chipLabels(page, "setterDetailsChips");
    expect(chips.hidden).toBe(false);
    expect(chips.labels).toEqual(DISCUSSION_SETTER_LABELS);
  });

  test("C2 polis: tapping a chip sets the details text; a second tap appends", async ({ page }) => {
    await openSkin(page, "poliscapades");
    await page.evaluate(() => {
      [...document.getElementById("setterDetailsChips").querySelectorAll("button")]
        .find((b) => b.textContent === "Socratic inquiry").click();
    });
    let value = await page.evaluate(() => document.getElementById("setterDetails").value);
    expect(value).toBe(SOCRATIC_SETTER);
    await page.evaluate(() => {
      const area = document.getElementById("setterDetails");
      area.value = "My own framing.";
      [...document.getElementById("setterDetailsChips").querySelectorAll("button")]
        .find((b) => b.textContent === "Exploratory campfire").click();
    });
    value = await page.evaluate(() => document.getElementById("setterDetails").value);
    expect(value).toBe("My own framing. " + CAMPFIRE_SETTER);
  });

  test("C3 polis: details reach the discussion-plan prompt; empty details are byte-identical", async ({ page }) => {
    await openSkin(page, "poliscapades");
    const probe = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const area = document.getElementById("setterDetails");
      area.value = "Focus on the bus lane question; keep it civil.";
      const withDetails = window.__sxNegotiationDiscussionPlanPromptText();
      area.value = "";
      const withoutDetails = window.__sxNegotiationDiscussionPlanPromptText();
      const section = "DISCUSSION DETAILS — PROVIDED BY THE PARTICIPANTS\nFocus on the bus lane question; keep it civil.\nWeave these details into the story guide wherever they fit the binding agreement above. If any part conflicts with a binding limit, an excluded topic, or another binding requirement, omit the conflicting part.";
      return { withDetails, withoutDetails, section };
    });
    expect(probe.withDetails).toContain("DISCUSSION DETAILS — PROVIDED BY THE PARTICIPANTS");
    expect(probe.withDetails).toContain("Focus on the bus lane question; keep it civil.");
    expect(probe.withoutDetails).not.toContain("DETAILS — PROVIDED BY THE PARTICIPANTS");
    // The only difference between the two prompts is the inserted section.
    expect(probe.withDetails.replace("  " + probe.section, "")).toBe(probe.withoutDetails);
  });

  test("C4 polis: the play-guide prompt carries the moderation heading too", async ({ page }) => {
    await openSkin(page, "poliscapades");
    const probe = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      const area = document.getElementById("setterDetails");
      area.value = "Focus on the bus lane question; keep it civil.";
      const withDetails = window.__sxPlayGuidePromptText();
      area.value = "";
      const withoutDetails = window.__sxPlayGuidePromptText();
      return { withDetails, withoutDetails };
    });
    expect(probe.withDetails).toContain("DISCUSSION DETAILS — PROVIDED BY THE PARTICIPANTS");
    expect(probe.withoutDetails).not.toContain("DETAILS — PROVIDED BY THE PARTICIPANTS");
  });

  test("C5 polis: Scribe chips render and fill the Scribe details box", async ({ page }) => {
    await openSkin(page, "poliscapades");
    const chips = await chipLabels(page, "scribeDetailsChips");
    expect(chips.hidden).toBe(false);
    expect(chips.labels).toEqual(DISCUSSION_SETTER_LABELS);
    await page.evaluate(() => {
      [...document.getElementById("scribeDetailsChips").querySelectorAll("button")]
        .find((b) => b.textContent === "Structured indaba").click();
    });
    const value = await page.evaluate(() => document.getElementById("scribeDetails").value);
    expect(value).toBe(INDABA_SCRIBE);
  });

  test("C6 sex: play/story chips render; the original SCENE DETAILS heading is preserved", async ({ page }) => {
    await openSkin(page, "sexcapades");
    const setter = await chipLabels(page, "setterDetailsChips");
    expect(setter.labels).toEqual(SEX_SETTER_LABELS);
    const scribe = await chipLabels(page, "scribeDetailsChips");
    expect(scribe.labels).toEqual(SEX_SCRIBE_LABELS);
    const probe = await page.evaluate(async () => {
      await window.SX.sxLoadScribe();
      [...document.getElementById("scribeDetailsChips").querySelectorAll("button")]
        .find((b) => b.textContent === "Cabin trip").click();
      const scribeValue = document.getElementById("scribeDetails").value;
      const area = document.getElementById("setterDetails");
      area.value = "A slow build at home.";
      const plan = window.__sxNegotiationDiscussionPlanPromptText();
      const guide = window.__sxPlayGuidePromptText();
      return { scribeValue, plan, guide };
    });
    expect(probe.scribeValue).toBe(CABIN_SCRIBE);
    expect(probe.plan).toContain("SCENE DETAILS — PROVIDED BY THE PARTICIPANTS");
    expect(probe.plan).not.toContain("DISCUSSION DETAILS");
    expect(probe.guide).toContain("SCENE DETAILS — PROVIDED BY THE PARTICIPANTS");
  });

  test("C7 dance: its own placeholder-derived chips render", async ({ page }) => {
    await openSkin(page, "dancecapades");
    const setter = await chipLabels(page, "setterDetailsChips");
    expect(setter.hidden).toBe(false);
    expect(setter.labels).toEqual(DANCE_SETTER_LABELS);
  });
});
