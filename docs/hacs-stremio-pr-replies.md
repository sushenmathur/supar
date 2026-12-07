# Replies to Tamay's reviews on tamaygz/hacs-stremio #27, #28 and #29

Paste-ready replies, one per PR. Post #27 first (Tamay asked to be pinged when it
was ready), then #28, then #29. The repo-wide notes (rebase base, test results,
the flaky upstream test) are in the #27 reply only.

Commit hashes are the rebased ones on `sushenmathur/hacs-stremio`, pushed as the
PR heads: #27 `8da8c4f`, #28 `defd7bd`, #29 `bccb60c`. They change if the branches
are rebased again.

---

## #27 VLC handover

Thanks for the review. All three are rebased onto `master` at v0.6.2 (`e24bc5f`, after #32), stacked #27 → #28 → #29. Full `pytest` on each branch tip (Linux): 231/231, 245/245 and 272/272 (#29 needs a couple of runs because of the next point). One upstream test, `test_resume_available_fires_only_when_item_changes`, is order-dependent: it fails in most full runs on plain `master` too (3 of 4 when I checked) and passes on its own, so I've left it alone. `black` and `flake8` report nothing new beyond what `master` already reports. I haven't been able to run the tests on Windows.

Since #32 already reworked the handover (shared `async_handover`, `url_helpers.redact_url`), I built on it rather than bringing back my own versions.

**Rebase points**

- Schema and handler: `handover_to_apple_tv` keeps `ENTRY_SCHEMA`, `_get_entry_data(hass, config_entry_id)`, and `media_type`/`season`/`episode`. `device_id` is optional, and the fallback reads the options of the entry `_get_entry_data` returned, via `async_handover` (`b4a89e4`).
- The handler doesn't fire its own `stremio_playback_started`.
- Logging: `master` now has `redact_url` in `url_helpers.py` (host only, no `user:pass@`, never raises) at every stream-URL log site, and no `netloc` logging is left, so I dropped mine.
- `library_scan_interval` stays removed.

**Problems**

1. A missing explicit `device_id` is now an error. Only an omitted `device_id` falls back to the configured Apple TV. An explicit one that doesn't exist raises `ServiceValidationError` (`apple_tv_entity_not_found`, with the entity ID as a placeholder), before the stream lookup (`f646865`).
2. VLC error path: `safe_error()` is in this PR now, in `url_helpers.py` next to `redact_url`. It's used for every handover error and log, including `async_handover`. There's a test for a `play_media` error that carries the `vlc-x-callback` link (`b5fddb3`).
3. `redact_url` is in `url_helpers.py` (from `master`), which has no heavy imports.
4. Button and media player: both go through `async_handover`, so they pick the target the same way. The media player no longer requires `apple_tv_entity_id` itself; it only checks that handover is enabled (`f646865`).

**Small**

- `docs/services.md`: `device_id` is optional, and `auto` sends MKV/WebM to VLC.
- `docs/configuration.md`: the "VLC deep links do NOT work on tvOS" line is replaced. There's a new VLC handover section (VLC installed, Apple TV paired with the Companion protocol), and `troubleshooting.md` links to it (`8da8c4f`).

Commits: `b7f3bb8`, `b4a89e4`, `4c4686d`, `f646865`, `b5fddb3`, `8da8c4f`.

This one's ready for another look.

---

## #28 Handover hardening

Thanks. Rebased on the updated #27 (stacked on `master` at `e24bc5f`). Full `pytest` on this tip: 245/245.

**Rebase points**

- The handler's own `EVENT_PLAYBACK_STARTED` stays removed, and `async_update_playback_state_after_handover(...)` stays after `set_current_media`.
- `wake_delay` is added to `HANDOVER_SCHEMA` (`ENTRY_SCHEMA.extend`) and passed through `async_handover`.
- `redact_url` and `safe_error` share `url_helpers.py` (`safe_error` moved to #27).

**Problems**

1. The platform check only runs for `vlc` and `direct`, including `auto` when it resolves to one of them. It sits in `HandoverManager.handover()` after the AirPlay branch. AirPlay with an entity from another integration works as before, and there's a test for it (`8794e8b`).
2. The card helpers are in one shared module, `frontend/stremio-card-utils.js`, imported like `stremio-library-lookup.js`. It provides `isAppleTvEntity()` and `runOpenInStremioScript()`. All six cards and their editors use it, and `_updateEntities()` calls `isAppleTvEntity(..., { guess: true })` for the quick picks. The name fallback without registry info covers what each card matched before, including the library card's manufacturer/model check (`43fd261`).
3. The stream dialog shows "Sending to Apple TV… If it's asleep, waking it can take up to a minute." with a spinner, and disables the send buttons while the call runs. The `wake_delay` description gives the worst case too (`81f331b`).

**Small**

- `docs/ui.md` has `show_copy_button` and `open_in_stremio_script` (which cards, what they do), plus a table comparing the card's `show_copy_button` with the integration's `show_copy_url` (media browser).
- `docs/services.md` has `wake_delay` and the worst-case wait (`defd7bd`).
- The wake and retry tests patch `asyncio.sleep`.

Commits: `43fd261`, `8794e8b`, `cbcd26f`, `81f331b`, `defd7bd`.

---

## #29 Continue Watching sync

Thanks. Rebased on the updated #28 (stacked on `master` at `e24bc5f`), and it now builds on #23's write path. Full `pytest` on this tip: 272/272. `test_resume_available_fires_only_when_item_changes` is the order-dependent upstream test I mentioned on #27; it fails on plain `master` too and passes on its own.

**Overlap with #23**

1. One write path. `async_update_playback` and `_mark_watching()` are gone. The tracker calls `async_update_watch_progress` and `async_mark_watched`, and the handover's own "watching" write is `master`'s `async_update_playback_state_after_handover`. From my version I brought into `_async_update_playback_state`:
   - a title Stremio doesn't have is built from Cinemeta's name and poster (series included) and stored as removed + temp; an existing temp item stays out of the library (`63ef0d4`)
   - the per-title lock on `_async_update_playback_state`, `async_add_to_library` and `async_remove_from_library`, with an interleaving test (`0d602fd`)
   - the writes go through `master`'s `_post()`, so they log in again on a 401; only the Cinemeta lookup uses the session directly
2. `state["watched"]` isn't touched (`master`'s mark_watched path, after a6231fd).
3. Units: everything is in seconds. There's no `_ms_to_seconds`, no `* 1000` in the tracker, and no `time_offset` field or `watch_progress_percent`. Continue Watching uses `progress`, which is now the stopped-at position, for the resume hint.
4. Finishing a title sets `timeOffset` to 0 (that's in `master` now), and the rule stays in `_continue_watching_from()`. There's a test that a title finished with `mark_watched` drops out of `_continue_watching_from()` (`bccb60c`).

**Problems**

5. Two accounts: the tracker is started from `async_handover` with the coordinator and client the caller resolved from `config_entry_id` (`91315a0`).
6. The handover event stays removed.
7. `describe_stream_url()` sits in `url_helpers.py` with a `try/except ValueError` and has tests (`661126c`).
8. `HANDOVER_SCHEMA` keeps `master`'s `media_type`/`season`/`episode` with `Range(min=1)`, and only adds `track_progress`, `title` and `poster`. The dialog only sends a series `media_id` together with its season and episode.

**Small**

- I dropped the recorder hunk.
- `docs/services.md` has a "VLC progress sync" section: what is saved and when, the 92% threshold, the 5-minute resume grace, temp items, and that tracking stops if Home Assistant restarts. It also covers `track_progress`/`title`/`poster`, and that `set_currently_watching` no longer fails for titles outside the library (`bccb60c`).

Commits: `661126c`, `0d602fd`, `63ef0d4`, `91315a0`, `7e589cf`, `bccb60c`.
