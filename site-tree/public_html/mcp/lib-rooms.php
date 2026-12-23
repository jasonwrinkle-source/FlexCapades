<?php
/* Capades MCP library seam: rooms / host phone capability endpoints.
   Room config, sync-state event ledgers, host actions,
   room create/bind/resolve and binding event recorders.
   Extracted verbatim from lib.php (Refactor Phase 2 slice D,
   2026-12-21) at the existing section seam; required by lib.php
   in original order — do not load directly. Shared core
   (constants, private dir/config, locked JSON store) stays in
   lib.php. No function signatures changed.

   Split verbatim 2026-12-22 (maintainability only, zero behavior
   change; voice-token precedent): the bodies that used to follow
   here now live in three declaration-only files beside this one,
   required below in their original order, so every function and
   the CAP_CONFIG_* consts are defined at exactly the point in
   lib.php's load sequence where they were defined before. */
declare(strict_types=1);

require_once __DIR__ . '/lib-rooms-setup.php';
require_once __DIR__ . '/lib-rooms-sync.php';
require_once __DIR__ . '/lib-rooms-host.php';
