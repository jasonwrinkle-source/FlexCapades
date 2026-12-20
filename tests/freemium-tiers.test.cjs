const fs=require('fs'),assert=require('assert');
const app=fs.readFileSync('app/js/skin-loader/05-roster-freemium.js','utf8');
const bot=fs.readFileSync('discord-bot/src/bot.js','utf8');
const comp=fs.readFileSync('app/companion.html','utf8');
for(const x of ['windowCapIndividuals: 25','privateVoicePriceUSD: 5','churchPriceUSDPerMonth: 25','needsChurch','members never']) assert.ok(app.includes(x),x);
for(const x of ["setName('tiers')","setName('private')","setName('grant')",'PRIVATE_CATEGORY','privateOverwrites','sweepExpiredPrivateRooms']) assert.ok(bot.includes(x),x);
assert.ok(comp.includes('$25 a month')&&comp.includes('Private rooms'));
for(const x of ['wait at the door','twenty-sixth distinct person waits','members never pay individually','console-only host']) assert.ok(comp.includes(x),'companion cap copy: '+x);
const sentinel=fs.readFileSync('app/js/modules/10h-sentinel-room.js','utf8')
  +fs.readFileSync('app/js/modules/10h1-sentinel-door.js','utf8'); // seam 2: cap/door moved out
for(const x of ['WINDOW_JOINERS = 25','held at the door','Room full at','data-room-door-waiting']) assert.ok(sentinel.includes(x),'sentinel cap: '+x);
console.log('freemium tiers ok');
