# SuPar Home: block print kiosk page (`kiosk-home`)

A live version of your Home dashboard, built as a hand-made page for the kitchen tablet. It runs in Kiosk Satellite's **Custom Pages** and uses the block print design (option 2 in `dashboards/home-2026/`). It shows everything on today's `hubhome` view, wired to the same entities with the same rules, and talks to Home Assistant over its websocket API. Nothing in your Lovelace config changes.

It's a test page that sits beside your dashboard, and it can be removed in one step (see **Rollback**).

## Files

All page files live in `homeassistant/www/kiosk-home/` and get copied to `/config/www/kiosk-home/`.

| File | What it is |
|---|---|
| `index.html` | Page shell (fixed 1280×800 design, scaled to the screen inside the KS insets) |
| `app.js` | Connection, rendering, actions, sheets (Announce, Lost Phone, WiFi, Robbie, Aircon, camera, alarm code) |
| `home.js` | Pure ports of each card's logic: alert banner, room labels, light slots, energy, washer/dryer, Robbie, bins, alarm, front door |
| `config.js` | Every entity ID, light list, room list and navigation route, taken from `master.yaml` |
| `state.js` | State-diff and small helpers |
| `connection.js` | KS shared connection, or the browser's HA session (same as kiosk-test) |
| `icons.js`, `styles.css`, `fonts/` | Icons, block print styling and self-hosted Hind |
| `energyhud.js` | The Home Energy HUD for `#energy-dashboard`. Its photos are `/local/images/energy-dashboard-bg1.png` (day) and `energy-dashboard-bg-night.png` (when `sensor.dashboard_night_mode` is on), already on Home Assistant; its fonts, Rajdhani and JetBrains Mono (SIL OFL), are in `fonts/` so nothing loads from Google Fonts |
| `vendor/haws.mjs` | home-assistant-js-websocket 9.8.1 (same build as kiosk-test) |

Tests live in `tests/kiosk-home/`: unit tests (`node --test tests/kiosk-home`), end-to-end tests against a fake Home Assistant on both pages and both builds (`node tests/kiosk-home/e2e/run.mjs`), and visual regression against approved screenshots (`node tests/kiosk-home/visual/run.mjs`). See `tests/kiosk-home/README.md`.

## What it shows and does

Parity with `hubhome` (behaviour map taken from `master.yaml`):

- **Alert banner**
  - **Three priorities, one entry each.** Every alert has a priority, and the banner shows one entry per priority: the highest is the title in its colour, each lower one a chip in its own colour. Doors in the same priority are grouped ("Garage and side doors open"). The whole banner takes the colour of the highest priority: red if even one high alert is active.
    - **High (red):** garage door open; side door open; front and security doors both open; the security door open on its own.
    - **Medium (amber):** garage or side door open with Keep … open on; patio and laundry doors (night only); Robbie's water tank empty; side camera battery low.
    - **Low (grey):** hallway door (any time); front door open with the security door closed (night only); quiet hour.
    - Snooze 30 min hides the night-only doors, Robbie and the camera battery, as before.
  - **Ticker:** when the alerts don't fit beside the buttons, the text scrolls slowly round. One door stays still. It stops with reduced motion and under the screensaver.
  - Buttons as before: Close door, Keep garage open, Keep side open, Snooze 30 min and End quiet hour.
  - When there's nothing to report it shows a calm "All clear" strip instead of disappearing, so the layout doesn't jump.
  - **Close door** opens a confirmation first: the live garage camera (`camera.garage_live_view`) with a warning to check nothing and no one is in the way. The door closes only when you tap **Close garage door**; **Cancel** leaves it open.
- **Day column**
  - Greeting, date, clock, weather and the India/Austin clocks.
  - Sushen and Paro with place, battery and charging. While a phone charges, the battery turns green and its empty part fills with pale green, fades and starts again; the solid green stays at the real level. Charging comes from `sensor.<name>_phone_battery_status`, or from `sensor.<name>_iphone_battery_state` when that is missing, `unavailable` or `unknown` (set in `PEOPLE` in `config.js`). A state of "charging", in any capitalisation, counts.
  - **Person location:** tap either person card to open a pop-up. **Map** shows their current Home Assistant position, state and time since the last state change. Drag to pan, use + or − to zoom, and use the target button to recentre and follow their position again. If the person has no GPS coordinates, the pop-up says so.
  - **Activity** shows today's colour-coded state history and a newest-first list of recorded state changes in Home Assistant's timezone. It loads the selected person's state history when you open the tab. Home Assistant's History and Recorder must be enabled and recording the person entity for entries to appear.
  - The street map uses Home Assistant's built-in OpenStreetMap raster tile proxy with a short-lived credential obtained at run time. Home Assistant Core 2026.10 or later supports the request header used by the page. If the proxy is unavailable, the pop-up still shows the state and reported position marker, with a message explaining why there are no tiles. Activity works independently.
  - The family calendar's next three events, live through `calendar/event/subscribe`.
  - Sorento and Bluey with place, battery and charging. Their badges use `/config/www/images/kialogo.png` and `teslalogo.png` (set as `logo` in `CARS` in `config.js`) on a white chip; until an image loads, or if it's missing, a built-in Kia wordmark or Tesla T shows instead.
  - Tapping a car opens its pop-up, which updates live while open:
    - photo, place, driving or parked, battery and charging
    - Sorento: charge power, last charge, charger switch, on-road toggle, location
    - Bluey: range, last charge, lock and boot (second tap to confirm), charger
  - Sushen and Paro show their Home Assistant profile pictures.
  - The weather is labelled Griffin.
  - **Hold any light** (Home, the Lights view or the floor plan) for its details: on/off, brightness presets for dimmable lights, and when it last changed.
- **Quick actions**
  - Good Night (second tap to confirm), Festive.
  - Announce: pick speakers, type a message, or start or end quiet hour.
  - Lost Phone: a combination-lock dial beside a keypad (the design in `dashboards/lost-phone-dial.html` on the `claude/serene-davinci-hbi1n3` branch, drawn in block print colours), with the phone choice above the keys. Each digit turns the dial and fills one of four segments. ✓ calls `script.lost_phone` and reads its response: the dial turns green when the alert is sent, and shakes red for a wrong passcode. A hardware keyboard works too (digits, Backspace, Enter). The glass copy has the same dial in its own colours (warm stone dial, amber pointer).
  - WiFi QR.
  - The magnifying glass opens entity search. Search by name, entity ID or domain. The kiosk can switch lights and switches, dim compatible lights, adjust supported climate settings, update select and number helpers, and run scenes. Expand **Attributes** to inspect details, copy an entity ID or open Home Assistant’s More Info view.
  - Robbie shows vacuum status, battery and charging, and cleaning and maintenance readings when Home Assistant supplies them. The controls include start, pause, dock, stop, locate and fan speed. Open **Cleaning → By area** to select one or more mapped Home Assistant areas and start a clean. Manage the room mappings in Robbie’s Home Assistant vacuum settings. The six existing routines are visible under **Cleaning presets** when Robbie opens. Cleaning time, cleaned area and remaining filter life round up to whole units. If the configured photo is unavailable, the pop-up uses a built-in drawing.
- **Rooms**
  - The six tiles with the same labels. Tapping one opens that room's view on this page, except **Media**, which opens the media pop-up.
  - **Media pop-up.** Left: the selected player, large: artwork (the player's picture through Home Assistant; its icon when there's none), what's on, a progress bar and clock, power, previous, play/pause, next, mute, and a volume slider (set when you let go) with down/up buttons. Right: every player in `MEDIA_PLAYERS` (`config.js`, from the Media tile's list in `master.yaml`), playing first, then paused, on or idle, then off and unavailable (dimmed). Tap a row to select it; it stays selected while the pop-up is open. Each row has its own button: pause or play, power, **Remote** for the TV (opens the TV remote), or **Turn on** for the bedroom Apple TV while `switch.bedroom_tv` is off. The bedroom Apple TV is listed once: `media_player.hubs_bedroom_apple_tv`, or `media_player.bedroom_apple_tv` if the first is unavailable. Power: the TV as on its tile, the bedroom Apple TV through `switch.bedroom_tv`, others `media_player.turn_on`/`turn_off`. Buttons a player doesn't support (its `supported_features`) are greyed out.
  - An open garage prints in madder here too.
- **TV and Aircon**
  - TV: a tap switches it off while it's on (`media_player.turn_off`, through the LG webOS integration) and wakes it while it's off (`script.media_tv_power`; webOS can't switch itself on). The remote's power button does the same. **Press and hold** for the remote (from the Media TV pop-up's lg-remote-control card): arrows and OK, Back, Home, Menu, the red/green/yellow/blue buttons (`webostv.button`), power (off with `media_player.turn_off`, on with `script.media_tv_power`), mute and volume, channel up/down, previous/play-pause/next, the quick sources Netflix, Prime Video, Stremio and YouTube (`TV_SOURCES` in `config.js`), and a list of every other source the TV reports (`media_player.select_source`). While the TV is off, only power works.
  - **Living Aircon** shows the room temperature ("Room 29°"), plus the mode and target while it runs. A tap opens a sheet with its HVAC modes and cooler/warmer controls.
- **Lights**
  - The six dynamic slots with the dashboard's replacement rule: favourites that are off give way to lights that are on elsewhere.
  - The count covers all 18 lights in the house, as the navbar badge does.
- **Energy**
  - The same sums: today, sold, bill to date, estimate, the grid/home/solar flow (each line is a track with a pill sliding the way power moves: yellow from solar or out to the grid, purple from the grid; the icons sit in tinted wells, purple for grid, blue for home, amber for solar), Tesla and Kia charging (a car that's charging shows a pulsing ⚡ and its row turns green), and self-powered %.
- **Utilities and security**
  - Next bins (each bin's own icon in its colour: general waste a red bin, recycling a yellow recycle symbol, garden organics a green leaf), washer and dryer. The Bins card is red from Monday 4 pm until Tuesday 8 am in Home Assistant's timezone. Tap to mark the bins out and clear the alert. Tap again to undo. This week's choice is saved in the tablet browser and survives a reload. The next week's reminder starts fresh.
  - Home Alarm with **Arm home / Arm away / Disarm**. Each opens the same dial and keypad as Lost Phone for the alarm code (4 to 8 digits): while disarmed you can switch between Arm home and Arm away on the dial; while armed it offers Disarm. A wrong code shakes the dial red; a right one turns it green and closes. **The code is always checked by Home Assistant, never by the page** (the page can be read without signing in). Every arm and disarm goes through `script.alarm_keypad` (`homeassistant/dashboard/alarm-keypad-script.yaml`): it compares the code with `alarm_keypad_code` in `secrets.yaml` and, only if it matches, arms or disarms the alarm, passing the code on (so an alarm with its own code should use the same one). A code that doesn't match shows **"Access denied: wrong passcode"** and the alarm doesn't change. Success is shown only once the alarm has really changed state, because some alarm integrations (Alarmo, for one) ignore a wrong code without reporting an error. Without the script, the page sends the code to the alarm itself if the alarm has a code, and otherwise refuses ("Code check not set up").
  - Garage door: while it's open, a tap opens the same close confirmation with the camera; while it's closed, a second tap opens it.
  - Front door: second tap to unlock.
  - Front-door snapshot, refreshed every 10 s and paused while the screensaver is up or the page is hidden. Tapping it opens the live view.
- **Tab bar**
  - Opens the sub-views below (Rooms opens a room picker).
  - **More** opens Phones, Settings, Dev tools and Restart Home Assistant (second tap to restart; a non-admin kiosk user can't restart, and the page says so).
  - The Lights and Security badges are counted the same way as the navbar's. Lights is an ink badge; Security turns madder because an open door needs attention.

### Sub-views (same page, hash routes)

The tab bar and room tiles open the other `master.yaml` views inside the same page, so Kiosk Satellite switches between them without reloading and keeps one Home Assistant connection. To give a view its own Kiosk Satellite entry, use the same path with the hash, e.g. `/local/kiosk-home.html#lights`.

| Route | From | What it has |
|---|---|---|
| `#lights` | Lights | "N of 18 lights on", Evening, Night (two taps), All off (two taps); three room panels with a master switch, every light as a toggle, and a brightness picker (10–100%) on dimmable lights that are on |
| `#homeclimate` | Climate | Average temperature badge, AC off-timer (room, duration, Start, Cancel, running timers); four rooms with room temperature, target −/+ and HVAC modes. A running aircon's panel has a soft haze in its mode's colour (blue cool, red heat, amber heat/cool or auto, teal fan only, violet dry) and its mode and target under the room name |
| `#security` | Security | Alarm arm/disarm, garage Open (two taps) / Stop / Close (asks first, with the garage camera), front door lock (unlock takes two taps), all seven door sensors, seven camera snapshots, each with the time Home Assistant last updated it (tap for live), patio and backyard motion |
| `#living-room` | Living Room | The floor plan with tappable light buttons (and Aircon, which opens Climate), Robbie controls and the five clean buttons, motion badges |
| `#garage` | Garage | Door open/stop/close, garage light, keep-open, garage camera, sensor chips; Bluey and Kia with location, driving/parked, battery, charging, and their controls (lock and boot take two taps) |
| `#kidsroom` | Kids Rooms | Samar and Shanaya: one row of compact sensor chips (night light, tall lamp and occupancy toggle), live camera, aircon target and cool/heat/off |
| `#outdoor` | Outdoor | Backyard & Patio, Front (front door, downlight, outdoor lights, driveway, outdoor plug), Side & Laundry |
| `#laundry` | Laundry | Drying advice, water leak and laundry door badges; washer and dryer status, last run, last start, energy and cost, notify toggles, dryer power |
| `#music` | Music | The Music Assistant panel (`/d5369777_music_assistant`, set as `MUSIC_PANEL` in `config.js`) embedded under the tab bar, plus an Open full screen button |
| `#energy-dashboard` | Energy | The Home Energy HUD, drawn in the page (`energyhud.js`, a port of the button-card "Home Energy" view): the house photo with glass cards for grid, today, billing, solar, home, Tesla and Kia, live flows and the weather and tariff. Taps open the page's own details pop-up; the Home card and the HOME button go back to Home. Opened by tapping the Energy card on Home (or Enter on it); it has no tab of its own |

Differences from the Lovelace sub-views, on purpose or because the source isn't in the repo:

- **No history graphs** on Climate: the page shows the current room temperature instead of the 12-hour line.
- **Music** shows the Music Assistant panel itself rather than the dashboard's third-party music card. It uses a same-origin path, so no IP address is stored in the page.
- **Music in Kiosk Satellite** opens the kiosk's own **Music Library** by pressing `button.kitchen_tab_show_music_library` (`KS_MUSIC` in `config.js`), one of the entities Kiosk Satellite adds with **Settings > ESPHome > Expose kiosk entities**. Without it, or outside Kiosk Satellite, the tab shows Music Assistant as before. The browser console says which it uses (`Music tab uses …`).
- **Live camera view** always streams the camera entity the pop-up is for. The Home card shows `camera.front_door_snapshot_2`, but its pop-up streams `camera.front_door_live_view_2`. It follows Home Assistant's own camera dialog:
  1. It asks the camera which live formats it supports (`camera/capabilities`).
  2. It plays WebRTC if offered (`camera/webrtc/offer` with ICE candidates), otherwise HLS (`camera/stream`, played with hls.js). Arlo cameras can take 10 to 20 seconds to start.
  3. If no live format works, it shows the latest image with Home Assistant's reason printed on it, for example `HLS: start_stream_failed: …`. That text, or the matching `kiosk-home: no live view …` console line in the KS remote admin, says why.
  4. The pop-up resizes to the camera's own resolution, as large as the screen allows, so a square or wide camera fills the frame without black bars. This applies to every camera pop-up (Home, Security, Garage and Kids Rooms). A red **LIVE · HLS** or **LIVE · WebRTC** badge in the corner confirms you're watching live video, not the last recording.

  hls.js 1.7.4 (Apache-2.0) is in `vendor/`. It's loaded only when a camera pop-up opens; in the single-file build it's embedded as inert base64 text. Closing the pop-up closes the WebRTC connection or HLS player.
- **Garage door and washer/dryer cards** are third-party too. The page uses the same entities from their config, with plain controls.
- Two things in `master.yaml` look like typos and are copied as they are: Outdoor reads `binary_sensor.patio_door` (the navbar uses `binary_sensor.patio_door_contact`), and the dryer's notify toggle points at `automation.washing_machine_finished_announcement`.

Differences from the Lovelace view, on purpose:

- The always-hidden alert ticker card is left out (the banner covers the same alerts).
- The bins tile is always visible. The dashboard shows it only on Sundays and Mondays.
- The Festive action is always visible. The dashboard limits it to a date window.
- **Bins (best effort):** the wheelie-bin sensors aren't defined in this repo. The page accepts days, dates or "Today"/"Tomorrow", and picks the soonest collection. Check it on the tablet.

## Look and motion

- **Dark mode by the sun:** the page turns dark at sunset and light at sunrise (`sun.sun`), live, whatever the tablet is set to. Set `THEME = 'system'` in `config.js` to follow the tablet's own light/dark setting instead.
- **Weather and time of day:** the clock card shows a printed weather picture. The page background takes on a faint dawn, dusk or night tint from `sun.sun`.
- **Calendar:** today's date stamp is turmeric.
- **Moving only when something is happening:**
  - Energy flow lines march in the direction power is moving: yellow while solar is going to the home or out to the grid, purple while power comes in from the grid, grey when idle. On the Home Energy card, faster pulses show more power. The grid supplies the difference when household usage exceeds solar generation and takes the surplus when solar generation exceeds usage. The grid line is still when they match, even while the solar line moves.
  - Robbie, washer and dryer icons turn while they run.
  - An urgent alert's colour drifts slightly.
  - The clock stamps on the minute.
  - Views fade in.
- **Kept light on the tablet:**
  - Everything moving is transform/opacity only, so it runs on the GPU.
  - Animations pause under the screensaver or when the page is hidden, and are off with reduced motion.
  - Pop-ups use Kiosk Satellite's non-audio interaction hold. In 2026.11.32 and later, this holds the screensaver and dashboard timers while the pop-up is open. On older versions, it holds the screensaver and leaves dashboard rotation and return-to-home timers running.
  - The energy HUD keeps its moving parts (flow dots, ring dashes) on a separate transparent layer and steps them at 16 and 4 updates a second, so the photo, frosted glass and text aren't repainted each frame. It only runs while the view is open.
  - Measured with Playwright on a 4× throttled CPU, with one live state change a second:
    - every view holds 61 fps
    - Lights and Security do no layout or style work while idle
    - Home does one layout per real update, plus about 3 style recalculations a second for the running animations

## Glass version (`kiosk-home-glass`)

A second copy of the page in the **Warm Stone Glass** design (`dashboards/kiosk-redesign/DESIGN.md`): frosted cards over a warm backdrop, Plus Jakarta Sans, amber for devices that are on, an amber stripe for info banners and red for alerts, with a matching dark mode. Install it next to `kiosk-home`, so you can switch between them in Kiosk Satellite:

| | Block print | Glass |
|---|---|---|
| Folder | `www/kiosk-home/` | `www/kiosk-home-glass/` |
| Single file | `www/kiosk-home.html` | `www/kiosk-home-glass.html` |
| Kiosk Satellite URL | `/local/kiosk-home.html` | `/local/kiosk-home-glass.html` |
| Build the single file | `node tools/kiosk-home/build-single.mjs` | `node tools/kiosk-home/build-single.mjs --name kiosk-home-glass` |
| Bump the version | `--dir homeassistant/www/kiosk-home` | `--dir homeassistant/www/kiosk-home-glass` |

It does everything the block print page does, and also:
- **Long tile names scroll.** Names too long for their tile, such as "Bedroom Downlights", scroll gently instead of being cut off. Only names that don't fit move, and they stop with reduced motion or under the screensaver.
- **One date stamp per day.** The family calendar shows each day's stamp once, so two events on the same day sit under one stamp.
- **Clearer buttons and spacing.** Arm home and Arm away have a solid fill and edge, and the alarm, garage and front door cards are spaced further apart.
- **Kids Rooms.** One compact row of sensor chips, and both cameras the same, larger size.
- **Performance.** Frosted glass (`backdrop-filter`) is the costliest effect: a blurred card is redrawn every frame something behind or inside it moves. On Home only the clock, calendar and alarm cards are blurred; the rest get a denser fill. With that, Home holds 61 fps on a 4× throttled CPU, and the sub-views keep full glass. If the tablet still lags, lower `--glass-blur` or remove the blur (see `prefers-reduced-transparency` in its `styles.css`).

Changes to one copy aren't made to the other automatically: if a fix belongs in both, apply it to both folders and rebuild both files.

## Soft Stone version (`kiosk-home-stone`)

A third page, in the **Soft Stone** (neumorphic) design approved in December 2026 (mock-up: `dashboards/home-calm/soft-stone-home.html`). It starts from the glass page, so the Home Assistant wiring, every pop-up and every sub-view (Rooms, Lights, Climate, Security, Music, Energy dashboard) are the same; only the look and the Home layout change. Everything is pressed from one warm stone: raised plates, and a device that is on (or a selected control) is pressed in. Nunito type; light and dark like the other pages.

| | Soft Stone |
|---|---|
| Folder | `www/kiosk-home-stone/` |
| Single file | `www/kiosk-home-stone.html` |
| Kiosk Satellite URL | `/local/kiosk-home-stone.html` |
| Build the single file | `node tools/kiosk-home/build-single.mjs --name kiosk-home-stone` |
| Bump the version | `--dir homeassistant/www/kiosk-home-stone` |

Home shows only what the family checks every day; the rest is one tap away:
- **Side rail.** The home icon on top, then Rooms, Lights, Climate, Security, Music, More, and Search at the foot. Lights and Security carry their counts.
- **Status card.** The headline is the top alert (or "All clear."); the details sit under it: who's home, which kids are in their rooms ("Samar in room", "both kids in their rooms", from the Kids Rooms presence sensors) and what's powering the house. Durations never split across lines. The lamp glows green, grey, amber or red; under it are the family's faces (green dot = home) and, the day before and on collection day, the bins pill. The alert's buttons (Close garage, Keep garage open, Keep side open, Snooze 30 min, End quiet hour) sit under the headline. The next events run along a curved tray at the bottom, two at a time, scrolling sideways; today's date is pressed in (on), the rest raised.
- **Home status pop-up** (tap the lamp, the faces or the sentence): each person's card (place, phone battery, charging; tap for their location), the kids' rooms, and every alert: those on Home, those Snooze is hiding (with Show on Home again) and doors that are open but not an alert right now.
- **Clock card.** Time, date, India and Austin clocks, weather.
- **Lights.** The six favourite slots as round push buttons (press and hold for details); All lights opens the Lights view.
- **Front door camera** (tap for live, with Open Security), and **car cards** for Sorento and Bluey (photo, charge, tap for the car pop-up). `imageZoom` in `config.js` evens out the car photos' sizes.
- **Quick actions.** Good night (two taps), Good evening, Announce, Robbie, Media and More. Good evening, Good night and Good morning show "On" when that scene was the last of the three to run, within 8 hours. More holds the living aircon, the front door (`input_boolean.front_door`; unlocking takes two taps), Good morning (`scene.good_morning`), Festive, Guest WiFi and Lost Phone.
- **Alarm, garage, solar.** Arm or Disarm opens the alarm code dial (`script.alarm_keypad` checks it). The garage row turns red while the door is open (not when it's kept open); Close shows the garage camera before closing. The solar row opens an Energy pop-up with Open full energy dashboard.
- **Aircon pop-up.** Modes, and a temperature slider between − and +: taps add up on screen at once and send one `climate.set_temperature` after a short pause.
- **AC off timer** (Climate view): pick a room and a preset or Custom (15-minute steps, up to 12 hours); Start runs `timer.start` on that room's `timer.ac_off_*` with the duration (the automation that turns the aircon off when the timer finishes does the rest). The Room and Duration `input_select`s are kept in step for the Lovelace dashboard; a preset whose wording can't be read falls back to `script.ac_off_timer_start`. The list of timers updates live, each with Cancel.

The TV, aircon, rooms row, washer and dryer, front door lock and the energy card left Home: they're in the Rooms, Climate, Security and Laundry views, Media and the Energy pop-up. Tests: `node --test tests/kiosk-home` (unit, including `stone.test.mjs`) and the e2e `stone` suite, which runs only against this page.

## Deploy

1. Copy `homeassistant/www/kiosk-home/` (with `vendor/` and `fonts/`) to `/config/www/kiosk-home/`.
2. If `/config/www` didn't exist before, restart Home Assistant once.
3. Check it in a browser where you're signed in to HA: `http://<your-ha>/local/kiosk-home/index.html`.

### Single-file option (File editor upload)

The HA File editor uploads files, not folders. For that case there's a one-file build of the same page, `homeassistant/www/kiosk-home.html`, with scripts, styles and fonts inlined (about 120 KB).

1. In the File editor, open the `www` folder (create it if it isn't there) and upload `kiosk-home.html`.
2. Use the path `/local/kiosk-home.html` in Kiosk Satellite instead of `/local/kiosk-home/index.html`.

To update it, re-upload the file over the old one. To rebuild it after changing the page, run:

```bash
node tools/kiosk-home/build-single.mjs
```

Commit the result. The same 23 browser checks pass against the single file.

## Kiosk Satellite setup

1. **Settings › Home Assistant › Custom Pages** → turn on **Share Home Assistant connection** (already on if kiosk-test works).
2. **Add page:** name **SuPar Home (block print)**, path `/local/kiosk-home/index.html`, then **Save & Validate**.
3. Pick it from the dashboard picker to try it. Don't make it the default dashboard until you're happy with it.

The page acts as the kiosk token's HA user, so the same advice as kiosk-test applies: use a non-admin user.

## Updating

After changing any page file:

```bash
node tools/kiosk-test/bump-version.mjs --dir homeassistant/www/kiosk-home
```

Then copy the folder again. Kiosk Satellite always loads fresh. A normal browser needs one reload.

## Debugging and rollback

- The console logs `kiosk-home loaded v<n>` once per load, and a summary line (`N entities via kiosk-satellite`). It also logs short error codes when a service call fails. It never logs attributes or URLs.
- **Rollback:** delete `/config/www/kiosk-home/` (or `/config/www/kiosk-home.html`) and remove the custom page entry in Kiosk Satellite.

## Checked before handing over

- Unit tests (`node --test tests/kiosk-home`).
- A scripted Chromium run against a mock Home Assistant with these entity IDs:
  - light toggle
  - two-tap garage close, which updates the banner and the room tile
  - arm and disarm
  - two-tap unlock and its 3 s timeout
  - Announce sequence
  - Lost Phone with a wrong and then a right passcode
  - Aircon target change
  - an external door change repainting the page
  - camera refresh
  - KS sharing on and off
  - no-session message
- It hasn't been run against your real Home Assistant yet.

## Manual checklist (on the tablet)

- [ ] **KS, sharing on:** the page loads with your real data. The clock, weather and people are correct.
- [ ] **Lights:** tapping a light changes it within about 1 s. A light switched elsewhere shows up within about 1 s.
- [ ] **Garage:** opening it raises the banner. Close door needs two taps and closes it.
- [ ] **Alarm:** arm home, then disarm (a code prompt appears only if your alarm needs one).
- [ ] **Announce:** a test message plays on the chosen speaker.
- [ ] **Lost Phone:** the right passcode rings the phone; a wrong one turns the dial red and says "Access denied: wrong passcode".
- [ ] **Bins:** the tile shows the right next collection. If it doesn't, tell me what the sensor states look like.
- [ ] **Theme:** the page turns dark after sunset and light after sunrise, without a reload.
- [ ] **Room tiles and tabs:** they open the right Lovelace views.
