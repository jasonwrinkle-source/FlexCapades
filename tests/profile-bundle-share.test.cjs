const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('app/html/05-export.html','utf8');
const dialog=fs.readFileSync('app/js/modules/06d1-export-dialog.js','utf8');
const renderer=fs.readFileSync('app/js/modules/06a-export-renderers.js','utf8');
const ingest=fs.readFileSync('app/js/modules/06c0-sync-card.js','utf8');
const storage=fs.readFileSync('app/js/modules/09-profile-storage.js','utf8');
// Export: Maps to include, current skin ticked by default, others opt-in.
assert(html.includes('Maps to include'),'maps fieldset');
assert(dialog.includes('sxExportMapCandidates'),'candidates same identity');
assert(dialog.includes('profileUuids[id] !== uuid'),'same person only');
assert(dialog.includes('c.current ? " checked" : ""'),'current skin default ticked');
assert(dialog.includes('bundleMaps: o ? [] : sxSelectedExportMaps()'),'reveal never bundles');
// Envelope: capades-share profile-bundle with skins list.
assert(renderer.includes('kind: "profile-bundle"'),'bundle envelope');
assert(renderer.includes('sxBuildProfileRecord(m.id'),'other maps share-safe record');
// Import: current imports, others stash with ratings for their skin.
assert(ingest.includes('stashBundleProfiles(others)'),'other maps stashed');
assert(storage.includes('bundle-" + uuid + "-" + skin'),'deterministic stash key');
assert(storage.includes('stashBundleProfiles: stashBundleProfiles'),'stash exposed');
console.log('profile-bundle-share ok');
