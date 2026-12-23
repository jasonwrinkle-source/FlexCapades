const fs=require('fs'),assert=require('assert');
const src=(fs.readFileSync('app/js/modules/06ca-fetlife-stage.js','utf8') + fs.readFileSync('app/js/modules/06cb-qr-import.js','utf8') + fs.readFileSync('app/js/modules/06cc-sentinel-share.js','utf8') + fs.readFileSync('app/js/modules/06cd-import-dispatch.js','utf8'));
// Android gives .CapadesIO downloads an empty/octet-stream type; the
// importer must recognize the extension (incl. " (1)" duplicates) and
// sniff JSON content when the name/type are unhelpful.
assert(src.includes('capadesio)(?:\\s*\\(\\d+\\))?$'), 'capadesio extension recognized');
assert(src.includes('application/vnd.capades.profile'), 'capades mime recognized');
assert(src.includes('123 === a.find'), 'JSON content sniff');
const re=/\.(?:json|hypermap|capadesio)(?:\s*\(\d+\))?$/i;
for(const n of ['Jason-Quest_2.CapadesIO','Jason-Quest_2.CapadesIO (1)','x.hypermap','x.json']) assert(re.test(n),n);
for(const n of ['x.png','x.pdf','x.svg']) assert(!re.test(n),n);
console.log('import-capadesio-android ok');
