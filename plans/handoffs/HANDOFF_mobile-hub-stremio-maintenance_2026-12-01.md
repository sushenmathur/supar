# Mobile Hub dashboard upkeep and Stremio fork docs: all requests done, master in sync

**Date:** 2026-12-01
**Status:** COMPLETED (nothing in progress; a few optional offers are waiting on the user)
**Ticket(s):** none (personal Home Assistant work)
**Epic:** Sushen's Home Assistant `mobile-hub` dashboard and the `hacs-stremio` fork
**Chain:** `standalone-8f9e1c58` seq `1`
**Parent:** `none — first in chain`
**Prior chain:** none — first in chain
**Environment:** Claude Code @ `sushenmathur/supar` / branch `claude/practical-lamport-spo3cv` (cloud container)

---

## Reference Documents

- `dashboards/mobile-hub.yaml`: **the master**. Byte-identical copy in `dashboards/mobile-hub-full.yaml` (5,524 lines each). Always keep both in step with `cp`.
- `docs/stremio-integration-changes.md`: fork releases v0.5.46.1 to .9 and upstream PRs #27 to #29 (written last this session).
- `docs/upstream-prs.md`: the full PR descriptions for tamaygz/hacs-stremio#27, #28 and #29.
- `docs/announce-button-mobile-hub.md`: the user's Announce problem report (root cause: script field defaults aren't applied to service calls).
- `docs/sushen-iphone-ping.md`: the iCloud3 ping/lost-phone fix report.
- `dashboards/wall-hub-backup.yaml`: the user's wall dashboard (`dashboard-hub`) backup. It still uses Tesla Fleet sensors for Bluey.
- `mockups/door-status-options.html`: published artifact https://claude.ai/artifact/8XdayWjiCSu4GnyEuKifZE (Security card door-count states).
- Uploaded file (needs re-attaching if wanted): `9eb648f6-announce-button-mobile-hub.md`. Its content is already saved as `docs/announce-button-mobile-hub.md`.

## The Goal

Keep Sushen's mobile Home Assistant dashboard (`mobile-hub`) correct and in sync with what is live in HA, and make the changes the user asks for in a compact "bento" card style. The repo file is the master. The user edits in HA's UI too, so every change must start from the user's latest pasted YAML, never from an older repo copy. Alongside that, the user runs a fork of the Stremio HACS integration (`sushenmathur/hacs-stremio`) and raised three PRs upstream. The last request was a markdown record of all the fork changes and those PRs.

## Where We Are

- Branch `claude/practical-lamport-spo3cv` has 78 commits. Head `0524c7f` is pushed. Working tree clean apart from this handoff.
- `dashboards/mobile-hub.yaml` = `mobile-hub-full.yaml`. Starts with a 7-line comment header ("Mobile Hub - FULL raw configuration…"), then the user's HA-formatted YAML (`button_card_templates:` first).
- **Quick actions card:** Good Night, Morning, Announce, Call Paro, Quiet hour (two conditional b_act buttons). `triggers_update: input_boolean.quiet_hour`.
- **Quiet hour:** a warning pop-up: "All speaker announcements will be suppressed while quiet hour is on." OK turns it on; Cancel closes the pop-up. Built with conditional cards, not a JS `tap_action`.
- **Announce:** `fire-dom-event` → `browser_mod.sequence`. It clears `input_text.announce_message`, then opens a pop-up with `input_select.announce_speaker`, `input_text.announce_message` and `input_number.announce_volume`. Cancel = `fire-dom-event` `browser_mod.close_popup`. Announce = `fire-dom-event` sequence [`script.announce_from_helpers`, `browser_mod.close_popup`].
- **Outside card:** height 268px. Inside label in an inline-flex span with an orange icon. Weather icon (`wx` custom field) absolute top 40px, right 16px. Room list uses `sensor.bedroom_roomtemp_temperature`.
- **Security card:** height 140px. Counts open doors (garage excluded): `binary_sensor.front_door_contact`, `crimsafe_door_contact`, `side_door_contact`, `laundrydoorsensor_contact`, `binary_sensor.patio_door`. Uses `cover.garage_door_v2` and `input_boolean.front_door` for the heading and tint. Heading: "N doors open" > "Garage open" > "All closed". No pill. A `tiles` horizontal-stack of b_sec Garage/Front/Alarm buttons works on its own; the rest of the card opens `#security`.
- **Lights card:** the count skips `light.browser*`, `light.kitchen_tab_screen` and `light.supar_kitchen_tab_screen`.
- **All Lights pop-up:** `light.media_tv_led` ("Media TV LED", `mdi:led-strip-variant`, b_sq_light) after Media Downlights in Living & Kitchen. `switch.festive_lights` ("Festive Light", `mdi:string-lights`) in Garage & Outdoor.
- **Bluey (Tesla):** 46 references to TeslaMate entities (`sensor.sonic_*`, `binary_sensor.sonic_*`, `device_tracker.tesla`). 0 references to the old `bluey_battery`/`bluey_range`. Controls stay on Tesla Fleet.
- **Devices view:** Sushen Ping uses `device: 53d7d04e7b0b692b4f7ed3bfaf346cf7` (line ~4016). Paro uses `1ff71fcd1fb9dfa21717952630c8f773`. Bedroom TV Remote row plus `#bedroom-tv-remote` pop-up (IR via `remote.rm_mini_3`).
- **Media view:** homeii-music-flow (user's settings), the Stremio launcher button-card, and pop-ups `#stremio-continue`, `#stremio-browse`, `#stremio-library`. Navbar Media icon `mdi:multimedia`.
- **HVAC/Climate view:**
  - b_round_temp tiles. Bedroom uses `sensor.bedroom_roomtemp_temperature` everywhere (header average included). The old `bedroom_temperature_temperature` is gone.
  - AC Off Timer card (line ~5191) is a b_bento: entity `timer.ac_off_living`, label "AC off timer", `mdi:timer-sand`, blue tint `#4c8dff` when any of the four timers is active.
  - The pop-up's "Running timers" list shows only active/paused timers, and is hidden when none are running.
- **Stremio doc:** `docs/stremio-integration-changes.md` committed (`0524c7f`), pushed and sent to the user. The final chat summary was given.
- **Fork clone gone:** `/home/user/hacs-stremio` no longer exists (the container restarted). Re-clone it if fork work is needed (see Quick Start).

## What We Tried (Chronological)

1. **Quiet hour warning pop-up, v1:** JS `tap_action` on a nested button that opened a browser_mod pop-up. → **Failed: the pop-up looped.** A parent custom:button-card evaluates `[[[ ]]]` in nested custom_fields cards in its own context and re-runs JS actions on each render. **Fix (`5398ee6`):** two conditional cards (off-state button opens the warning, on-state button turns it off), no JS.
2. **Security tiles as buttons:** the whole card opened the Bubble pop-up. Made a `tiles` custom field with three b_sec buttons that have their own tap actions (`c4fc92b`). Worked.
3. **Full-file rewrites lost the user's UI edits:** the Inside label colour and alignment, the weather icon, the Stremio card, and the TeslaMate sensors were each wiped at least once by a full-file paste built from an old repo copy. → Each was rebuilt (`e98da1b`, `8a1bfe6`, `29ff0b7`). **The process changed:** ask for or use the user's current paste as master before editing.
4. **Door status, Option A:** mockups first (`f25da77`, `f6df535`, `8127b68`). User chose Option A, garage excluded, "All closed". Built with a count pill (`244c079`). → **Failed visually:** the pill duplicated the info and misaligned the label. **Fix (`33b6f41`):** removed the pill, dropped the lbl override and `justify-self: stretch`, moved the tint to variables, height to 140px.
5. **Stremio card missing on the Media page:** restored the launcher and pop-ups (`8a1bfe6`). The user then pasted their own media view YAML (`c7e9d6c` sync).
6. **TeslaMate mapping:** the user showed the TeslaMate entity list. Mapped sensors confidently, kept controls on Fleet (`dfde8af`, re-applied after sync in `29ff0b7`).
7. **Announce:** the user's own report showed `script.say_tts_message` failed because field defaults aren't applied to service calls. Synced their live fix (`dbbf316`). → **Cancel didn't close the pop-up:** `perform-action browser_mod.close_popup` has no `browser_id`, so it doesn't reach the phone. **Fix (`501ccb4`):** `fire-dom-event` with `browser_mod: {service: ...}` for both buttons.
8. **AC Off Timer bento:** a YAML load of a fragment failed. **Fix:** load the full document to find the card, then text-splice a `yaml.dump` of the new card (`1199788`). The pop-up list was then made conditional (`72af165`).
9. **Session restart:** the local branch came up on an unrelated history. Fixed with `git checkout -B claude/practical-lamport-spo3cv origin/claude/practical-lamport-spo3cv`.
10. **Announce sync first replaced nothing:** the pasted report held the old YAML first. Fixed by splitting on the `fire-dom-event` block.
11. **Stremio doc:** read the fork log, tags and `pr/*` branches. Read upstream PR heads with `git ls-remote https://github.com/tamaygz/hacs-stremio 'refs/pull/2*/head'`, because upstream isn't in session scope and its PR pages can't be read here.

## Key Decisions

- **The repo copy is master, but the user's paste always wins.** Rejected: editing the repo copy and handing back a full file without syncing first. That approach caused all the lost-edit regressions.
- **Conditional cards over JS actions in nested button-cards.** Rejected: JS `tap_action` (it loops).
- **`fire-dom-event` for all browser_mod pop-up and close calls.** Rejected: `perform-action browser_mod.*` (runs server side with no browser_id).
- **Door count excludes the garage;** garage shows on its own tile and in the heading only when no door is open. Rejected: a count pill (duplicate info, misaligned label).
- **TeslaMate for sensors, Fleet for controls** (the user's instruction). Rejected: moving everything to TeslaMate (it has no controls).
- **AC timer pop-up hides idle timers** with an `or` conditional around the entities card and conditional rows. Paused timers still show (offered to hide them; no answer).
- **Stremio doc says PR state is unknown** rather than guessing. Upstream `master` at `7d8d3e7` proves they're unmerged, but open/closed state and review comments couldn't be read.

## Evidence & Data

### Recent commit log (this session, newest first)

| Hash | Change |
|---|---|
| `0524c7f` | Docs: Stremio fork changes (v0.5.46.1 to .9) and upstream PRs #27 to #29 |
| `30719be` | Lights: leave kitchen tab screens out of the count; add Media TV LED |
| `72af165` | AC off timer pop-up: list only running or paused timers |
| `1199788` | Climate: AC off timer as bento; bedroom roomtemp sensor everywhere |
| `a9f4263` | Sync with live dashboard (AC Off Timer card, Bedroom tile sensor) |
| `501ccb4` | Announce pop-up: Cancel and Announce close on this device (fire-dom-event) |
| `edee243` | Devices: Sushen iPhone Ping uses the iCloud3 tracker ID |
| `a8d78b2` | Docs: Announce button problem report |
| `dbbf316` | Quick actions Announce: sync live fix |
| `29ff0b7` | Bluey: re-apply TeslaMate sensors on synced master |
| `6d877b0` | Sync with live dashboard (user's current master) |
| `0da6117` | All Lights: add Festive Lights switch |
| `dfde8af` | Bluey: TeslaMate sensors, Fleet controls |
| `42710a9` | Save wall dashboard backup |
| `c7e9d6c` | Sync Media view with live dashboard |
| `8a1bfe6` | Media view: restore Stremio launcher and pop-ups |
| `33b6f41` | Security card: drop pill, restore label layout |
| `244c079` | Security card: count open doors (garage excluded) |
| `e98da1b` | Outside card: Inside label colour/alignment, weather icon |
| `c4fc92b` | Security card: Garage, Front, Alarm tiles tappable |
| `5398ee6` | Quiet hour: conditional buttons instead of JS |
| `34b235f` | Quiet hour: warning pop-up |

### Earlier work on the same branch (before this session's requests)

| Hash | Change |
|---|---|
| `029c56e` | Sync mobile-hub with live dashboard (Cameras view door sensors) |
| `66d7e25` | Quiet hour button: read the helper by name (nested card templates) |
| `b38bffc` | Home quick actions: Quiet hour toggle (amber silent bell when on) |
| `9f993d6` | PR 3 description: comparison with upstream #23 |
| `9a45405` | Upstream PR plan and descriptions for hacs-stremio |
| `d17ec37` | Media pop-ups: full-width auto-height Stremio cards; navbar Media icon |
| `7e49b03` | Full Media view with Stremio launcher and pop-ups |
| `5b4a95c` | Stremio launcher: episode and where playback stopped |
| `435bbc9` | Stremio Option C, LG open-Stremio script, fork 0.5.46.2 patches |
| `0b6b12f` | Bedroom TV pop-up: Exit and channel up/down IR buttons |
| `9a0ee00` | Devices: Bedroom TV remote card and IR pop-up via `remote.rm_mini_3` |
| `14239c2` | People avatars: car/walking badge from iPhone activity sensors |
| `283f7e2` | Camera tiles: snapshot entity as card entity |
| `2f3c383` | Media pop-up: TV power runs `script.media_tv_power`; webOS turn-on automation |

### Range sensor in use

`sensor.sonic_range_rated` is read at master lines ~1371, ~1403 (triggers) and ~2281.

### TeslaMate ↔ Fleet mapping (Bluey / device "Sonic")

| Purpose | Entity now used | Source |
|---|---|---|
| Battery % | `sensor.sonic_battery` | TeslaMate |
| Range | `sensor.sonic_range_rated` | TeslaMate (ideal range also exists, unconfirmed choice) |
| Charger power | `sensor.sonic_charger_power` | TeslaMate (assumed kW, unverified) |
| Plugged in | `binary_sensor.sonic_plug` | TeslaMate |
| Charging | `binary_sensor.sonic_charging` | TeslaMate |
| Gear | `sensor.sonic_shift_state` | TeslaMate |
| Location | `device_tracker.tesla` | TeslaMate |
| Cabin temp | `sensor.sonic_temperature_inside` | TeslaMate |
| Time to full | `sensor.sonic_charging_time_remaining` | TeslaMate (assumed hours, unverified) |
| Charge switch | `switch.bluey_charge` | Fleet |
| Lock | `lock.bluey_lock` | Fleet |
| Trunk/frunk/port | `cover.bluey_trunk`, `cover.bluey_frunk`, `cover.bluey_charge_port_door` | Fleet |
| Climate | `climate.bluey_climate` | Fleet |
| Limit / amps | `number.bluey_charge_limit`, `number.bluey_charge_current` | Fleet |
| Range toggle | `input_boolean.bluey_show_range` | helper |

### Stremio fork facts (from `docs/stremio-integration-changes.md`)

| Item | Value |
|---|---|
| Fork base | upstream `master` v0.5.46 `7d8d3e7` |
| Fork `master` | v0.5.46.9 `43a9f3a` |
| Fork tags | v0.5.46.1, .3, .4, .6, .7, .8, .9 |
| #27 `pr/vlc-handover` | head `03e8e31` (`90f8f79`, `03e8e31`) |
| #28 `pr/handover-hardening` | head `1245326` (+`f6efe72`, `9ef84b6`, `1245326`) |
| #29 `pr/continue-watching-sync` | head `3014bcf` (+`74e38a6`, `f32691c`, `c40faf5`, `ea90ccb`, `466a02d`, `66a4081`, `3014bcf`) |
| Overlap | #29 overlaps upstream tamaygz/hacs-stremio#23 (progress sync) |
| Merged? | No. Upstream `master` still `7d8d3e7` |

### Lights count template (live in master)

```js
const skip = ['light.kitchen_tab_screen', 'light.supar_kitchen_tab_screen'];
const n = Object.values(states).filter(e => e.entity_id.startsWith('light.')
  && !e.entity_id.startsWith('light.browser') && !skip.includes(e.entity_id) && e.state === 'on').length;
```

### Announce Cancel (working form)

```yaml
tap_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.close_popup
```

## Code / System Analysis

- **custom:button-card templates in master:** `b_bento`, `b_act`, `b_sec`, `b_sq`, `b_sq_light`, `b_mini`, `b_qbtn`, `b_wide`, `b_round_temp`.
- **Nested-card gotcha:** inside a parent button-card's `custom_fields` card, `[[[ ]]]` uses the parent's `entity` and `variables`. Use `states['entity.id']` explicitly. Never put JS `tap_action`s there.
- **Conditional rows:** entities-card rows use `type: conditional` with `conditions` + `row:`. Card-level `condition: or` with nested `conditions` works for "any timer active/paused".
- **browser_mod:** `fire-dom-event` runs on the current browser. `perform-action browser_mod.close_popup` with no `browser_id` doesn't reach the phone.
- **Script fields:** `default:` is a UI prefill only; service calls must pass every field.
- **Bubble Card hashes in use:** `#all-lights`, `#security`, `#energy`, `#bluey`, `#garage`, `#media`, `#kids`, `#vacuum`, `#stremio-continue`, `#stremio-browse`, `#stremio-library`, `#tv-remote`, `#bedroom-tv-remote`.
- **HA Raw config editor** strips comments and reformats. The user's pastes come back without the repo's header and comments; keep the 7-line header when saving.
- **AC timers:** `timer.ac_off_living`, `timer.ac_off_bedroom`, `timer.ac_off_samar`, `timer.ac_off_shanaya`. The card's `triggers_update` lists all four plus `sensor.time`.
- **Splicing technique for big edits:** `yaml.safe_load` the whole file to locate a card, then replace its text span with a `yaml.dump` of the new card. Fragment loads fail on anchors and indentation.

## Files Changed

### Dashboards
- `dashboards/mobile-hub.yaml` + `dashboards/mobile-hub-full.yaml`: all dashboard changes above.
- `dashboards/media-view.yaml`, `media-stremio-launcher.yaml`, `media-stremio-popups.yaml`: Media view pieces (synced from the user).
- `dashboards/wall-hub-backup.yaml`: the user's wall dashboard backup (`42710a9`).
- Earlier fragments (`devices-view.yaml`, `bedroom-tv-remote-*.yaml`, `all-lights-popup*.yaml`, `climate-templates.yaml`, `home-view.yaml`, `cameras-view.yaml`, `solar-flow-strip-card.yaml`, `media-popup-players.yaml`) come from earlier work and may be stale against master. **Master is the source of truth.**
### Docs
- `docs/stremio-integration-changes.md` (new), `docs/announce-button-mobile-hub.md`, `docs/sushen-iphone-ping.md`, `docs/upstream-prs.md`.
### Mockups
- `mockups/door-status-options.html` (artifact above) and earlier quiet-hour mockups.
### Outside this repo (not changed here)
- HA `scripts.yaml` `lost_phone`: the live fix is in HA; the copy on the wall-dashboard branch still has the old device ID.

## User Feedback & Preferences (REQUIRED)

- "keep yaml in sync" + a full paste → save it as master first, report the semantic diff, then apply changes.
- "give me the full mobile-hub yaml for download" → always the full file via `SendUserFile`, built from the latest master.
- Wants options/mockups before building visual changes ("give me some options of how it would look like"), then picks one ("Option A, exclude garage but show me how does it look when its open").
- Styling must match the bento theme: "New AC Off Timer card needs to be in bento theme to match the overall mobile hub theme".
- Strongly dislikes regressions from full-file overwrites: "the bluey sensors were all updated using tesla mate sensors.. but its now lost with the yaml update"; "the media page is now missing the stremio card we created"; "the inside temperature lost the colour and alignment".
- Dislikes duplicate info: "the label is not aligned, now info is duplicated, remove the badge 2 open".
- Wording: "change it to All closed when all shut".
- Show only what matters: "show only timers that are running on the pop up hide the one's that are idle".
- Tesla: "leave the control entity like switches with tesla fleet integration and move sensor entity to tesla mate".
- Security rules from the Stremio work (still binding): never print, log, commit or echo full stream URLs or tokens. Anti-Goals: no AirPlay or direct handover changes, no Infuse, no LG playback route, no hand-editing `.storage` while HA runs, no pre-encoded stream URLs, no version bumps on upstream PR branches.
- The user's email is private. Never send it to external services.
- Australian English, concise replies.

## Where We're Going

1. Wait for the next request. If it comes with YAML ("keep yaml in sync"), save it over both master files (keep the 7-line header), diff it semantically against the previous master, and report the diff before changing anything.
2. Follow up the open offers if the user says yes:
   - Switch the wall dashboard (`wall-hub-backup.yaml`) Bluey cards to TeslaMate sensors.
   - Update the `lost_phone` script copy to device `53d7d04e7b0b692b4f7ed3bfaf346cf7`.
   - Rated vs ideal range; hide paused timers too; confirm prompts on the Garage/Front tiles.
3. Ask the user to confirm the TeslaMate units: charger power kW, time-to-full hours. Also ask for a retest of Ping and Lost Phone.
4. Stremio: if the user wants PR status, they need to check tamaygz/hacs-stremio#27–#29 on GitHub, or add the upstream repo to the session.

## Risks & Blockers

- **Regression risk:** any full-file hand-back built from a stale master overwrites the user's UI edits. Always build from the latest paste.
- The fork clone at `/home/user/hacs-stremio` is gone after the container restart.
- `tamaygz/hacs-stremio` isn't in session scope, so PR pages, comments and state can't be read; only `git ls-remote` works.
- GitHub MCP tools are retired in this org; use `gh api` REST if GitHub API calls are needed.
- No way to test the dashboard here; all verification is by the user on the phone.

## Open Questions

- Are TeslaMate `charger_power` (kW) and `charging_time_remaining` (hours) in the assumed units? (User)
- Did Ping and Lost Phone work after the device ID fix? (User)
- Should paused AC timers be hidden too? (User)
- State of upstream PRs #27–#29 and any review comments? (User, on GitHub)
- Was the Real-Debrid key reset and `sensor.stremio_mathur_sushen_gmail_com_current_stream_url` history purged? (User)

## Quick Start for Next Session

```
# Context to restore
git checkout -B claude/practical-lamport-spo3cv origin/claude/practical-lamport-spo3cv
Read this handoff, then docs/stremio-integration-changes.md if Stremio comes up.

# Key files to look at first
dashboards/mobile-hub.yaml  (master; mobile-hub-full.yaml must stay identical)
dashboards/wall-hub-backup.yaml
docs/upstream-prs.md
Adjacent: dashboards/media-view.yaml, dashboards/climate-templates.yaml

# Re-clone the fork only if needed (it is in session scope)
git clone --depth 200 https://github.com/sushenmathur/hacs-stremio /home/user/hacs-stremio

# Verify current state
cmp dashboards/mobile-hub.yaml dashboards/mobile-hub-full.yaml && echo identical
python3 -c "import yaml;yaml.safe_load(open('dashboards/mobile-hub.yaml'))" && echo valid
grep -c 'sensor.sonic_\|binary_sensor.sonic_\|device_tracker.tesla' dashboards/mobile-hub.yaml   # expect 46

# Next action
Wait for the user's next request; if they paste YAML, sync it to master before anything else.
```

## Session Closed
**Closed at:** 2026-12-01
**Commit:** cc84c7c
**Session status:** Handed off to next session
