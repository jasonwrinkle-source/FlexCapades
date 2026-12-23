const fs=require('fs'),assert=require('assert'),glob=require('fs').readdirSync('site-tree/public_html/manifests').filter(f=>f.endsWith('.json'));
const paths=['site-tree/public_html/manifest.json',...glob.map(f=>'site-tree/public_html/manifests/'+f)];
for(const p of paths){const m=JSON.parse(fs.readFileSync(p,'utf8'));
 assert(m.file_handlers[0].accept['application/json'].includes('.CapadesIO'),p+' file_handlers');
 assert.strictEqual(m.share_target.action,'/share-target/',p);
 assert.strictEqual(m.share_target.method,'POST',p);
 assert(m.share_target.params.files[0].accept.includes('.CapadesIO'),p+' share accept');}
const sw=fs.readFileSync('site-tree/public_html/sw.js','utf8');
assert(sw.includes("'/share-target/'")&&sw.includes('sx-shared-files')&&sw.includes('shared-profile=1'));
const app=(fs.readFileSync('app/js/modules/06ca-fetlife-stage.js','utf8') + fs.readFileSync('app/js/modules/06cb-qr-import.js','utf8') + fs.readFileSync('app/js/modules/06cc-sentinel-share.js','utf8') + fs.readFileSync('app/js/modules/06cd-import-dispatch.js','utf8'));
assert(app.includes('sx-shared-files')&&app.includes('sxImportLaunchFile'));
const idx=fs.readFileSync('site-tree/public_html/index.html','utf8');
assert(idx.includes('shared-profile=1'));
console.log('pwa-share-target ok',paths.length,'manifests');
