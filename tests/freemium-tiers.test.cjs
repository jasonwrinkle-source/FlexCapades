const fs=require('fs'),assert=require('assert');
const { roomSource } = require("./helpers/family-source.cjs");
const app=(fs.readFileSync('app/js/skin-loader/05a-roster-freemium-gates.js', 'utf8') + fs.readFileSync('app/js/skin-loader/05b-roster-patreon-oauth-ui.js', 'utf8'));
const bot=fs.readFileSync('discord-bot/src/bot.js','utf8');
const comp=fs.readFileSync('app/companion.html','utf8');
for(const x of ['windowCapIndividuals: 25','privateVoicePriceUSD: 5','churchPriceUSDPerMonth: 25','needsChurch','members never']) assert.ok(app.includes(x),x);
for(const x of ["setName('tiers')","setName('private')","setName('grant')",'PRIVATE_CATEGORY','privateOverwrites','sweepExpiredPrivateRooms']) assert.ok(bot.includes(x),x);
assert.ok(comp.includes('$25 a month')&&comp.includes('Private rooms'));
for(const x of ['wait at the door','twenty-sixth distinct person waits','members never pay individually','console-only host']) assert.ok(comp.includes(x),'companion cap copy: '+x);
const sentinel=roomSource(); // seam 2: cap/door moved out
for(const x of ['WINDOW_JOINERS = 25','held at the door','Room full at','data-room-door-waiting']) assert.ok(sentinel.includes(x),'sentinel cap: '+x);
console.log('freemium tiers ok');
