// Discord slash command definitions (/townhall and /profile).
// Pure builder (zero login/client side effects) so command registration
// and schema checks are directly testable.

export function buildCommands(SlashCommandBuilder) {
  return [
    new SlashCommandBuilder().setName('townhall').setDescription('Capades townhall controls')
      .addSubcommand(s => s.setName('topic').setDescription('Advance widgets to a topic (MCP show_topic)')
        .addStringOption(o => o.setName('id').setDescription('Topic id').setRequired(true)))
      .addSubcommand(s => s.setName('split').setDescription('Move members into subgroup voice channels')
        .addIntegerOption(o => o.setName('size').setDescription('Subgroup size'))
        .addStringOption(o => o.setName('primary').setDescription('viewpoint | age-cognitive')))
      .addSubcommand(s => s.setName('reconvene').setDescription('Move everyone back to whole-room channel'))
      .addSubcommand(s => s.setName('speak').setDescription('Facilitator line into a voice channel')
        .addStringOption(o => o.setName('text').setDescription('Line').setRequired(true))
        .addChannelOption(o => o.setName('channel').setDescription('Voice channel (default: yours; use for subgroups)')))
      .addSubcommand(s => s.setName('vote').setDescription('Silent Stay/Next/Suggest')
        .addStringOption(o => o.setName('choice').setDescription('stay|next|suggest').setRequired(true)))
      .addSubcommand(s => s.setName('record').setDescription('Recording capture (host; consent announced first)')
        .addStringOption(o => o.setName('action').setDescription('announce | start | stop | status').setRequired(true)
          .addChoices({ name: 'announce — consent announcement first', value: 'announce' },
            { name: 'start — begin capture (after announce)', value: 'start' },
            { name: 'stop — end capture, write manifest', value: 'stop' },
            { name: 'status', value: 'status' })))
      .addSubcommand(s => s.setName('record-optout').setDescription('Opt out of recording capture for this session'))
      .addSubcommand(s => s.setName('listen-optout').setDescription('Opt out of Steward voice transcription for this session'))
      .addSubcommand(s => s.setName('qr').setDescription('Two QR codes: Capades room + Discord channel (host)')
        .addStringOption(o => o.setName('room-url').setDescription('Capades room join URL (default: CAPADES_ROOM_URL)'))
        .addChannelOption(o => o.setName('channel').setDescription('Discord channel the invite lands in (default: your voice channel)')))
      .addSubcommand(s => s.setName('tiers').setDescription('Freemium tiers, pricing, and your entitlements'))
      .addSubcommand(s => s.setName('private').setDescription('Your private voice room (private-voice or church tier)')
        .addStringOption(o => o.setName('name').setDescription('Room name')))
      .addSubcommand(s => s.setName('close-private').setDescription('Close your private voice room'))
      .addSubcommand(s => s.setName('grant').setDescription('Record a verified Patreon purchase (guild managers)')
        .addUserOption(o => o.setName('user').setDescription('Host/organization payer').setRequired(true))
        .addStringOption(o => o.setName('tier').setDescription('Tier bought').setRequired(true)
          .addChoices({ name: 'Roster window $5/30d', value: 'roster_window' },
            { name: 'Private voice $5/30d', value: 'private_voice' },
            { name: 'Church $25/month', value: 'church' }))),
    new SlashCommandBuilder().setName('profile').setDescription('Share/fetch your Capades profile (with picture) under a consent scope')
      .addSubcommand(s => s.setName('share').setDescription('Upload your app profile export + optional picture')
        .addAttachmentOption(o => o.setName('file').setDescription('Profile export from the app (.CapadesIO/.json/.png)').setRequired(true))
        .addAttachmentOption(o => o.setName('picture').setDescription('Profile picture'))
        .addStringOption(o => o.setName('scope').setDescription('private = only you (device transfer); server = members can fetch')
          .addChoices({ name: 'private — only me', value: 'private' }, { name: 'server — members can fetch', value: 'server' }))
        .addStringOption(o => o.setName('skins').setDescription('Bundle only: maps to keep, e.g. fores,quest (default: maps ticked in the app)')))
      .addSubcommand(s => s.setName('get').setDescription('Fetch a shared profile to import on this device')
        .addUserOption(o => o.setName('user').setDescription('Whose profile (default: yours)')))
      .addSubcommand(s => s.setName('scope').setDescription('Change who may fetch your stored profile')
        .addStringOption(o => o.setName('scope').setDescription('New scope').setRequired(true)
          .addChoices({ name: 'private — only me', value: 'private' }, { name: 'server — members can fetch', value: 'server' })))
      .addSubcommand(s => s.setName('list').setDescription('Profiles shared with this server'))
      .addSubcommand(s => s.setName('delete').setDescription('Delete your stored profile and picture'))
      .addSubcommand(s => s.setName('claims').setDescription('Who got copies of your shared profile'))
      .addSubcommand(s => s.setName('revoke').setDescription('Revoke your Discord share: delete Sentinel copy, stop serving'))
      .addSubcommand(s => s.setName('unrevoke').setDescription('Un-revoke: restore server sharing, or how to restore a revoked share'))
      .addSubcommand(s => s.setName('key').setDescription('Register your app device keys (from Edit profile) for QR offers')
        .addStringOption(o => o.setName('signing-key').setDescription('Your signing key code — authorizes your QR offers'))
        .addStringOption(o => o.setName('recipient-key').setDescription('Your recipient key code — profiles sealed to you')))
      .addSubcommand(s => s.setName('claim').setDescription('Claim a profile offered by QR code, sealed to your key')
        .addStringOption(o => o.setName('code').setDescription('Offer code from the QR landing page').setRequired(true))
        .addStringOption(o => o.setName('key').setDescription('Your recipient key code (only for bearer sync-card offers)')))
      .addSubcommand(s => s.setName('keys').setDescription('Your QR keys Sentinel tracks (permanent cards + temporary)'))
      .addSubcommand(s => s.setName('offer').setDescription('Offer your stored profile to a member, sealed to their registered key')
        .addUserOption(o => o.setName('user').setDescription('Recipient member').setRequired(true))
        .addStringOption(o => o.setName('skin').setDescription('Map to offer (default: first stored map)'))),
  ].map(c => c.toJSON());
}
