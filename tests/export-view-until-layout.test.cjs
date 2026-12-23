const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync('app/html/05-export.html','utf8');
const css=(fs.readFileSync('app/css/components/01ba-variables-shell-profile-export.css', 'utf8') + fs.readFileSync('app/css/components/01bb-file-profile-converter-setter.css', 'utf8') + fs.readFileSync('app/css/components/01bc-setter-outputs-map-outline.css', 'utf8') + fs.readFileSync('app/css/components/01bd-ondeck-outline-profile-chips.css', 'utf8'));
// Regression (Jason live, 2026-12-21): "Viewable until" reused the
// checkbox row class .contact-export-optin (grid 15px 1fr), so its
// label+grey text landed in the 15px checkbox column, squeezed ~4
// chars wide over ten lines. The row has its own flex layout now and
// the grey explanation lives in the hover tooltip, not inline.
const row=html.match(/<label class="export-view-until"[^>]*>[\s\S]*?<\/label>/);
assert(row,'export-view-until row present');
assert(!row[0].includes('contact-export-optin'),'not the checkbox grid class');
assert(!row[0].includes('<small>'),'no inline grey text');
assert(row[0].includes('data-ui-tooltip="Encrypted exports:'),'grey text in tooltip');
assert(row[0].includes('id="exportViewUntil"'),'select kept');
assert(css.includes('.export-view-until{display:flex'),'flex row layout');
assert(!/\.export-view-until\{[^}]*grid-template-columns:15px/.test(css),'no 15px label column');
console.log('export-view-until-layout ok');
