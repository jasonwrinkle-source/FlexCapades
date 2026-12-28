/* ================================================================
   10h46-sentinel-own-profile-prereg.js — Session room, Phase 3 seam
   (Own profile + preregistration facade, 2026-12-22 verbatim
   split batch.) Bodies live verbatim in 10h46a own-profile
   and 10h46b preregistration/identity. This facade keeps the
   original create(deps) surface and return object. Loaded
   after the submodules, before 10h in the bundle; required
   directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var UUID_RE = deps.UUID_RE;
        var agendaTopicIds = deps.agendaTopicIds;
        var clearSharedMember = deps.clearSharedMember;
        var cloneJson = deps.cloneJson;
        var exchangeProfileSync = deps.exchangeProfileSync;
        var flushCommentsToMcp = deps.flushCommentsToMcp;
        var flushGhostStatesToMcp = deps.flushGhostStatesToMcp;
        var foreignTopicRecord = deps.foreignTopicRecord;
        var forwardConfigToMcp = deps.forwardConfigToMcp;
        var forwardFloorToMcp = deps.forwardFloorToMcp;
        var forwardRatingStateToMcp = deps.forwardRatingStateToMcp;
        var homeProfilePid = deps.homeProfilePid;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isConsoleOnly = deps.isConsoleOnly;
        var joinProfileOptions = deps.joinProfileOptions;
        var loadSavedJoinProfile = deps.loadSavedJoinProfile;
        var mcpExpired = deps.mcpExpired;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var postJoin = deps.postJoin;
        var randId = deps.randId;
        var relayVoiceConsent = deps.relayVoiceConsent;
        var rememberJoinProfilePid = deps.rememberJoinProfilePid;
        var rememberedJoinProfilePid = deps.rememberedJoinProfilePid;
        var renderLive = deps.renderLive;
        var roomCapGate = deps.roomCapGate;
        var roomCode = deps.roomCode;
        var roomDisplayNameFor = deps.roomDisplayNameFor;
        var roomSkin = deps.roomSkin;
        var shareScopeAllows = deps.shareScopeAllows;
        var stagedEntryCapKey = deps.stagedEntryCapKey;
        var startMcpPolling = deps.startMcpPolling;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var syncPeers = deps.syncPeers;
        var syncRoomStore = deps.syncRoomStore;
        var thisDeviceEnrolled = deps.thisDeviceEnrolled;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;
        var updateMcpPanel = deps.updateMcpPanel;

    var _ownProfileModule = (typeof require === "function")
        ? require("./10h46a-sentinel-own-profile.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_OWN_PROFILE) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_OWN_PROFILE));
    var _preregistrationModule = (typeof require === "function")
        ? require("./10h46b-sentinel-preregistration.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_PREREGISTRATION) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_PREREGISTRATION));

        var _ownProfile = _ownProfileModule.create({ UUID_RE: UUID_RE, agendaTopicIds: agendaTopicIds, cloneJson: cloneJson, flushCommentsToMcp: flushCommentsToMcp, flushGhostStatesToMcp: flushGhostStatesToMcp, foreignTopicRecord: foreignTopicRecord, forwardConfigToMcp: forwardConfigToMcp, forwardFloorToMcp: forwardFloorToMcp, forwardRatingStateToMcp: forwardRatingStateToMcp, homeProfilePid: homeProfilePid, isBreakoutFacilitator: isBreakoutFacilitator, mcpExpired: mcpExpired, normalizeShareConsent: normalizeShareConsent, randId: randId, relayVoiceConsent: relayVoiceConsent, roomCode: roomCode, roomSkin: roomSkin, shareScopeAllows: shareScopeAllows, startMcpPolling: startMcpPolling, status: status, sxLocalStore: sxLocalStore, ui: ui, updateMcpPanel: updateMcpPanel });
        var ownProfileId = _ownProfile.ownProfileId,
            ownRatingRecord = _ownProfile.ownRatingRecord,
            ownAllRatings = _ownProfile.ownAllRatings,
            ownSharedRatings = _ownProfile.ownSharedRatings,
            profileUuidFor = _ownProfile.profileUuidFor,
            ownProfileIdentity = _ownProfile.ownProfileIdentity,
            isGenericRoomName = _ownProfile.isGenericRoomName,
            ensureAddressableRoomName = _ownProfile.ensureAddressableRoomName,
            ensureOwnRecordingProfile = _ownProfile.ensureOwnRecordingProfile,
            roomSeatStore = _ownProfile.roomSeatStore,
            seatIdFor = _ownProfile.seatIdFor,
            ACTIVE_ROOM_KEY = _ownProfile.ACTIVE_ROOM_KEY,
            persistActiveRoom = _ownProfile.persistActiveRoom,
            readActiveRoom = _ownProfile.readActiveRoom,
            clearActiveRoom = _ownProfile.clearActiveRoom,
            MCP_BIND_KEY = _ownProfile.MCP_BIND_KEY,
            persistMcpBinding = _ownProfile.persistMcpBinding,
            readMcpBinding = _ownProfile.readMcpBinding,
            clearMcpBinding = _ownProfile.clearMcpBinding,
            restoreMcpBinding = _ownProfile.restoreMcpBinding,
            memberLabel = _ownProfile.memberLabel,
            duplicateProfileSeats = _ownProfile.duplicateProfileSeats;
        var _preregistration = _preregistrationModule.create({ UUID_RE: UUID_RE, clearSharedMember: clearSharedMember, cloneJson: cloneJson, exchangeProfileSync: exchangeProfileSync, isConsoleOnly: isConsoleOnly, joinProfileOptions: joinProfileOptions, loadSavedJoinProfile: loadSavedJoinProfile, normalizeShareConsent: normalizeShareConsent, postJoin: postJoin, rememberJoinProfilePid: rememberJoinProfilePid, rememberedJoinProfilePid: rememberedJoinProfilePid, renderLive: renderLive, roomCapGate: roomCapGate, roomCode: roomCode, roomDisplayNameFor: roomDisplayNameFor, stagedEntryCapKey: stagedEntryCapKey, status: status, sxLocalStore: sxLocalStore, syncPeers: syncPeers, syncRoomStore: syncRoomStore, thisDeviceEnrolled: thisDeviceEnrolled, topicLabel: topicLabel, ui: ui, ownProfileIdentity: ownProfileIdentity, ensureOwnRecordingProfile: ensureOwnRecordingProfile });
        var PREREG_KEY = _preregistration.PREREG_KEY,
            normalizePreregistered = _preregistration.normalizePreregistered,
            loadPreregistered = _preregistration.loadPreregistered,
            savePreregistered = _preregistration.savePreregistered,
            roomCapRemovedKeys = _preregistration.roomCapRemovedKeys,
            markRoomCapRemoved = _preregistration.markRoomCapRemoved,
            loadPreregisteredForRoom = _preregistration.loadPreregisteredForRoom,
            adoptPreregisteredForRoom = _preregistration.adoptPreregisteredForRoom,
            publicExpectedGroup = _preregistration.publicExpectedGroup,
            preregisteredContributedTopics = _preregistration.preregisteredContributedTopics,
            defaultPreregBridge = _preregistration.defaultPreregBridge,
            matchPreregistration = _preregistration.matchPreregistration,
            preregisteredRosterText = _preregistration.preregisteredRosterText,
            consoleIdentity = _preregistration.consoleIdentity,
            syncOwnIdentity = _preregistration.syncOwnIdentity,
            setRatingParticipation = _preregistration.setRatingParticipation;

        return {
            ownProfileId: ownProfileId, ownRatingRecord: ownRatingRecord, ownAllRatings: ownAllRatings,
            ownSharedRatings: ownSharedRatings, profileUuidFor: profileUuidFor, ownProfileIdentity: ownProfileIdentity,
            isGenericRoomName: isGenericRoomName, ensureAddressableRoomName: ensureAddressableRoomName, ensureOwnRecordingProfile: ensureOwnRecordingProfile,
            roomSeatStore: roomSeatStore, seatIdFor: seatIdFor, ACTIVE_ROOM_KEY: ACTIVE_ROOM_KEY,
            persistActiveRoom: persistActiveRoom, readActiveRoom: readActiveRoom, clearActiveRoom: clearActiveRoom,
            MCP_BIND_KEY: MCP_BIND_KEY, persistMcpBinding: persistMcpBinding, readMcpBinding: readMcpBinding,
            clearMcpBinding: clearMcpBinding, restoreMcpBinding: restoreMcpBinding, memberLabel: memberLabel,
            duplicateProfileSeats: duplicateProfileSeats, PREREG_KEY: PREREG_KEY, normalizePreregistered: normalizePreregistered,
            loadPreregistered: loadPreregistered, savePreregistered: savePreregistered, roomCapRemovedKeys: roomCapRemovedKeys,
            markRoomCapRemoved: markRoomCapRemoved, loadPreregisteredForRoom: loadPreregisteredForRoom, adoptPreregisteredForRoom: adoptPreregisteredForRoom,
            publicExpectedGroup: publicExpectedGroup, preregisteredContributedTopics: preregisteredContributedTopics, defaultPreregBridge: defaultPreregBridge,
            matchPreregistration: matchPreregistration, preregisteredRosterText: preregisteredRosterText, consoleIdentity: consoleIdentity,
            syncOwnIdentity: syncOwnIdentity, setRatingParticipation: setRatingParticipation
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_OWN_PROFILE_PREREG = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_OWN_PROFILE_PREREG = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
