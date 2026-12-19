# Private session cards and replies

Deploy the rebuilt room client and matching PHP endpoints together. Start a fresh room. Older devices cannot participate in the new private protocol. Update all phones before sending private words.

## Browser-only questions (no installation)

In Private word select one participant, type or paste the question and choose Ask privately. The recipient can answer inline. The reply goes to the original sender. No MCP connection, invitation, API token or extra software is required. This uses the existing pairwise room connection and trusts the initial room roster. Both parties need the updated room client.

This path supports text questions up to 1,000 characters. The room does not send questions or answers to an AI. For a hosted AI question the facilitator must transfer the text manually. Obtain permission before sharing anyone’s private response with a chat. The room relay still sees timing and addressing metadata.

## Optional automated AI facilitator setup

1. Use an MCP client that supports local stdio. Run one Node 22+ process per room with `node scripts/private-room-mcp.cjs` from the checkout. Pass a valid Capades OAuth access token with capades.write through the local process environment as CAPADES_MCP_TOKEN. Keep it out of prompts, logs and source control.
2. Use the local bind_room tool with the host's room code and binding secret. Select the local tools for private interactions. A hosted-only connector cannot provide this mode.
3. Have the recipient open session cards and privately give you the public invitation under Private AI connection. Use it for recipient_code. Start with a harmless card, then compare the verification code in the local result with the phone directly or scan its optional QR with a trusted reader. Stop on mismatch. Key changes require reconnecting and exchanging a new invitation.
4. Use interaction_events on the same local process and acknowledge after handling. Shut down the process when the session ends. Restarting loses the keys and request mappings.

## Boundaries

The recipient and local process generate ephemeral nonextractable Web Crypto P-256 keys. AES-GCM protects card bodies and replies, including direction, both public identities, card ID and revision. The relay sees routing, sizes, timing and lifecycle information. It never needs the decryption key. The recipient pins the first private sender. Public cards can carry a creator reply key, trusted as distributed by the service. For sensitive responses use a verified recipient card. Shared answers and public cards remain readable by the service.

The facilitator's AI client, provider and anyone with chat access can see material submitted to that chat. Use a trusted client and trusted application code. This does not encrypt voice, ordinary model prompts, or chat history. A compromised endpoint can read its own messages.

Closing the room clears server session state and invalidates access. Phones clear private card state on disconnect or when they detect expiry. The bridge drops session state on process exit or binding expiry. Earlier room closure blocks remote access immediately but does not push a memory wipe to an idle local process. Chat copies and screenshots can survive.

## Verification

Run `node --test tests/interaction-e2e.test.cjs tests/interaction-phone.test.cjs tests/private-word-channel.test.cjs` and `php tests/interaction-runtime.php`. Before rollout verify two real phones, the local stdio client, OAuth, code comparison, opt-in sharing, close and fresh reconnect with a new invitation.
