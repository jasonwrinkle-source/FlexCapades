const assert=require('assert'),fs=require('fs'),path=require('path'),r=path.join(__dirname,'..');
const outline=(fs.readFileSync(path.join(r,'app/js/modules/03d0a-outline-state-hotlist-guided-ladder.js'),'utf8')+fs.readFileSync(path.join(r,'app/js/modules/03d0b-outline-state-progress-milestones-tabs.js'),'utf8'));
const cast=fs.readFileSync(path.join(r,'app/js/modules/10g0-cast-builder-group-builder.js'),'utf8')+fs.readFileSync(path.join(r,'app/js/modules/10g-cast-builder-evaluate.js'),'utf8');
const sheet=(fs.readFileSync(path.join(r,'app/js/modules/06da-profile-sheet-menus-records.js'),'utf8') + fs.readFileSync(path.join(r,'app/js/modules/06db-profile-sheet-legacy-tabs.js'),'utf8'));
const pair=fs.readFileSync(path.join(r,'app/js/modules/05-0-pair-engine.js'),'utf8');
const views=fs.readFileSync(path.join(r,'app/html/03-views.html'),'utf8');
// Dragging Host away / someone to top hands Host to new top and activates them,
// so the reorder sticks instead of snapping back on the next Stager render.
assert(outline.includes('const beforeHostId = ids[0];'),'records host before move');
assert(outline.includes('ids[0] !== beforeHostId'),'host change detected');
assert(outline.includes('sxActivateProfile(ids[0])'),'new top activated as Host/recording');
assert(outline.includes('Host changed: '),'host change announced');
// Stager render (1s timer) must never reorder: clicking/multi-selecting the
// second profile must not zip it into first place.
assert(!cast.includes('window.sxMoveProfileTab(active.id, orderedProfiles[0].id)'),
  'render does not force active to top');
assert(cast.includes('Order changes by'),'drag-only order documented');
assert(!cast.includes('it moves to the top as Host'),'no false move-to-top claim');
console.log('profile-tab-drag-host PASS');

// Operations beside profile tabs removed from hypermap (2026-12-18):
// operation choice is forced through Setter.
assert(!sheet.includes('sxMatchIconsHtml()'),'no operation icons in tab strip');
assert(!sheet.includes('sxMatchTabsHtml()'),'no match tabs in tab strip');
assert(!pair.includes('function sxMatchIconsHtml'),'icon renderer removed');
assert(!pair.includes('function sxMatchTabsHtml'),'match-tab renderer removed');
console.log('operations-setter-only PASS');

// Combined "A + B" chip removed in Setter/Scribe; separate chips stay.
assert(views.includes('id="negotiationProfiles" hidden=""'),'Setter combined chip hidden');
assert(views.includes('id="scribeChoiceProfiles" hidden=""'),'Scribe combined chip hidden');
assert(cast.includes('data-profile-chips'),'separate chips strip kept');
console.log('combined-chip-removed PASS');
