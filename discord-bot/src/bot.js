// Capades townhall Discord bot — VM-hosted, outbound only.
// Requires operator-supplied DISCORD_TOKEN (created by Jason in the Discord
// developer portal; this code never creates accounts, tokens, or spend).
// Voice TTS is pluggable via CAPADES_TTS_CMD (text on stdin, audio file path
// on stdout); without it, facilitator lines post as text and are flagged.
import { Client, GatewayIntentBits, SlashCommandBuilder } from 'discord.js';
import { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } from '@discordjs/voice';
import { execFile } from 'node:child_process';
import { McpClient } from './mcp.js';
import { assertVanillaRoom, anonymizeSignal, assignSubgroups, advanceTopic, RecordingGate, Floor } from './core.js';

const token = process.env.DISCORD_TOKEN;
if (!token) { console.error('DISCORD_TOKEN not set — operator creates the bot app/token; see README. Exiting.'); process.exit(2); }
const mcp = new McpClient();
const gate = new RecordingGate();
const floor = new Floor();
const signals = [];

export const commands = [
  new SlashCommandBuilder().setName('townhall').setDescription('Capades townhall controls')
    .addSubcommand(s => s.setName('topic').setDescription('Advance widgets to a topic (MCP show_topic)')
      .addStringOption(o => o.setName('id').setDescription('Topic id').setRequired(true)))
    .addSubcommand(s => s.setName('split').setDescription('Move members into subgroup voice channels')
      .addIntegerOption(o => o.setName('size').setDescription('Subgroup size'))
      .addStringOption(o => o.setName('primary').setDescription('viewpoint | age-cognitive')))
    .addSubcommand(s => s.setName('reconvene').setDescription('Move everyone back to whole-room channel'))
    .addSubcommand(s => s.setName('speak').setDescription('Facilitator line into your voice channel')
      .addStringOption(o => o.setName('text').setDescription('Line').setRequired(true)))
    .addSubcommand(s => s.setName('vote').setDescription('Silent Stay/Next/Suggest')
      .addStringOption(o => o.setName('choice').setDescription('stay|next|suggest').setRequired(true))),
].map(c => c.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages] });

async function speak(voiceChannel, text) {
  assertVanillaRoom({ text });
  if (!process.env.CAPADES_TTS_CMD) return { spoken: false, fallback: 'text', text };
  const file = await new Promise((res, rej) =>
    execFile(process.env.CAPADES_TTS_CMD, [], (e, out) => e ? rej(e) : res(out.trim())).stdin.end(text));
  const conn = joinVoiceChannel({ channelId: voiceChannel.id, guildId: voiceChannel.guild.id,
    adapterCreator: voiceChannel.guild.voiceAdapterCreator });
  const player = createAudioPlayer();
  conn.subscribe(player);
  player.play(createAudioResource(file));
  await new Promise(res => player.once(AudioPlayerStatus.Idle, res));
  return { spoken: true };
}

client.on('interactionCreate', async ix => {
  if (!ix.isChatInputCommand() || ix.commandName !== 'townhall') return;
  const sub = ix.options.getSubcommand();
  try {
    if (sub === 'topic') {
      await ix.deferReply({ ephemeral: true });
      await advanceTopic(mcp, t => ix.channel.send(t), ix.options.getString('id'));
      await ix.editReply('Widgets advanced.');
    } else if (sub === 'split') {
      const whole = ix.member.voice.channel;
      const members = [...whole.members.values()].filter(m => !m.user.bot)
        .map(m => ({ id: m.id, viewpoint: m.roles.cache.first()?.name ?? '', band: '' }));
      const groups = assignSubgroups(members, { size: ix.options.getInteger('size') ?? 8,
        primary: ix.options.getString('primary') ?? 'viewpoint' });
      for (const [i, ids] of groups.entries()) {
        const ch = await ix.guild.channels.create({ name: `breakout-${i + 1}`, type: 2 });
        for (const id of ids) await ix.guild.members.cache.get(id)?.voice.setChannel(ch);
      }
      await mcp.callTool('record_note', { kind: 'split', groups: groups.map(g => g.length) }).catch(() => {});
      await ix.reply({ content: `Split into ${groups.length} subgroups.`, ephemeral: true });
    } else if (sub === 'reconvene') {
      const wholeId = process.env.WHOLE_ROOM_CHANNEL_ID;
      for (const ch of ix.guild.channels.cache.filter(c => c.name.startsWith('breakout-')).values()) {
        for (const m of ch.members.values()) await m.voice.setChannel(wholeId);
        await ch.delete().catch(() => {});
      }
      await ix.reply({ content: 'Reconvened.', ephemeral: true });
    } else if (sub === 'speak') {
      const r = await speak(ix.member.voice.channel, ix.options.getString('text'));
      await ix.reply({ content: r.spoken ? 'Spoken.' : `No TTS configured — line posted: ${r.text}`, ephemeral: !r.spoken });
      if (!r.spoken) await ix.channel.send(r.text);
    } else if (sub === 'vote') {
      const sig = anonymizeSignal({ kind: 'vote', vote: ix.options.getString('choice'),
        userId: ix.user.id, veiled: ix.member.roles.cache.some(r => /veil/i.test(r.name)) });
      signals.push(sig);
      await mcp.callTool('record_signal', sig).catch(() => {});
      await ix.reply({ content: 'Counted.', ephemeral: true });
    }
  } catch (e) { await ix.reply({ content: `Blocked: ${e.message}`, ephemeral: true }).catch(() => {}); }
});

client.once('ready', () => console.log(`townhall bot ready as ${client.user.tag}; recording gate ${gate.state}; floor ${floor.holder ?? 'open'}`));
client.login(token);
