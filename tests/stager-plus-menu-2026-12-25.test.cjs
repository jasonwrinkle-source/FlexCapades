const fs=require('fs'),assert=require('assert');
const stager=fs.readFileSync('app/js/modules/10g0-cast-builder-group-builder.js','utf8');
const menus=fs.readFileSync('app/js/modules/06da-profile-sheet-menus-records.js','utf8');
const html=fs.readFileSync('app/sexcapades-5.0.html','utf8');
// No inline bunch-of-buttons menu in Stager anymore.
assert(!stager.includes('data-group-add-menu'),'stager inline add menu removed');
assert(!stager.includes('data-group-action="newBlankProfile"'),'no duplicate inline entries');
// Stager plus opens the same pop-down component as hypermap plus.
assert(stager.includes('SX_TOGGLE_ADD_PROFILE_MENU(addBtn)'),'stager trigger uses shared toggle');
assert(menus.includes('window.SX.SX_TOGGLE_ADD_PROFILE_MENU = sxToggleAddProfileMenu'),'shared toggle exported');
assert(menus.includes('data-group-add-profile'),'dismissal/aria cover stager trigger');
// The one menu carries the full entry set.
for(const id of ['newBlankProfile','newListProfile','importProfileChoice','loadArchetypeChoice','loadSampleProfileChoice','loadSavedProfileChoice'])
  assert(html.includes(`id="${id}"`),id+' in profileAddMenu');
assert(html.includes('class="profile-add-menu"')&&html.includes('id="profileAddMenu"'));
console.log('stager-plus-menu 2026-12-25: PASS');
