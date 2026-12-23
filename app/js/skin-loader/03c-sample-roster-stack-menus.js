  function rebuildSampleMenu(samples) {
    /* Rebuild the archetypes and samples menus from the active skin's
       samples — two separate submenus (Jason, 2026-11-18): archetype
       entries go into #profileArchetypeMenu, sample entries
       (kind === "sample") ONLY into #profileSampleMenu, so the Samples
       menu never shows archetypes. Each menu IS its group now, so no
       in-menu headings. The Samples entry/submenu shows ONLY when the
       skin has samples (Jason, 2026-11-18 — Sexcapades, Adam/Eve, for
       now; there are no samples yet for other maps, so on vanilla
       skins the entry does not show). The rebuild runs per skin (boot
       and every skin switch), so each skin's Archetypes menu holds
       that skin's own archetypes (Sexcapades 18; vanilla skins 4–8
       each). The static HTML buttons are the Sexcapades set (the
       parse-time fallback); every skin-set rebuilds them. The click
       handler in 06d is delegated on each menu element and matches
       [data-sample-profile], and Ew() re-queries the buttons on every
       open, so rebuilt buttons behave exactly like the static ones.
       The <strong> is the archetype label (the profile's name IS its
       archetype) or the sample's name (Adam Peasant, Eve Vale — real
       people, not archetypes). An <img> is included only when the
       sample carries a photo (Adam/Eve only — archetypes have none;
       Mw() resolves null without one and the load skips photos). If
       #profileArchetypeMenu is absent (older HTML), fall back to the
       old single-menu layout with both labeled groups in
       #profileSampleMenu — and the Samples entry stays, since it is
       the only way to reach the archetypes there. */
    var menu = document.getElementById("profileSampleMenu");
    var archMenu = document.getElementById("profileArchetypeMenu");
    var sampleEntry = document.getElementById("loadSampleProfileChoice");
    if (!menu) return;
    menu.querySelectorAll(".sample-profile-choice, .sample-profile-item, .sample-menu-group").forEach(function (b) { b.remove(); });
    if (archMenu) archMenu.querySelectorAll(".sample-profile-choice, .sample-profile-item, .sample-menu-group").forEach(function (b) { b.remove(); });
    function hideSamplesEntry() {
      if (sampleEntry) { sampleEntry.hidden = true; sampleEntry.setAttribute("aria-expanded", "false"); }
      if (!menu.hidden) { menu.hidden = true; menu.classList.remove("is-submenu"); }
    }
    if (!samples || typeof samples !== "object") { if (archMenu) hideSamplesEntry(); return; }
    var archetypes = [], samplesList = [];
    Object.keys(samples).forEach(function (key) {
      var entry = samples[key];
      if (!entry || entry.legacyOnly || !entry.payload || !entry.payload.ratings) return;
      if (entry.kind === "sample") samplesList.push(key);
      else archetypes.push(key);
    });
    function addGroup(target, heading, keys) {
      if (!keys.length) return;
      if (heading) {
        var label = document.createElement("div");
        label.className = "sample-menu-group";
        label.textContent = heading;
        target.appendChild(label);
      }
      keys.forEach(function (key) {
        var entry = samples[key];
        var count = entry.count || Object.keys(entry.payload.ratings).length;
        var item = document.createElement("div");
        item.className = "sample-profile-item";
        var btn = document.createElement("button");
        btn.className = "sample-profile-choice";
        btn.type = "button";
        btn.setAttribute("role", "menuitem");
        btn.setAttribute("data-sample-profile", key);
        var isArchetype = entry.kind !== "sample";
        btn.setAttribute("data-sample-name", entry.name || key);
        btn.setAttribute("data-sample-count", String(count));
        btn.setAttribute("data-sample-skin", entry.skin || (entry.payload && entry.payload.skin) || currentSkinId());
        if (entry.photo || entry.emblem) {
          var img = document.createElement("img");
          img.alt = "";
          img.decoding = "async";
          img.loading = "lazy";
          img.src = entry.photo || entry.emblem;
          var yearBadge = emblemYearBadgeText(entry);
          if (yearBadge) {
            /* Palimpsest year badge (2026-11-28): the year as a small
               inset number on the shared emblem (the emblem file is
               shared across dated layers, so the year is drawn here). */
            var wrap = document.createElement("span");
            wrap.className = "sx-emblem-wrap";
            wrap.appendChild(img);
            var badge = document.createElement("span");
            badge.className = "sx-emblem-year-badge";
            badge.setAttribute("aria-hidden", "true");
            badge.textContent = yearBadge;
            wrap.appendChild(badge);
            btn.appendChild(wrap);
          } else {
            btn.appendChild(img);
          }
        }
        var strong = document.createElement("strong");
        strong.textContent = entry.name || key;
        btn.appendChild(strong);
        if (isArchetype) {
          /* Archetypes (2026-11-21, Jason): list just the name with the
             description contained in a hover tip (data-ui-tooltip).
             No inline topic count, no inline about paragraphs, no inline links. */
          if (entry.about) {
            btn.setAttribute("data-ui-tooltip", entry.about);
            btn.setAttribute("data-tooltip-name", entry.name || key);
            btn.setAttribute("data-tooltip-definition", entry.about);
            btn.setAttribute("data-tooltip-tap-first", "");
          }
        } else {
          var small = document.createElement("small");
          small.textContent = count + " rated topics";
          btn.appendChild(small);
          /* Samples (2026-11-22, Jason): the about rides in the same
             hover tip archetypes use, not an inline paragraph. */
          if (entry.about) {
            btn.setAttribute("data-ui-tooltip", entry.about);
            btn.setAttribute("data-tooltip-name", entry.name || key);
            btn.setAttribute("data-tooltip-definition", entry.about);
            btn.setAttribute("data-tooltip-tap-first", "");
          }
        }
        item.appendChild(btn);
        /* Local sample (2026-11-18): a Remove button under the load
           button, so a chapter roster doesn't accumulate junk. It sits
           OUTSIDE the load <button> (a button inside a button is
           invalid HTML) and carries its own data key; the click handler
           lives in 06d next to the sample loader, which also owns the
           toast. */
        if (entry.local) {
          var removeBtn = document.createElement("button");
          removeBtn.className = "sample-local-remove";
          removeBtn.type = "button";
          removeBtn.setAttribute("data-remove-local-sample", key);
          removeBtn.setAttribute("aria-label", "Remove " + (entry.name || key) + " from local samples");
          removeBtn.textContent = "Remove from samples";
          item.appendChild(removeBtn);
        }
        /* Abouts live in the hover tip for BOTH kinds now (samples joined
           archetypes 2026-11-22, Jason); only samples render inline links. */
        if (!isArchetype && entry.links && entry.links.length) {
          var links = document.createElement("div");
          links.className = "sample-profile-links";
          entry.links.forEach(function (l) {
            if (!l || !l.url) return;
            var a = document.createElement("a");
            a.href = l.url;
            a.textContent = l.label || l.url;
            a.target = "_blank";
            a.rel = "noopener";
            links.appendChild(a);
          });
          if (links.childNodes.length) item.appendChild(links);
        }
        target.appendChild(item);
      });
    }
    /* Roster entries (2026-11-22, Jason's ruling): each roster gets
       its OWN entry in the add menu, beside Archetypes and Samples —
       not a heading inside the Samples menu. A user carries at most a
       few rosters, so the main menu stays short, and each roster's
       submenu holds only its members. Membership comes from the
       roster tag on an entry, whether the entry is built into the
       skin (the Friday Knights ship as Questcapades' demo roster) or
       imported as a local pack; an imported member shadows a built-in
       of the same name in the same roster (the fresher copy wins).
       The menus are created here and wired through 06d's
       window.SX.SX_WIRE_SAMPLE_SUBMENU hook, so they behave exactly like the
       static submenus; without the hook (older bundle), rosters fall
       back to headed groups inside the Samples menu. */
    var plainSamples = [], rosterGroups = {}, rosterOrder = [], localRosterNames = {};
    samplesList.forEach(function (key) {
      var e = samples[key];
      if (e && e.rosterKey && e.local) {
        (localRosterNames[e.rosterKey] = localRosterNames[e.rosterKey] || {})[String(e.name || "").trim().toLowerCase()] = true;
      }
    });
    /* Palimpsest stacks (2026-11-22; kind-agnostic the same night,
       Jason's ruling that stacked entries are archetypes, not
       samples): an entry of EITHER kind may carry stack fields
       (stack / stackKey / date) marking it as one dated layer of a
       single profile across time — a party's platforms, a creed's
       documents. Stacked entries never render as flat rows: each
       stack collapses into ONE parent entry in the menu matching
       its members' kind (archetype stacks in the Archetypes menu,
       sample stacks in the Samples menu) at the position of its
       first layer within that kind's ordering; the parent opens a
       submenu of the layers in date order (see syncStackMenus).
       Stacks get NO add-menu entry of their own (Jason, 2026-11-22:
       they live only under Archetypes/Samples — the dual listing
       as loadStackChoice rows in the add menu was removed). A
       stack's kind is its first layer's kind — a stack's layers
       all share one. */
    var plainArchetypes = [];
    var stackGroups = {}, stackOrder = [], archStackOrder = [], sampleStackOrder = [];
    function stackKeyOf(e) { if (e && e.familyKey) return e.familyKey; return e && (e.stackKey || e.stack) ? String(e.stackKey || e.stack) : null; }
    function noteStack(key, e) {
      var sk = stackKeyOf(e);
      if (!sk) return false;
      if (!stackGroups[sk]) {
        stackGroups[sk] = { family: e.familyKey, samples: samples, name: e.family || e.stack || "Stack", keys: [], kind: e.kind === "sample" ? "sample" : "archetype" };
        stackOrder.push(sk);
        (stackGroups[sk].kind === "sample" ? sampleStackOrder : archStackOrder).push(sk);
      }
      stackGroups[sk].keys.push(key);
      return true;
    }
    samplesList.forEach(function (key) {
      var e = samples[key];
      if (e && e.rosterKey) {
        if (!e.local && localRosterNames[e.rosterKey] && localRosterNames[e.rosterKey][String(e.name || "").trim().toLowerCase()]) return;
        if (!rosterGroups[e.rosterKey]) { rosterGroups[e.rosterKey] = { name: e.roster || "Roster", keys: [] }; rosterOrder.push(e.rosterKey); }
        rosterGroups[e.rosterKey].keys.push(key);
      } else if (!noteStack(key, e)) plainSamples.push(key);
    });
    archetypes.forEach(function (key) {
      if (!noteStack(key, samples[key])) plainArchetypes.push(key);
    });
    stackOrder.forEach(function (sk) {
      stackGroups[sk].sorted = stackGroups[sk].keys.slice().sort(function (a, b) {
        var va = stackDateValue(samples[a]), vb = stackDateValue(samples[b]);
        return va < vb ? -1 : va > vb ? 1 : 0;
      });
    });
    var stackMenusOk = typeof window.SX.SX_WIRE_SAMPLE_SUBMENU === "function";
    /* Render one kind's menu with a stack parent interleaved at the
       position of each stack's first layer within that kind's
       ordering. Only used when that kind has stacks and the submenu
       hook is live; otherwise the flat path runs exactly as before
       (and syncStackMenus falls back to headed groups in the
       kind-appropriate menu, the roster fallback shape). */
    function renderKindMenu(target, keys, withHeadings, heading) {
      var renderedStacks = {};
      if (withHeadings && keys.some(function (k) { var e = samples[k]; return e && !e.rosterKey; })) {
        var label = document.createElement("div");
        label.className = "sample-menu-group";
        label.textContent = heading;
        target.appendChild(label);
      }
      keys.forEach(function (key) {
        var e = samples[key];
        if (!e || e.rosterKey) return;
        var sk = stackKeyOf(e);
        if (sk) {
          if (renderedStacks[sk]) return;
          renderedStacks[sk] = true;
          target.appendChild(ensureStackEls(sk, target).item);
        } else addGroup(target, null, [key]);
      });
    }
    if (archMenu) {
      if (archStackOrder.length && stackMenusOk) renderKindMenu(archMenu, archetypes, false, null);
      else addGroup(archMenu, null, plainArchetypes);
      if (sampleStackOrder.length && stackMenusOk) renderKindMenu(menu, samplesList, false, null);
      else addGroup(menu, null, plainSamples);
      /* The Samples entry hides when the skin has no sample-kind
         entries at all (Polis/Fores after the archetype ruling);
         with samples present, the previous rule stands — the entry
         shows only when the Samples menu has plain rows or stack
         parents of its own (roster-only skins keep it hidden, their
         rosters living in the add menu). */
      if (!samplesList.length) hideSamplesEntry();
      else if (!plainSamples.length && !sampleStackOrder.length) hideSamplesEntry();
      else if (sampleEntry) sampleEntry.hidden = false;
    } else {
      if (archStackOrder.length && stackMenusOk) renderKindMenu(menu, archetypes, true, "Archetypes");
      else addGroup(menu, "Archetypes", plainArchetypes);
      if (sampleStackOrder.length && stackMenusOk) renderKindMenu(menu, samplesList, true, "Samples");
      else addGroup(menu, "Samples", plainSamples);
      if (sampleEntry) sampleEntry.hidden = false;
    }
    syncRosterMenus(rosterGroups, rosterOrder, addGroup, menu);
    syncStackMenus(stackGroups, stackOrder, addGroup, menu, archMenu);
    ensureRosterAddActions();
  }

  /* Roster submenu elements, created by rebuildSampleMenu and kept in
     this registry across rebuilds (keyed by roster key). Vanished
     rosters (skin switch, roster replaced away) lose their elements. */
  var rosterMenuEls = {};
  function syncRosterMenus(rosterGroups, rosterOrder, addGroup, samplesMenu) {
    var addMenu = document.getElementById("profileAddMenu");
    var wire = (typeof window.SX.SX_WIRE_SAMPLE_SUBMENU === "function") ? window.SX.SX_WIRE_SAMPLE_SUBMENU : null;
    Object.keys(rosterMenuEls).forEach(function (rk) {
      if (!rosterGroups[rk]) {
        rosterMenuEls[rk].entry.remove();
        rosterMenuEls[rk].menu.remove();
        var reg = window.SX.SX_SAMPLE_SUBMENUS || [];
        var ix = reg.indexOf(rosterMenuEls[rk].menu);
        if (ix >= 0) reg.splice(ix, 1);
        delete rosterMenuEls[rk];
      }
    });
    if (!wire || !addMenu || !samplesMenu) {
      /* Fallback (older bundle): headed groups inside the Samples menu. */
      rosterOrder.forEach(function (rk) { addGroup(samplesMenu, rosterGroups[rk].name, rosterGroups[rk].keys); });
      return;
    }
    var savedChoice = document.getElementById("loadSavedProfileChoice");
    rosterOrder.forEach(function (rk) {
      var group = rosterGroups[rk];
      var els = rosterMenuEls[rk];
      if (!els) {
        var entry = document.createElement("button");
        entry.type = "button";
        entry.id = "loadRosterChoice-" + rk;
        entry.setAttribute("role", "menuitem");
        entry.setAttribute("aria-haspopup", "menu");
        entry.setAttribute("aria-expanded", "false");
        var rmenu = document.createElement("div");
        rmenu.id = "profileRosterMenu-" + rk;
        rmenu.className = "profile-add-menu profile-sample-menu";
        rmenu.setAttribute("role", "menu");
        rmenu.hidden = true;
        var back = document.createElement("button");
        back.type = "button";
        back.className = "sample-menu-back";
        back.setAttribute("role", "menuitem");
        back.textContent = "\u2039 Back";
        rmenu.appendChild(back);
        addMenu.insertBefore(entry, savedChoice || null);
        samplesMenu.parentElement.appendChild(rmenu);
        /* Register with 06d's close/refresh paths (Sw, Ew, Ow, Pw all
           consult window.SX.SX_SAMPLE_SUBMENUS); __sxTrigger lets Sw
           reset this entry's aria-expanded when it closes the menu. */
        rmenu.__sxTrigger = entry;
        (window.SX.SX_SAMPLE_SUBMENUS = window.SX.SX_SAMPLE_SUBMENUS || []).push(rmenu);
        wire(entry, rmenu, back);
        els = rosterMenuEls[rk] = { entry: entry, menu: rmenu };
      }
      els.entry.textContent = group.name + "\u2026";
      els.menu.setAttribute("aria-label", group.name);
      els.menu.querySelectorAll(".sample-profile-choice, .sample-profile-item, .sample-menu-group").forEach(function (b) { b.remove(); });
      addGroup(els.menu, null, group.keys);
    });
  }
  /* A layer's date sort value: numeric years ascending, "present"
     (the stack's current layer) always last. */
  function stackDateValue(entry) {
    var d = entry && entry.date != null ? String(entry.date).trim() : "";
    if (!d || d.toLowerCase() === "present") return Infinity;
    var n = parseFloat(d);
    return isNaN(n) ? Infinity : n;
  }

  /* Palimpsest year badge (2026-11-28): dated samples (dated layers
     of one archetype) share ONE emblem file, so the year is drawn by
     the app as a small inset number on top of the shared emblem.
     Returns the badge text or "" (no badge). A plain 4-digit year
     shows as 2 digits ("08", "12", "20"); a non-plain date (a range
     or longer string) shows its full text if it fits (up to 4
     characters). "present" and undated samples get no badge.
     Exposed on window so the map center and profile sheet (which
     live in the app bundle, a separate file) reuse the same rule. */
  function emblemYearBadgeText(entry) {
    var d = entry && entry.date != null ? String(entry.date).trim() : "";
    if (!d || d.toLowerCase() === "present") return "";
    if (/^\d{4}$/.test(d)) return d.slice(2);
    return d.length <= 4 ? d : "";
  }
  if (typeof window !== "undefined") window.SX.SX_EMBLEM_YEAR_TEXT = emblemYearBadgeText;


  /* Stack submenu elements, created by rebuildSampleMenu and kept
     in this registry across rebuilds (keyed by stack key) — the
     rosterMenuEls pattern. Each stack owns ONE submenu, opened from
     its parent row inside its kind's menu (Archetypes or Samples);
     stacks have no add-menu entry (Jason, 2026-11-22: they live
     only under Archetypes/Samples). The submenu is wired through
     06d's window.SX.SX_WIRE_SAMPLE_SUBMENU hook and registered on
     window.SX.SX_SAMPLE_SUBMENUS, so every close/refresh path in 06d
     (Sw, Ew, Ow, Pw) treats it exactly like the roster submenus —
     the 2026-11-22 roster dismiss fix applies to it by
     construction. */
  // A family is navigation only. Identity, dates and scoring stay branch-specific.
  function renderFamily(parent, group, addGroup, samples) {
    var branches = new Map();
    group.sorted.forEach(function (key) {
      var e = samples[key];
      if (!branches.has(e.stackKey)) branches.set(e.stackKey, []);
      branches.get(e.stackKey).push(key);
    });
    var box = document.createElement("div");
    box.className = "sample-profile-item";
    box.style.display = "block";
    var roots = document.createElement("p");
    roots.textContent = samples[group.sorted[0]].familyAbout;
    roots.style.cssText = "white-space:normal;line-height:1.4;padding:0 .75rem";
    box.appendChild(roots);
    Array.from(branches.values()).sort(function (a,b) {
      return samples[a[0]].stack.localeCompare(samples[b[0]].stack);
    }).forEach(function (keys) {
      var details = document.createElement("details");
      var summary = document.createElement("summary");
      summary.style.cssText = "padding:.7rem;cursor:pointer;font-weight:600;white-space:normal";
      summary.textContent = samples[keys[0]].stack;
      details.appendChild(summary);
      if (keys.length > 1 && typeof window.SX.SX_LOAD_SAMPLES === "function") {
        var compare = document.createElement("button");
        compare.type = "button";
        compare.className = "sample-profile-choice sample-branch-load-all";
        compare.textContent = "Load this history (" + keys.length + " profiles)";
        compare.setAttribute("aria-label", "Load " + summary.textContent + " history, oldest first");
        compare.addEventListener("click", async function () {
          compare.disabled = true;
          try {
            await window.SX.SX_LOAD_SAMPLES(parent, keys.slice());
          } finally {
            compare.disabled = false;
          }
        });
        details.appendChild(compare);
      }
      keys.forEach(function (key) {
        var history = document.createElement("p");
        history.style.cssText = roots.style.cssText;
        history.textContent = samples[key].history;
        details.appendChild(history);
        addGroup(details, null, [key]);
      });
      box.appendChild(details);
    });
    parent.appendChild(box);
  }

  var stackMenuEls = {};
  function ensureStackEls(sk, samplesMenu) {
    var els = stackMenuEls[sk];
    if (els) return els;
    var wire = (typeof window.SX.SX_WIRE_SAMPLE_SUBMENU === "function") ? window.SX.SX_WIRE_SAMPLE_SUBMENU : null;
    var item = document.createElement("div");
    item.className = "sample-profile-item";
    var subEntry = document.createElement("button");
    subEntry.type = "button";
    /* NOT .sample-profile-choice: rebuildSampleMenu's cleanup
       removes every matching element in the Samples menu one by
       one, which would strip this button out of its (also removed,
       then re-appended) wrapper item. With only .sample-stack-choice
       (styled like a sample choice in app.css), the wrapper alone
       matches, leaves intact, and is re-appended with the button
       still inside. */
    subEntry.className = "sample-stack-choice";
    subEntry.setAttribute("role", "menuitem");
    subEntry.setAttribute("aria-haspopup", "menu");
    subEntry.setAttribute("aria-expanded", "false");
    var subStrong = document.createElement("strong");
    var subSmall = document.createElement("small");
    subEntry.appendChild(subStrong);
    subEntry.appendChild(subSmall);
    item.appendChild(subEntry);
    var subMenu = document.createElement("div");
    subMenu.id = "profileStackMenu-" + sk;
    subMenu.className = "profile-add-menu profile-sample-menu";
    subMenu.setAttribute("role", "menu");
    subMenu.hidden = true;
    var back = document.createElement("button");
    back.type = "button";
    back.className = "sample-menu-back";
    back.setAttribute("role", "menuitem");
    back.textContent = "\u2039 Back";
    subMenu.appendChild(back);
    if (samplesMenu && samplesMenu.parentElement) {
      samplesMenu.parentElement.appendChild(subMenu);
    }
    /* Register with 06d's close/refresh paths; __sxTrigger lets Sw
       reset the parent row's aria-expanded when it closes the menu. */
    subMenu.__sxTrigger = subEntry;
    (window.SX.SX_SAMPLE_SUBMENUS = window.SX.SX_SAMPLE_SUBMENUS || []).push(subMenu);
    if (wire) wire(subEntry, subMenu, back);
    els = stackMenuEls[sk] = { item: item, subEntry: subEntry, subStrong: subStrong, subSmall: subSmall, subMenu: subMenu };
    return els;
  }

  function syncStackMenus(stackGroups, stackOrder, addGroup, samplesMenu, archMenu) {
    var wire = (typeof window.SX.SX_WIRE_SAMPLE_SUBMENU === "function") ? window.SX.SX_WIRE_SAMPLE_SUBMENU : null;
    Object.keys(stackMenuEls).forEach(function (sk) {
      if (!stackGroups[sk]) {
        var els = stackMenuEls[sk];
        els.item.remove();
        els.subMenu.remove();
        var reg = window.SX.SX_SAMPLE_SUBMENUS || [];
        [els.subMenu].forEach(function (m) {
          var ix = reg.indexOf(m);
          if (ix >= 0) reg.splice(ix, 1);
        });
        delete stackMenuEls[sk];
      }
    });
    if (!wire || !samplesMenu) {
      /* Fallback (no submenu hook): headed groups of layers, in
         date order, inside the menu matching each stack's kind —
         the Samples menu for sample stacks, the Archetypes menu
         for archetype stacks (the Samples menu again when the
         shell has no separate Archetypes menu). */
      stackOrder.forEach(function (sk) {
        var g = stackGroups[sk];
        if (g.family) return renderFamily(archMenu || samplesMenu, g, addGroup, g.samples);
        addGroup(g.kind === "sample" ? samplesMenu : (archMenu || samplesMenu), g.name, g.sorted);
      });
      return;
    }
    stackOrder.forEach(function (sk) {
      var group = stackGroups[sk];
      var els = ensureStackEls(sk, samplesMenu);
      els.subStrong.textContent = group.name;
      els.subSmall.textContent = group.family ? "Branches and history" : group.sorted.length + " dated layers";
      [els.subMenu].forEach(function (m) {
        m.setAttribute("aria-label", group.name);
        m.querySelectorAll(".sample-profile-choice, .sample-profile-item, .sample-menu-group").forEach(function (b) { b.remove(); });
        if (group.family) return renderFamily(m, group, addGroup, group.samples);
        addGroup(m, null, group.sorted);
        /* Load whole stack: every layer as its own profile tab, in
           date order, through the same sample-load path a layer
           click uses (06d's window.SX.SX_LOAD_SAMPLES hook, which runs the
           menu-click loader once per layer, in order). */
        var item = document.createElement("div");
        item.className = "sample-profile-item";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sample-profile-choice sample-stack-load-all";
        btn.setAttribute("role", "menuitem");
        var strong = document.createElement("strong");
        strong.textContent = "Load whole stack";
        var small = document.createElement("small");
        small.textContent = group.sorted.length + " layers \u00b7 oldest first";
        btn.appendChild(strong);
        btn.appendChild(small);
        btn.addEventListener("click", function () {
          if (typeof window.SX.SX_LOAD_SAMPLES === "function") window.SX.SX_LOAD_SAMPLES(m, group.sorted);
          else group.sorted.forEach(function (k) {
            var b = m.querySelector('[data-sample-profile="' + k + '"]');
            if (b && !b.disabled) b.click();
          });
        });
        item.appendChild(btn);
        m.appendChild(item);
      });
    });
  }

  /* Export/Import roster pack live in the add menu itself (2026-11-22):
     they add profiles, they are reachable even on a map whose Samples
     entry is hidden, and they never need a submenu. Created once. */
  function ensureRosterAddActions() {
    var addMenu = document.getElementById("profileAddMenu");
    /* Registration window (item 44): the buy/status button lives in
       the freemium module; ensure it here so it survives menu rebuilds. */
    if (typeof window.SX.SX_ROSTER_FREEMIUM === "object" && typeof window.SX.SX_ROSTER_FREEMIUM.ensureBuyButton === "function") window.SX.SX_ROSTER_FREEMIUM.ensureBuyButton();
    if (!addMenu || document.getElementById("exportRosterChoice")) return;
    /* Create a roster from all loaded profiles (2026-11-27, Jason):
       one action instead of the per-profile About flow. The builder
       lives in 06d (it needs the loaded-profile tables), exposed as
       window.sxCreateRosterFromLoaded; the guard covers an older
       bundle where it does not exist yet. */
    [["exportRosterChoice", "Export roster pack", exportRosterPack], ["importRosterChoice", "Import roster pack", pickRosterFile], ["createRosterFromLoadedChoice", "Create roster from loaded profiles", function () {
      if (typeof window.sxCreateRosterFromLoaded === "function") window.sxCreateRosterFromLoaded();
      else rosterToast("Creating a roster from loaded profiles is not available right now — reload and try again.");
    }]].forEach(function (spec) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = spec[0];
      btn.setAttribute("role", "menuitem");
      btn.textContent = spec[1];
      btn.addEventListener("click", spec[2]);
      addMenu.appendChild(btn);
    });
  }

  /* Brand text comes in two forms (Jason's ruling, 2026-11-23): the
     full dotted domain ("Sex.Capades.IO") and a compact form — the
     skin's short name plus "*" standing in for "capades" ("Sex*",
     "Polis*") — for narrow headers. Title-bar brand buttons carry
     both forms in .sx-brand-full / .sx-brand-compact spans and the
     CSS width swap picks which one shows, so a resize needs no
     re-render; this only keeps both spans' text current. A brand
     element without the spans (the About copy's inline span, the
     gate's own span) still gets the full name as plain text. */
  function applyBrandText(el, full, compact) {
    var f = el.querySelector(".sx-brand-full");
    var c = el.querySelector(".sx-brand-compact");
    if (f || c) {
      if (f) f.textContent = full;
      if (c) c.textContent = compact;
    } else {
      el.textContent = full;
    }
  }

  function setBrand(skinId, displayName) {
    var prefix = skinPrefixFor(skinId);
    var cap = prefix ? (prefix.charAt(0).toUpperCase() + prefix.slice(1)) : "";
    var dotted = cap ? (cap + ".Capades.IO") : "Sex.Capades.IO";
    var compact = cap ? (cap + "*") : "*";
    var name = dotted;
    var brand = dotted;
    document.title = dotted + (skinId === "sexcapades" ? "" : " — " + (displayName || skinId));
    var btn = document.getElementById("openAppAbout");
    if (btn) applyBrandText(btn, name, compact);
    var about = document.getElementById("appAboutTitle");
    if (about) {
      about.textContent = "";
      about.appendChild(document.createTextNode("About "));
      var nameSpan = document.createElement("span");
      nameSpan.className = "sx-about-name";
      nameSpan.textContent = name;
      about.appendChild(nameSpan);
    }
    var closeAbout = document.getElementById("closeAppAbout");
    if (closeAbout) closeAbout.setAttribute("aria-label", "Close About " + name);
    document.querySelectorAll(".sx-brand").forEach(function (b) { applyBrandText(b, name, compact); });
    document.querySelectorAll(".sx-tally-brand").forEach(function (b) { b.textContent = brand; });
  }

