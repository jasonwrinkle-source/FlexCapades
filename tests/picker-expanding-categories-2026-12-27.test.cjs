const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
function render(active){const ctx={window:{},location:{hostname:'flex.capades.io',search:''},URLSearchParams};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('app/js/skin-catalog.js','utf8'),ctx);const m={innerHTML:''};ctx.SX.SX_RENDER_SKIN_MENU(m,active);return m.innerHTML;}
test('root is five expanding categories, one open, desc inline',()=>{
 const h=render('flexcapades');
 assert.equal([...h.matchAll(/data-skin-category=/g)].length,5);
 assert.equal([...h.matchAll(/aria-expanded="true"/g)].length,1);
 assert.match(h,/data-skin-category="society"[^>]*|aria-expanded="true" class="[^"]*" data-skin-category="society"/);
 assert.equal([...h.matchAll(/data-skin-group=/g)].length,5);
 assert.equal([...h.matchAll(/data-skin-group="[^"]+" hidden/g)].length,4);
 assert.ok(h.includes('skin-desc')); assert.ok(!h.includes('data-ui-tooltip')); assert.equal([...h.matchAll(/skin-question"/g)].length,114); assert.ok(h.includes('What is a mind?'));
 for(const l of ['Action maps — give / receive','Science and math','Belief and ultimate questions','Society, tech and dialogue','Everyday life'])assert.ok(h.includes(l),l);
 assert.equal([...h.matchAll(/data-skin="/g)].length,38);
});
test('active cluster opens by default',()=>{const h=render('tripcapades');assert.match(h,/aria-expanded="true"[^>]*data-skin-category="belief"/);assert.ok(!/data-skin-group="belief" hidden/.test(h));});
test('toggle handler one-open in skin menu module',()=>{const s=fs.readFileSync('app/js/view-nav/03-skin-menu.js','utf8');assert.ok(s.includes('data-skin-category'));assert.ok(s.includes('aria-expanded'));});
