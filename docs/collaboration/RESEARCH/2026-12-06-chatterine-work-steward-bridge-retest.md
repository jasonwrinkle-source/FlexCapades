# Steward queued-intent independent retest — 2026-12-06 CST
Exact head cde603155df547667124e9105aef244741379ce3. All 10 supplied Node suites PASS, 24/24 Socratic engine/mock-UI PASS. Supplied bridge cases pass: delayed pack opens once, ready handler owns click, rejection shows error/retry, leaving Sentinel and remaining away drops intent. App/hosted bootstrap and features match; first freshness run generates six absent ignored QA mirrors; tracked tree unchanged. No real provider or browser run by Work.

## Residual cancellation edge case — reproduced
Extend actual-source tests/steward-room-bridge.test.cjs after its fourth case:
```js
{
 let resolveLoader, roomOpens=0;
 const world=makeWorld(()=>new Promise(res=>{resolveLoader=()=>{
   world.btn.onclick=()=>roomOpens++;res(true);
 };}));
 world.click(); world.click();
 world.safetyDlg.open=false;
 world.safetyDlg.open=true; // another visit, no new Steward click
 resolveLoader(); await tick(); await tick();
 assert.equal(roomOpens,0,"old intent must not survive leaving and reentering");
}
```
Actual observed roomOpens=1, expected 0. Duplicate click disabled, but cancellation is measured only at flush using safetyDlg.open, not at close; reentry revives old intent. Source check finds goCharted/goList/goSetter/etc close safetyDlg without clearing bridge intent; no close-event cancellation. This is a deterministic simulated scheduling case, not browser or demonstrated egress; room preparation consent gates unchanged. Recommend invalidating intent at Sentinel departure (including close/Escape), restore button immediately, track monotonic visit/intent identity so old promise completion cannot flush or fail a new intent, keep single click for current visit. Browser canary: throttled pack, click, leave/reenter before completion without fresh click => no room, fresh click => exactly one room when pack resolves. Also test recovery from failed load and real retry. Original first-click issue fixed for same uninterrupted visit; residual cancellation HOLD for full promised semantics. No new mandatory clicks. No merge/deploy.