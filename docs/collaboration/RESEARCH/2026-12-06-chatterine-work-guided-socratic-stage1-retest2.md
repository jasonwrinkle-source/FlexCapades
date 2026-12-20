# Guided Socratic stage 1 — independent retest 2 (2026-12-06 CST)

**HOLD** exact head 9bdc631a1d7a3edd229377357beb9a602f67c702. All 18 existing engine/mocked-UI tests pass, including initial key-race, profile change, derived pair, paraphrase retraction and controller overlap/failure retry. These tests do not launch a browser.

New reproducible privacy defect: scope withdrawal after a successful question. switchInquirySource updates enc.material/excludedLabels but retains enc.turns and accepted syntheses. buildPrompt appends them unconditionally. invalidateForLiveChange refreshes scope and requires review but does not remove map-derived prior dialogue.

Standalone engine reproduction: createEncounter with authorized own-rating labels SECRET_CANARY and Public topic; start, beginRequest, acceptProviderReply bound to id/revision/digest with 'What does SECRET_CANARY mean to you?'; switchInquirySource(e,'map-led',[public]); buildPrompt(e).fullPrompt still includes 'Question: What does SECRET_CANARY mean to you?'.

UI fixture regression (append to 130-guided-socratic-engine.spec.js using existing mockState, mockCore, loadUi, flush):
```js
test("Post-question withdrawal prevents retransmission", async () => {
 const state=mockState(), core=mockCore();
 try {
  const {els}=loadUi(state,core);
  els.gsStart.click(); core.keys[0].resolve("key"); await flush();
  core.streams[0].resolve({totalText:"What does SecretTopic mean to you?"}); await flush();
  expect(els.gsTranscript.textContent).toContain("SecretTopic");
  state.veil.A=true; state.passes.tSecret=false;
  els.gsAnswer.value="I prefer not to elaborate."; els.gsAnswerBtn.click();
  expect(els.gsStatus.textContent).toContain("Authorized scope changed");
  els.gsResume.click(); core.keys[1].resolve("key"); await flush();
  expect(core.calls.length).toBe(2);
  expect(core.calls[1].fullPrompt).not.toContain("SecretTopic");
 } finally {delete global.window; delete global.document;}
});
```
Observed second prompt: question-led, "No map material is authorized", followed by "Question: What does SecretTopic mean to you?" and participant answer. Assertion fails. No real provider, only mocks. 

Repair: associate generated questions and syntheses with authorized-snapshot dependencies; on withdrawn scope conservatively remove/invalidate derived text from future prompt and receipt, including paraphrases, accepted syntheses and transitive dependencies. Preserve independent explicitly expressed participant turns where safe; do not claim provider unreceive. Consider fresh inquiry context if dependencies cannot be established. Cover partial and complete scope withdrawal after completed response, during pending reply, manual source switch, accepted synthesis and paraphrased question; maintain retry/retraction/overlap gates. No extra privacy clicks. Independent actual browser gate with YoBiche remains pending. No merge/deploy.