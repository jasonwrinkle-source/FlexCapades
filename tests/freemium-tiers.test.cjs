const fs=require('fs'),assert=require('assert');
const app=fs.readFileSync('app/js/skin-loader/05-roster-freemium.js','utf8');
const bot=fs.readFileSync('discord-bot/src/bot.js','utf8');
const comp=fs.readFileSync('app/companion.html','utf8');
for(const x of ['windowCapIndividuals: 25','privateVoicePriceUSD: 5','churchPriceUSDPerMonth: 25','needsChurch','members never']) assert.ok(app.includes(x),x);
for(const x of ["setName('tiers')","setName('private')","setName('grant')",'PRIVATE_CATEGORY','privateOverwrites','sweepExpiredPrivateRooms']) assert.ok(bot.includes(x),x);
assert.ok(comp.includes('$25 a month')&&comp.includes('Private rooms'));
console.log('freemium tiers ok');
