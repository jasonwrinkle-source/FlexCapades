// Discord /profile slash command handlers + Sentinel mailbox proxy.
import { canFetch, extractAvatar } from './profile.js';
import { parseOfferToken, parseKeyCode, sealProfile, pubFingerprint } from './offer.js';

export function createProfileCommands({
  profiles,
  offers,
  mailboxUrl,
  AttachmentBuilder,
  EmbedBuilder,
  fetchImpl = fetch,
  log = (...a) => console.log(...a),
}) {
  async function mailbox(payload) {
    const r = await fetchImpl(mailboxUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.ok) throw new Error(j?.error || `Sentinel mailbox failed (${r.status})`);
    return j;
  }

  function profileEmbed(record, description) {
    const avatar = extractAvatar(record.profileBuf, record.profileFile);
    const embed = new EmbedBuilder()
      .setTitle(record.name || 'Capades profile')
      .setDescription(description)
      .setFooter({ text: `Maps: ${(record.skins || [record.skin]).join(', ')} · ${record.ratingCount} ratings` });
    if (avatar) embed.setThumbnail(`attachment://${avatar.name}`);
    return {
      embeds: [embed],
      avatarFile: avatar ? new AttachmentBuilder(avatar.buf, { name: avatar.name }) : null,
    };
  }

  async function download(att) {
    if (att.size > 8 * 1024 * 1024) throw new Error(`attachment ${att.name} too large (8 MB max)`);
    let r;
    try {
      r = await fetchImpl(att.url, { signal: AbortSignal.timeout(20000) });
    } catch (e) {
      throw new Error(`download of ${att.name} failed: ${e.name === 'TimeoutError' ? 'timed out after 20s' : (e.cause?.message || e.message)}`);
    }
    if (!r.ok) throw new Error(`download of ${att.name} failed (${r.status})`);
    return Buffer.from(await r.arrayBuffer());
  }

  async function profileCommand(ix, sub) {
    const guildId = ix.guildId ?? 'dm';
    if (sub === 'share') {
      await ix.deferReply({ ephemeral: true });
      const file = ix.options.getAttachment('file');
      const pic = ix.options.getAttachment('picture');
      log(`profile share: file=${file?.name} (${file?.size}b) picture=${pic?.name ?? 'none'} scope=${ix.options.getString('scope') ?? 'private'}`);
      const record = await profiles.save(guildId, ix.user.id, {
        profileBuf: await download(file), profileName: file.name,
        pictureBuf: pic ? await download(pic) : null, pictureName: pic?.name ?? '',
        scope: ix.options.getString('scope') ?? 'private',
        skins: ix.options.getString('skins') ?? '',
      });
      const stored = await profiles.load(guildId, ix.user.id);
      const shareDesc = `Stored — scope: **${record.scope}**. ` +
        (record.scope === 'private' ? 'Only you can fetch it: /profile get on your phone, save the file, import it in the app (Scan / Import).'
          : 'Server members can fetch it with /profile get. Revoke anytime: /profile scope private, or /profile delete.');
      const shareEmbed = profileEmbed(stored || record, shareDesc);
      await ix.editReply({
        content: '', embeds: shareEmbed.embeds,
        files: shareEmbed.avatarFile ? [shareEmbed.avatarFile] : [],
      });
    } else if (sub === 'get') {
      const target = ix.options.getUser('user') ?? ix.user;
      const record = await profiles.load(guildId, target.id);
      if (!record) {
        try {
          const got = await mailbox({ action: 'fetch-discord', discordUserId: target.id, claimerDiscordUserId: ix.user.id });
          const buf = Buffer.from(got.profileJson, 'utf8');
          return ix.reply({
            content: `**${got.name}** [${(got.skins || [got.skin]).join(', ')}] — shared via Sentinel from the app. Save the file, then in the app: + → Scan / Import.`,
            files: [new AttachmentBuilder(buf, { name: 'profile.capadesio' })], ephemeral: true,
          });
        } catch { /* fall through to the plain message */ }
        return ix.reply({
          content: target.id === ix.user.id ? 'No profile stored yet — Share via Sentinel in the app, or /profile share here.' : 'That member has not shared a profile here.',
          ephemeral: true,
        });
      }
      if (!canFetch(record, ix.user.id)) return ix.reply({ content: 'That profile is private — only its owner can fetch it.', ephemeral: true });
      if (target.id !== ix.user.id)
        await profiles.recordClaim(guildId, target.id, { userId: ix.user.id, via: 'discord-get' });
      const files = [new AttachmentBuilder(record.profileBuf, { name: record.profileFile })];
      if (record.pictureBuf) files.push(new AttachmentBuilder(record.pictureBuf, { name: record.pictureFile }));
      const getEmbed = profileEmbed(record,
        `Scope ${record.scope}. Save the profile file on this device, then in the app: + → Scan / Import → choose the file.` +
        (record.photoCount ? ' Photos ride inside the file and attach on import.' : record.pictureBuf ? ' Picture attached too — set it in profile details after import.' : ''));
      if (getEmbed.avatarFile) files.push(getEmbed.avatarFile);
      await ix.reply({ content: '', embeds: getEmbed.embeds, files, ephemeral: true });
    } else if (sub === 'scope') {
      const meta = await profiles.setScope(guildId, ix.user.id, ix.options.getString('scope'));
      await ix.reply({ content: `Scope now **${meta.scope}** for **${meta.name}**.`, ephemeral: true });
    } else if (sub === 'list') {
      const shared = await profiles.listServerShared(guildId);
      await ix.reply({
        content: shared.length
          ? shared.map(p => `• <@${p.ownerId}> — **${p.name}** [${(p.skins || [p.skin]).join(', ')}] (${p.ratingCount} ratings${p.hasPicture ? ', picture' : ''})`).join('\n')
          : 'No profiles shared with this server yet. Yours: /profile share scope:server',
        ephemeral: true,
      });
    } else if (sub === 'key') {
      const signing = ix.options.getString('signing-key');
      const recipient = ix.options.getString('recipient-key');
      if (!signing && !recipient) throw new Error('give signing-key and/or recipient-key — copy them from Edit profile in the app');
      await offers.setKeys(guildId, ix.user.id, {
        signingPub: signing ? parseKeyCode(signing) : null,
        recipientPub: recipient ? parseKeyCode(recipient) : null,
      });
      await ix.reply({
        content: 'Device keys registered. ' +
          (signing ? 'Your signed QR profile offers can now be claimed here. ' : '') +
          (recipient ? 'Profiles offered to you will be sealed to your recipient key.' : ''),
        ephemeral: true,
      });
    } else if (sub === 'claim') {
      await ix.deferReply({ ephemeral: true });
      const offer = parseOfferToken(ix.options.getString('code'));
      const record = await profiles.findByProfileId(guildId, offer.profileId, offer.skin);
      if (!record) {
        const supplied0 = ix.options.getString('key');
        const recipientPub0 = offer.recipientPub || (supplied0 ? parseKeyCode(supplied0) : null);
        if (!recipientPub0) throw new Error('add key:<your recipient key code from Edit profile> so it seals to you');
        const got = await mailbox({ action: 'claim', code: ix.options.getString('code'), recipientPub: recipientPub0, discordUserId: ix.user.id });
        return ix.editReply({
          content: `**${got.name}** (${got.skin}) — sealed to your key; only your device can open it. Save the file, then in the app: + → Scan / Import → choose it.`,
          files: [new AttachmentBuilder(Buffer.from(JSON.stringify(got.sealed), 'utf8'), { name: 'sealed-profile.capadesio' })],
        });
      }
      if (offer.ownerDiscordId && String(offer.ownerDiscordId) !== String(record.ownerId)) {
        throw new Error('that offer does not match the stored profile owner — nothing shared');
      }
      const ownerKeys = await offers.keysFor(guildId, record.ownerId);
      if (!ownerKeys?.signingPub || pubFingerprint(ownerKeys.signingPub) !== pubFingerprint(offer.ownerPub)) {
        throw new Error('the profile owner has not registered this signing key with Sentinel (/profile key) — nothing shared');
      }
      let recipientPub = offer.recipientPub || null;
      const supplied = ix.options.getString('key');
      if (recipientPub && supplied && pubFingerprint(parseKeyCode(supplied)) !== pubFingerprint(recipientPub)) {
        throw new Error('this offer is sealed to a named recipient key — only that person can claim it');
      }
      if (!recipientPub) {
        if (!supplied) throw new Error('bearer offer: add key:<your recipient key code from Edit profile> so it seals to you');
        recipientPub = parseKeyCode(supplied);
      }
      if (!offer.reusable) await offers.claimNonce(guildId, offer.nonce, offer.exp);
      await profiles.recordClaim(guildId, record.ownerId,
        { userId: ix.user.id, via: 'qr-claim', label: offer.label || '' });
      const sealed = sealProfile(record.profileBuf, recipientPub, { skin: offer.skin, name: record.name });
      const claimEmbed = profileEmbed(record,
        `${offer.skin} — sealed to your recipient key; only your device can open it. Save the file, then in the app: + → Scan / Import → choose it.`);
      await ix.editReply({
        content: '', embeds: claimEmbed.embeds,
        files: [new AttachmentBuilder(sealed, { name: 'sealed-profile.capadesio' }),
          ...(claimEmbed.avatarFile ? [claimEmbed.avatarFile] : [])],
      });
    } else if (sub === 'offer') {
      await ix.deferReply({ ephemeral: true });
      const target = ix.options.getUser('user');
      const record = await profiles.load(guildId, ix.user.id);
      if (!record) throw new Error('no profile stored yet — /profile share first');
      const skins = record.skins || [record.skin];
      const skin = (ix.options.getString('skin') || skins[0]).toLowerCase();
      if (/^sex/i.test(skin)) throw new Error('vanilla-law: Sex-map profiles are never offered on Discord');
      if (!skins.some(sk => sk === skin || sk.startsWith(skin))) throw new Error(`your stored profile has no ${skin} map (it has: ${skins.join(', ')})`);
      const targetKeys = await offers.keysFor(guildId, target.id);
      if (!targetKeys?.recipientPub) throw new Error('that member has not registered a recipient key yet — they copy it from Edit profile and run /profile key');
      const sealed = sealProfile(record.profileBuf, targetKeys.recipientPub, { skin, name: record.name });
      const offerEmbed = profileEmbed(record,
        `${skin} was offered to you in capades.io, sealed to your recipient key. Save the file, then in the app: + → Scan / Import → choose it.`);
      await target.send({
        content: '', embeds: offerEmbed.embeds,
        files: [new AttachmentBuilder(sealed, { name: 'sealed-profile.capadesio' }),
          ...(offerEmbed.avatarFile ? [offerEmbed.avatarFile] : [])],
      }).catch(() => { throw new Error('could not DM that member — they may have DMs closed'); });
      await profiles.recordClaim(guildId, ix.user.id, { userId: target.id, via: 'offer', label: skin });
      await ix.editReply(`Offered **${record.name}** (${skin}) to <@${target.id}>, sealed to their key.`);
    } else if (sub === 'keys') {
      await ix.deferReply({ ephemeral: true });
      const got = await mailbox({ action: 'key-index', discordUserId: ix.user.id });
      const lines = (got.keys || []).map(k =>
        `• **${k.label || k.keyId}** — ${k.mode}${k.reusable ? ', reusable' : ', one claim'} · ${k.skin}` +
        ` · ${k.revoked ? 'REVOKED' : k.exp && k.exp < Date.now() ? 'expired' : 'active'}` +
        ` · ${k.claims} claim${k.claims === 1 ? '' : 's'}` +
        (k.mode === 'temporary' && k.exp ? ` · expires ${new Date(k.exp).toLocaleString()}` : ''));
      await ix.editReply(lines.length
        ? `QR keys Sentinel tracks for you:\n${lines.join('\n')}\nMint, revoke, and un-revoke them in the app: Edit profile → Share via Sentinel → QR keys.`
        : 'No QR keys tracked for you yet — mint them in the app: Edit profile → Share via Sentinel → QR keys. (Bind your Discord user ID there so Sentinel can list yours.)');
    } else if (sub === 'claims') {
      await ix.deferReply({ ephemeral: true });
      const record = await profiles.load(guildId, ix.user.id);
      const local = (record?.claims || []).map(c =>
        `• ${new Date(c.at).toLocaleString()} — <@${c.userId}> via ${c.via}${c.label ? ` (${c.label})` : ''}`);
      let remote = [];
      try {
        const got = await mailbox({ action: 'claims-discord', discordUserId: ix.user.id });
        remote = (got.claims || []).map(c =>
          `• ${new Date(c.at).toLocaleString()} — ${c.discordUserId ? `<@${c.discordUserId}>` : c.recipientFp ? `device ${c.recipientFp}` : 'a device'} via ${c.via}${c.label ? ` (${c.label})` : ''} · ${c.skin}`);
      } catch { /* mailbox claims are additive */ }
      const lines = [...remote, ...local.reverse()];
      await ix.editReply(lines.length
        ? `Who got copies of your shared profile:\n${lines.slice(0, 50).join('\n')}`
        : 'Nobody has loaded a copy yet.');
    } else if (sub === 'revoke') {
      const gone = await profiles.remove(guildId, ix.user.id);
      await ix.reply({
        content: gone
          ? 'Revoked — Sentinel deleted its stored copy and will serve no more. Copies already loaded cannot be clawed back; a view-until window governs those. App-shared copies: revoke in Edit profile → Share via Sentinel.'
          : 'Nothing stored to revoke. App-shared copies: revoke in Edit profile → Share via Sentinel.',
        ephemeral: true,
      });
    } else if (sub === 'unrevoke') {
      const record = await profiles.load(guildId, ix.user.id).catch(() => null);
      if (record && record.scope !== 'server') {
        const meta = await profiles.setScope(guildId, ix.user.id, 'server');
        await ix.reply({ content: `Un-revoked — **${meta.name}** is shared with the server again.`, ephemeral: true });
      } else if (record) {
        await ix.reply({ content: 'Your stored profile is already shared with the server — nothing to un-revoke.', ephemeral: true });
      } else {
        await ix.reply({ content: 'No stored copy to un-revoke: revoking deleted it. Re-share with /profile share, or restore an app share in Edit profile → Share via Sentinel → Restore share (un-revoke). QR keys un-revoke there too, one by one.', ephemeral: true });
      }
    } else if (sub === 'delete') {
      const gone = await profiles.remove(guildId, ix.user.id);
      await ix.reply({ content: gone ? 'Stored profile and picture deleted.' : 'Nothing stored to delete.', ephemeral: true });
    }
  }

  return { mailbox, profileEmbed, download, profileCommand };
}
