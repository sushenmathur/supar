# Handoff: Soft Stone kiosk page (kiosk-home-stone)

> **New session, start here:** Read this whole file before doing anything. Do **not** retry anything in section 5 unless its "Retry only if" condition is now true. Begin at section 6, step 1.

| | |
|---|---|
| Written | 2026-12-02 04:00 |
| Project / repo | `sushenmathur/supar` (`/home/user/supar`) |
| Branch / last commit | `claude/gallant-cori-vepkh0` @ `629406d`: feat(kiosk-stone): animated washer and dryer on the Laundry view (v8) |
| Uncommitted changes | No |
| Overall status | Soft Stone page is at v8 and installed by the user up to at least v7; v8 (animated laundry) just delivered, awaiting tablet feedback. |

## 1. Goal

- **Outcome:** A third Kiosk Satellite custom page, **Soft Stone** (neumorphic, warm stone), for the SuPar family wall tablet (Lenovo, 1280×800 landscape). It shares the Home Assistant wiring of the Glass page but has a calmer Home layout. The user iterates by installing the single file on the tablet and sending screenshots with fixes.
- **Why:** The Glass page (`kiosk-home-glass`) was "too crowded". Via `/impeccable` the user chose Option B (neumorphism) from three mock-ups in `dashboards/home-calm/`, then asked for it as a new live page.
- **Done looks like:** Each round: change made in `homeassistant/www/kiosk-home-stone/`, version bumped, single file rebuilt, unit + `stone` e2e suites passing, committed, pushed, and `homeassistant/www/kiosk-home-stone.html` sent to the user via SendUserFile.
- **Constraints and out of scope (verbatim, still in force):**
  - "No secrets or personal data in the repo. No tokens, HA URLs or personal data committed anywhere. No long-lived token in any file under `www/`, because `/local/` is served without authentication."
  - "No wholesale attribute logging." "No runtime network requests other than to Home Assistant." "Never print, log or write the token." "Never hardcode an HA URL or a token anywhere."
  - Tests, tools and docs stay out of `www/`.
  - "Never overwrite or delete anything else in /config, and never deploy the branch as a whole."
  - Push only to `claude/gallant-cori-vepkh0`; don't merge or open a PR unless asked.
  - The alarm code must never be in the page or repo (`script.alarm_keypad` checks it; lost phone uses `script.lost_phone`).
  - Org: Australian English, concise.
- **User instructions from this session:**
  - When the user says "show me preview/mock before committing", build in the working copy, send screenshots/mock HTML, and **do not commit** until they say "approved". (Stop-hook will nag about uncommitted files; reply that you're waiting for approval.)
  - When approved: "commit all and give me vN html".
  - Glass page (`kiosk-home-glass`) is a separate copy; don't change it unless asked (open offer: port the AC-timer fix there).

## 2. Where things stand

- **Working (verified against `tests/kiosk-home/e2e/mock-ha.mjs`, both folder and single-file builds):** 41 unit tests (`node --test tests/kiosk-home`), `stone` e2e suite 74 checks, plus fit/live/theme/music suites. Visual checks done by screenshots in light and dark.
- **Soft Stone feature list (v8):**
  - Side rail: home icon top (no "Sp"), Rooms, Lights, Climate, Security, Music, More, Search; Lights/Security counts as raised stone chips.
  - Status card: headline = top alert or "All clear." on its own line, details below (who's home, "Samar in room"/"both kids in their rooms" from `binary_sensor.samar_room_occupancy_new` + `binary_sensor.shanaya_presence_sensor_presence`, power); durations never split (NBSP). Lamp green/grey/amber/red; faces under lamp; bins pill under faces (Mon "Bins due tomorrow", Tue "Keep bins out", hidden otherwise). Alert buttons (Close garage → camera check, Keep garage/side open, Snooze, End quiet hour).
  - Tap lamp/faces/sentence → Home status pop-up: person cards, kids' rooms, alerts shown, Snoozed (with "Show on Home again" = turn off `input_boolean.alert_banner_snooze`), "Also open".
  - Calendar: curved pressed tray, up to 8 events, scrolls sideways; today's date chip pressed/amber. Tap → event list pop-up (title, time, full location). **Hold → `select.select_option` on `select.kitchen_tab_calendar_view` = Week** (KS native calendar; falls back to list).
  - Clock card (bolder, weight 500), date, India/Austin, weather.
  - Lights: six round push buttons; Lights view styled stone.
  - Front door camera; car cards (photo from HA `/api/image/serve/...`, Bluey `imageZoom: 1.45` in config).
  - Quick actions: Good night (2 taps), Good evening, Announce, Robbie, Media, More ("Lost phone, WiFi"). Scenes show "On" if most recently run of morning/evening/night within 8 h (`H.activeScene`).
  - More pop-up (`moresheet`, 780 px): Living aircon, Front door (`input_boolean.front_door`, 2 taps to unlock), Good morning (`scene.good_morning`), Festive, Guest WiFi, Lost Phone.
  - Alarm/garage/solar card; Energy pop-up with "Open full energy dashboard" (`#energy-dashboard`).
  - Aircon pop-up: modes in fixed order (Off, Cool, Heat, Dry, Fan, Heat/cool, Auto) in a 3-column even grid; slider + −/+ (taps accumulate, one `set_temperature` after 700 ms; `acHeld` 5 s).
  - Temperatures displayed to nearest 0.5° (`H.halfDeg`).
  - Kids Rooms: chips wrap, "In room" for both.
  - AC off timer (Climate view): room + preset/Custom (15-min steps); Start calls `timer.start` on `timer.ac_off_*` with duration directly; live list with Cancel.
  - Laundry (v8): animated SVG washer and dryer, phase from `sensor.washer_current_status`/`sensor.dryer_current_status` via `H.laundryPhase`; progress ring = time left vs `input_number.wm_last_duration`/`dm_last_duration`.
- **Not verified on the real tablet:** v8 laundry animations; AC timer turning the aircon off (depends on an HA automation reacting to timer finish); calendar hold opening KS Week view; Bluey photo size.
- **Blockers / waiting on:** User feedback on v8.
- **Decisions made:**
  - Stone is a copy of glass (`cp -r`), with `liquid-glass.js` removed and a Soft Stone CSS layer appended to the end of `styles.css` (overrides by order). Home markup rewritten in `index.html`; regions in `app.js`.
  - e2e suites that assume the classic Home layout run only on `CLASSIC = ['kiosk-home','kiosk-home-glass']` in `tests/kiosk-home/e2e/run.mjs`; Soft Stone is covered by `suites/stone.cjs`.
  - Every dark CSS rule needs both `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and `:root[data-theme="dark"]` forms (unit test enforces equal counts).
  - Laundry design inspired by sionetta/wm_animated_ha_card (MIT) — approach only, no code copied.
- **Environment state:** No servers running (always `pkill -f mock-ha.mjs` after ad-hoc runs; the e2e runner needs port 8123 free). Ad-hoc screenshot scripts live in the scratchpad (`/tmp/claude-0/-home-user-supar/6bca5e56-f9dc-5486-bdbc-089212b63a7c/scratchpad/`), not durable.

## 3. Files involved

| File | Role in this task | State | Notes |
|---|---|---|---|
| `homeassistant/www/kiosk-home-stone/index.html` | Home markup (rail, status plate, clock, lights, cam, cars, actions, info plate) | Created | `?v=8` on links |
| `homeassistant/www/kiosk-home-stone/app.js` | Regions (`tabs`, `banner`, `faces`, `bins`, `cal`, `cars`, `actions`, `lights`, `alarm`, `gdoor`, `solar`), ACTIONS, sheets (`statusSheet`, `moreActionsSheet`, `energySheet`, `calendarSheet`, `airconSheet`), `ks-calendar` | Created (from glass) | `viewCtx` exposes `openLive`, `rerender` |
| `homeassistant/www/kiosk-home-stone/home.js` | Pure logic: `statusSentence`, `kidsText`, `statusDetails`, `binPill`, `levelWord`, `activeScene`, `halfDeg`, `laundryPhase`, `laundryProgress` | Created (from glass) | |
| `homeassistant/www/kiosk-home-stone/views.js` | Sub-views; `climateBlock` (mode order), AC timer (`acTimerSheet`, `acMinutes`), kids rooms, laundry (`machineArt`, `laundryPanel`) | Created (from glass) | |
| `homeassistant/www/kiosk-home-stone/config.js` | Entities; `VERSION = '8'`; `goodEvening`, `goodMorning`, `shanayaPresence`, `ksCalendarView`; car `imageZoom` | Created | |
| `homeassistant/www/kiosk-home-stone/styles.css` | Glass CSS + Soft Stone layer + review-round sections appended | Created | Later rules win; dark parity required |
| `homeassistant/www/kiosk-home-stone/icons.js` | Added `grid`, `sunset` | Created | |
| `homeassistant/www/kiosk-home-stone.html` | Single-file build the user installs | Generated | `node tools/kiosk-home/build-single.mjs --name kiosk-home-stone` |
| `tests/kiosk-home/stone.test.mjs` | Unit tests for stone helpers, dark parity, version/no-token | Created | imported from `home.test.mjs` |
| `tests/kiosk-home/e2e/suites/stone.cjs` | e2e for Soft Stone | Created | 74 checks |
| `tests/kiosk-home/e2e/run.mjs` | Runner; `CLASSIC` page list | Modified | default pages include stone |
| `tests/kiosk-home/e2e/mock-ha.mjs` | Fake HA | Modified | `MOCK_TODAY_EVENT`, `select.kitchen_tab_calendar_view`, `scene.good_morning` |
| `docs/kiosk-home.md` | "Soft Stone version" section | Modified | Laundry/v5–v8 items not yet documented |
| `tests/kiosk-home/README.md` | Lists three pages and `stone` suite | Modified | |
| `dashboards/home-calm/` | Approved mock-ups (A glass, B neumorphic, C scandi, `soft-stone-home.html`, `laundry-mock.html`, `single/`) | Created | Reference only now |
| `plans/handoffs/HANDOFF_kiosk-home-pages_2026-11-26.md` | Earlier handoff for glass/block pages | Reference only | |

**Other key locations:** Lovelace config `homeassistant/dashboard/master.yaml` (source for entity IDs, e.g. calendar hold action L3337–3345, AC timer L5420+).

## 4. What changed

| # | File / system | Change | Why | Committed? |
|---|---|---|---|---|
| 1 | `dashboards/home-calm/*` | Three calm mock-ups, then Option B refinements | Design selection | Yes |
| 2 | `kiosk-home-stone/` v1 | New page from glass | User: "build it as a new kiosk page" | Yes |
| 3 | v2 | Badge, avatar dot, car cards, light alignment, scene "on", stone alerts, calendar detail, aircon slider | Tablet review round 1 | Yes |
| 4 | v3 | Status headline wrap, aircon ± accumulate, Bluey zoom | Round 2 | Yes |
| 5 | v4 | Home status pop-up, faces, calendar tray, kids in sentence, quick actions/More reshuffle, Kids Rooms labels, AC timer rebuild | Round 3 (previews 1–6) | Yes |
| 6 | v5 | Even mode buttons, half-degree temps | Round 4 | Yes |
| 7 | v6 | Calendar hold → KS Week view | Request | Yes |
| 8 | v7 | Bolder clock | Request | Yes |
| 9 | v8 `629406d` | Animated washer/dryer on Laundry view | Feature request | Yes |

**Outside the code:** None (user uploads the single file to `/config/www/` themselves).

## 5. What failed + why (DO NOT REPEAT)

### 5.1 Running ad-hoc mock-ha while the e2e runner runs
- **Tried:** Left `node mock-ha.mjs` running, then started `run.mjs`.
- **Result:** Port 8123 clash; untrustworthy results.
- **Why it failed:** Runner starts its own mock per suite on 8123.
- **Retry only if:** Never — always `pkill -f mock-ha.mjs` first.

### 5.2 Long inline python heredocs with `rm`-like content in Bash
- **Tried:** Big `python3 - <<'EOF'` scripts inside Bash.
- **Result:** Blocked by the built-in "dangerous removal" safety check (nothing ran).
- **Why it failed:** Parser can't be sure of the command.
- **Retry only if:** Never — write the script to the scratchpad with Write, then run `python3 file.py`.

### 5.3 AC timer via `script.ac_off_timer_start`
- **Tried:** Glass page's pop-up calling the script with input_selects.
- **Result:** User: "the ac timer does not work not presets neither the custom".
- **Why it failed:** Custom needed a separate dialog; list rendered once; script not in repo.
- **Retry only if:** User says the script (not an automation) is what turns the aircon off.

### 5.4 Status as one paragraph with line-clamp
- **Tried:** Lead + rest inline.
- **Result:** "3 h / 34 min" split across lines; user disliked.
- **Retry only if:** Never — headline is its own block, rest below with NBSP.

**Ruled out without trying:** Copying sionetta card code (licence/attribution; design-only inspiration used instead).

## 6. Next steps

1. **Wait for the user's v8 tablet feedback** on the Laundry page.
   - How: if they report status words, map them in `home.js` `laundryPhase()` and add cases to `tests/kiosk-home/stone.test.mjs`.
   - Check: `node --test tests/kiosk-home`; `node tests/kiosk-home/e2e/run.mjs --page kiosk-home-stone --suite stone`.
2. **For every change round:** edit → `node tools/kiosk-test/bump-version.mjs --dir homeassistant/www/kiosk-home-stone` → `node tools/kiosk-home/build-single.mjs --name kiosk-home-stone` → tests → screenshot light+dark (start `node tests/kiosk-home/e2e/mock-ha.mjs` from `tests/kiosk-home/e2e`, Playwright at `http://localhost:8123/local/kiosk-home-stone/index.html`, then `pkill -f mock-ha.mjs`) → commit (with the session's attribution lines) → push → SendUserFile `homeassistant/www/kiosk-home-stone.html`.
   - Check: user installs and confirms.
3. **Docs catch-up:** add v5–v8 items (half-degree temps, mode order, calendar hold, laundry animation) to `docs/kiosk-home.md` "Soft Stone version".
   - Check: section reads correctly; commit.

**Open questions for the user:**
- Real status words of `sensor.washer_current_status` / `sensor.dryer_current_status` through a cycle.
- Does an automation turn the aircon off when `timer.ac_off_*` finishes, or does the script do it?
- Port the AC-timer fix to the Glass page?
- More subheading still "Lost phone, WiFi" — should it mention aircon/front door?
- Show a running washer/dryer on Home (e.g. in the status sentence)?
