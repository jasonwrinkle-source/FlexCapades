const fs=require('fs'),assert=require('assert');
const stager=fs.readFileSync('app/js/modules/10g0-cast-builder-group-builder.js','utf8');
const members=fs.readFileSync('app/js/modules/10h20-sentinel-members-render.js','utf8');
const panels=fs.readFileSync('app/js/modules/10h23-sentinel-live-panels.js','utf8');
const advance=fs.readFileSync('app/js/modules/10h49-sentinel-focus-advance.js','utf8');
const details=fs.readFileSync('app/js/modules/06d3b-local-sample-details.js','utf8');
const device=fs.readFileSync('app/js/modules/10h47-sentinel-build-ui-device.js','utf8');
// 16 distinct labels + confirmations
assert(stager.includes('Remove from this device')&&stager.includes('does NOT remove anyone'));
assert(stager.includes('room seats unchanged'));
assert(members.includes('Remove from room')&&!members.includes('>Remove seat<'));
assert(panels.includes('Remove from room')&&panels.includes('Remove staged from room'));
assert(advance.includes('FROM THE ROOM')&&advance.includes('__sxRoomRemovalClose'));
// 17 enrollment inheritance
assert(details.includes('sxDevicePersonV1')&&details.includes('personId: (sxDevicePerson() || {}).personId || profileUuids[y]'));
assert(details.includes('sxEnrollDevicePerson(profileUuids[y], n, h)'));
assert(details.includes('not enrolled to a person yet')&&details.includes('Scan or Import'));
assert(device.includes('devicePerson: devicePerson')&&device.includes('enrollDevicePerson(profileUuid'));
console.log('removal-enrollment 2026-12-25: PASS');
const state=fs.readFileSync('app/js/modules/02j-profile-state.js','utf8');
assert(state.includes('personId: sxValidProfileUuid(src.personId)'),'personId survives identity normalize/export');
assert(details.includes('pre-filled from the person record'),'About inherits person');
console.log('person-snapshot linking consistency: PASS');
