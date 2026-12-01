// Run with: node --test tests/kiosk-home
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../../homeassistant/www/kiosk-home/home.js';
import { applyEntityDiff } from '../../homeassistant/www/kiosk-home/state.js';
import './person.test.mjs';
import './glass.test.mjs'; // the glass page's own checks run with these
import './stone.test.mjs'; // the Soft Stone page's own checks

const NOW = Date.parse('2026-11-23T08:00:00Z');
const ago = (min) => new Date(NOW - min * 60000).toISOString();
/** Build a get(id) from {id: [state, attributes?, minutesAgo?]}. */
function world(spec) {
  const m = new Map(Object.entries(spec).map(([id, [s, a = {}, mins = 60]]) => [id, { entity_id: id, state: s, attributes: a, last_changed: ago(mins) }]));
  return (id) => m.get(id);
}

test('alerts sort by priority: high, medium, low', () => {
  const get = world({
    'binary_sensor.garage_door_sensor_contact': ['on', {}, 12],
    'binary_sensor.side_door_contact': ['on', {}, 3],
    'input_boolean.keep_side_door_open': ['on'],
    'input_boolean.quiet_hour': ['on'],
    'sun.sun': ['below_horizon'],
    'binary_sensor.front_door_contact': ['on'],
  });
  assert.deepEqual(H.alerts(get).map((a) => [a.p, a.msg]), [[1, 'Garage door open'], [2, 'Side door kept open'], [3, 'Front door open'], [3, 'Quiet hour on']]);
});

test('alert priorities follow the rules', () => {
  const night = { 'sun.sun': ['below_horizon'] };
  const p = (spec) => H.alerts(world(spec)).map((a) => [a.p, a.door ?? a.msg]);
  assert.deepEqual(p({ 'binary_sensor.garage_door_sensor_contact': ['on'] }), [[1, 'Garage']]);
  assert.deepEqual(p({ 'binary_sensor.garage_door_sensor_contact': ['on'], 'input_boolean.keep_garage_door_open': ['on'] }), [[2, 'Garage']]);
  assert.deepEqual(p({ 'binary_sensor.side_door_contact': ['on'] }), [[1, 'Side']]);
  assert.deepEqual(p({ ...night, 'binary_sensor.patio_door_contact': ['on'], 'binary_sensor.laundrydoorsensor_contact': ['on'] }), [[2, 'Patio'], [2, 'Laundry']]);
  assert.deepEqual(p({ 'binary_sensor.patio_door_contact': ['on'], 'binary_sensor.front_door_contact': ['on'] }), [], 'patio and front door only at night');
  assert.deepEqual(p({ 'binary_sensor.hallwaydoorsensor_contact': ['on'] }), [[3, 'Hallway']]);
  assert.deepEqual(p({ 'binary_sensor.front_door_contact': ['on'], 'binary_sensor.crimsafe_door_contact': ['on'] }), [[1, 'Front'], [1, 'Security']], 'front and security: high, day or night');
  assert.deepEqual(p({ ...night, 'binary_sensor.front_door_contact': ['on'] }), [[3, 'Front']]);
  assert.deepEqual(p({ 'binary_sensor.crimsafe_door_contact': ['on'] }), [[1, 'Security']]);
  assert.deepEqual(p({ 'sensor.robbie_dock_dock_error': ['water_box_empty'] }), [[2, 'Roborock water tank empty']]);
});

test('banner groups one entry per priority, coloured by the highest', () => {
  const get = world({ 'binary_sensor.garage_door_sensor_contact': ['on', {}, 12], 'binary_sensor.side_door_contact': ['on', {}, 3],
    'sun.sun': ['below_horizon'], 'binary_sensor.patio_door_contact': ['on'], 'binary_sensor.hallwaydoorsensor_contact': ['on'] });
  const b = H.banner(get, NOW);
  assert.equal(b.level, 'urgent');
  assert.equal(b.title, 'Garage and side doors open');
  assert.equal(b.sub, 'For 3 min', 'time since the newest alert in the group');
  assert.deepEqual(b.chips.map((c) => [c.level, c.text]), [['warn', 'Patio door'], ['note', 'Hallway door']]);
  assert.equal(b.icon, 'alert');
  const three = H.banner(world({ 'binary_sensor.garage_door_sensor_contact': ['on'], 'binary_sensor.front_door_contact': ['on'], 'binary_sensor.crimsafe_door_contact': ['on'] }), NOW);
  assert.equal(three.title, 'Garage, front and security doors open');
  const kept = H.banner(world({ 'binary_sensor.garage_door_sensor_contact': ['on', {}, 20], 'input_boolean.keep_garage_door_open': ['on'] }), NOW);
  assert.equal(kept.level, 'warn'); assert.equal(kept.title, 'Garage door kept open'); assert.equal(kept.sub, 'For 20 min'); assert.equal(kept.icon, 'garage');
  const low = H.banner(world({ 'sun.sun': ['below_horizon'], 'binary_sensor.front_door_contact': ['on'] }), NOW);
  assert.equal(low.level, 'note'); assert.equal(low.title, 'Front door open');
  const quiet = H.banner(world({ 'input_boolean.quiet_hour': ['on', {}, 75] }), NOW);
  assert.equal(quiet.sub, '1 h 15 min · Automated announcements suppressed');
  assert.equal(quiet.level, 'note');
  assert.equal(H.banner(world({}), NOW).level, 'calm');
});

test('snoozing hides only the snoozable alerts', () => {
  const spec = { 'sun.sun': ['below_horizon'], 'binary_sensor.patio_door_contact': ['on'], 'binary_sensor.garage_door_sensor_contact': ['on'] };
  assert.equal(H.alerts(world(spec)).length, 2);
  const snoozed = H.alerts(world({ ...spec, 'input_boolean.alert_banner_snooze': ['on'] }));
  assert.deepEqual(snoozed.map((a) => a.msg), ['Garage door open']);
  assert.equal(H.bannerButtons(world(spec)).snooze, true);
});

test('light slots replace the longest-off favourites with lights on elsewhere', () => {
  const get = world({
    'light.kitchen_pendants': ['on'], 'light.dining_light': ['off', {}, 300], 'light.sonoff_1000dbd8b7': ['off', {}, 100],
    'light.tall_lamp': ['on'], 'light.corridor_light': ['off', {}, 50], 'light.hallway_light': ['on'],
    'light.kitchenled': ['on', {}, 20], 'switch.patio_lights': ['on', {}, 5],
  });
  assert.deepEqual(H.lightSlots(get), ['light.kitchen_pendants', 'light.kitchenled', 'switch.patio_lights', 'light.tall_lamp', 'light.corridor_light', 'light.hallway_light']);
  assert.equal(H.lightsOn(get), 5);
});

test('energy maths follows the dashboard card', () => {
  const kw = { unit_of_measurement: 'kW' };
  const get = world({
    'sensor.sh50rs_a21c2106894_mppt_total_power': ['2.86', kw], 'sensor.sh50rs_a21c2106894_purchased_power': ['0', { unit_of_measurement: 'W' }],
    'sensor.sh50rs_a21c2106894_total_export_active_power': ['1.42', kw], 'sensor.sonic_charger_power': ['0'], 'sensor.kia_charger_power': ['0'],
    'select.grid_import_tariff': ['shoulder'], 'sensor.current_energy_rate': ['0.3245'], 'sensor.daily_import_cost': ['3.112'],
  });
  const e = H.energy(get);
  assert.equal(e.grid.label, 'Exporting');
  assert.equal(e.grid.value, '1.4 kW');
  assert.equal(e.home, '1.4 kW');
  assert.equal(e.self, 100);
  assert.equal(e.tariff, 'Shoulder · $0.32/kWh');
  assert.equal(e.today, '$3.11');
  assert.equal(e.sold, '$0.00');
});

test('energy pulses follow the net grid balance and the amount of power in each line', async () => {
  const glass = await import('../../homeassistant/www/kiosk-home-glass/home.js');
  const kw = { unit_of_measurement: 'kW' };
  for (const { energy } of [H, glass]) {
    const snapshot = (solar, imp, exp, ev = '0') => energy(world({
      'sensor.sh50rs_a21c2106894_mppt_total_power': [solar, kw],
      'sensor.sh50rs_a21c2106894_purchased_power': [imp, kw],
      'sensor.sh50rs_a21c2106894_total_export_active_power': [exp, kw],
      'sensor.sonic_charger_power': [ev, kw],
    }));
    const shared = snapshot('2.7', '1.6', '0');
    assert.equal(shared.home, '4.3 kW');
    assert.equal(shared.grid.dir, 'in');
    assert.equal(shared.grid.value, '1.6 kW');
    assert.equal(shared.self, 63);
    assert.ok(shared.solar.periodMs < shared.grid.periodMs);
    const surplus = snapshot('4.8', '1.2', '2.6');
    assert.equal(surplus.home, '3.4 kW');
    assert.equal(surplus.grid.dir, 'out');
    assert.equal(surplus.grid.value, '1.4 kW');
    assert.equal(surplus.self, 100);
    const balanced = snapshot('3.4', '0', '0');
    assert.equal(balanced.grid.dir, 'idle');
    assert.equal(balanced.grid.value, '0 W');
    assert.equal(balanced.solar.active, true);
    assert.equal(snapshot('0', '0.0001', '0').grid.dir, 'idle');
    assert.equal(snapshot('unavailable', '1.1', '0').solar.active, false);
    assert.equal(snapshot('0.6', '0', '0.3', '1').grid.dir, 'in');
    const slow = snapshot('0', '0.25', '0').grid.periodMs;
    const fast = snapshot('0', '6', '0').grid.periodMs;
    assert.equal(slow, snapshot('1', '0', '0.25').grid.periodMs);
    assert.equal(fast, snapshot('7', '0', '6').grid.periodMs);
    const fourKw = snapshot('0', '4', '0').grid.periodMs;
    assert.equal(fourKw, 758);
    assert.equal(fourKw, snapshot('6', '0', '4').grid.periodMs);
    assert.equal(slow, 3522);
    assert.ok(fast < fourKw);
    assert.ok(snapshot('0', '10', '0').grid.periodMs < snapshot('0', '8', '0').grid.periodMs);
  }
});

test('rooms: an open garage is an alert; laundry and media labels', () => {
  const get = world({
    'cover.garage_door_v2': ['open'], 'light.garage_light': ['on'],
    'sensor.washer_current_status': ['wash'], 'sensor.dryer_current_status': ['power_off'],
    'media_player.kitchen_speaker': ['playing', { friendly_name: 'Kitchen speaker' }], 'media_player.browser_x': ['playing'],
    'binary_sensor.samar_room_occupancy_new': ['on'], 'light.aarlo_samar_cam': ['on'],
  });
  const r = H.rooms(get, ['media_player.kitchen_speaker', 'media_player.browser_x']);
  assert.equal(r.garage.alert, true);
  assert.equal(r.garage.label, 'Door open');
  assert.equal(r.laundry.label, 'Washer running');
  assert.equal(r.media.label, 'Kitchen speaker playing');
  assert.equal(r.kids.label, 'Samar in · 1 on');
});

test('washer countdown and Robbie dock errors', () => {
  const get = world({
    'sensor.washer_current_status': ['rinse_hold'], 'sensor.washer_remaining_time': [new Date(NOW + 18.5 * 60000).toISOString()],
    'vacuum.robbie': ['docked'], 'sensor.robbie_dock_dock_error': ['water_empty'],
  });
  assert.equal(H.machine(get, 'sensor.washer_current_status', 'sensor.washer_remaining_time', NOW).label, 'Rinse hold · 18 min left');
  assert.deepEqual(H.robbie(get), { label: 'Water Empty', alert: true, on: false });
});

test('weekly bin reminder uses Home Assistant time and one key across midnight', async () => {
  const glass = await import('../../homeassistant/www/kiosk-home-glass/home.js');
  for (const { binReminderWeek, nextBins } of [H, glass]) {
    const week = (iso, zone = 'Australia/Brisbane') => binReminderWeek(new Date(iso), zone);
    assert.equal(week('2026-11-30T05:59:59Z'), '');
    assert.equal(week('2026-11-30T06:00:00Z'), '2026-11-30');
    assert.equal(week('2026-11-30T14:00:00Z'), '2026-11-30');
    assert.equal(week('2026-11-30T21:59:59Z'), '2026-11-30');
    assert.equal(week('2026-11-30T22:00:00Z'), '');
    assert.equal(week('2026-12-07T06:00:00Z'), '2026-12-07');
    assert.equal(week('2026-11-29T06:00:00Z'), '');
    assert.equal(week('2026-11-30T05:00:00Z', 'Australia/Sydney'), '2026-11-30');
    const get = world({ 'sensor.general_waste': ['2026-12-01'], 'sensor.garden_organics': ['Today'] });
    const bins = nextBins(get, new Date('2026-11-30T22:00:00Z'), 'Australia/Brisbane');
    assert.equal(bins.day, 'Tue');
    assert.equal(bins.when, 'Today');
    assert.equal(bins.bins.length, 2);
  }
});

test('next bins reads days, dates and words', () => {
  const today = new Date('2026-11-23T09:00:00');
  const get = world({ 'sensor.general_waste': ['2'], 'sensor.recycling': ['2026-11-25'], 'sensor.garden_organics': ['Tomorrow'] });
  const b = H.nextBins(get, today);
  assert.equal(b.when, 'Tomorrow');
  assert.deepEqual(b.bins.map((x) => x.label), ['Garden']);
  assert.equal(H.nextBins(world({}), today), null);
});

test('subscribe_entities diffs update only what changed', () => {
  const states = new Map();
  applyEntityDiff(states, { a: { 'light.a': { s: 'off', a: {}, lc: 1 }, 'light.b': { s: 'on', a: {}, lc: 1 } } }, true);
  const b = states.get('light.b');
  const changed = applyEntityDiff(states, { c: { 'light.a': { '+': { s: 'on', lc: 2 } } } });
  assert.deepEqual([...changed], ['light.a']);
  assert.equal(states.get('light.b'), b);
});

import { averageTemp, acTimerText, dryingText, VIEWS, viewEntityIds } from '../../homeassistant/www/kiosk-home/views.js';

test('climate badge: average of numeric sources only', () => {
  assert.equal(averageTemp([25.8, null, 23.4, Number.NaN]), 24.6);
  assert.equal(averageTemp([null]), null);
});

test('AC off timer picks the soonest active timer', () => {
  const now = Date.parse('2026-11-23T08:00:00Z');
  const t = (mins, state = 'active') => ({ state, attributes: { finishes_at: new Date(now + mins * 60000).toISOString() } });
  assert.deepEqual(acTimerText([['Living AC', t(95)], ['Samar Room AC', t(47)], ['Bedroom AC', t(5, 'idle')]], now), { text: 'Samar Room AC · 47m', active: true });
  assert.deepEqual(acTimerText([['Living AC', t(125)]], now), { text: 'Living AC · 2h 5m', active: true });
  assert.equal(acTimerText([], now).active, false);
});

test('laundry drying advice follows the badge thresholds', () => {
  assert.equal(dryingText({ state: 'rainy', attributes: { humidity: 40 } }).level, 'bad');
  assert.equal(dryingText({ state: 'sunny', attributes: { humidity: 80 } }).level, 'bad');
  assert.equal(dryingText({ state: 'sunny', attributes: { humidity: 64 } }).level, 'mid');
  assert.equal(dryingText({ state: 'sunny', attributes: { humidity: 40 } }).level, 'good');
});

test('every master.yaml sub-view has a route', () => {
  // The master.yaml sub-views, plus the in-page Energy dashboard opened from the Energy card.
  assert.deepEqual(Object.keys(VIEWS).sort(), ['energy-dashboard', 'garage', 'homeclimate', 'kidsroom', 'laundry', 'lights', 'living-room', 'music', 'outdoor', 'security']);
  assert.ok(viewEntityIds().includes('lock.front_door_lock'));
});

test('charging reads the phone status sensor, then the iPhone backup when it is missing or unavailable', () => {
  const ids = ['sensor.sushen_phone_battery_status', 'sensor.sushen_iphone_battery_state'];
  const w = (a, b) => world({ ...(a !== undefined ? { [ids[0]]: [a] } : {}), ...(b !== undefined ? { [ids[1]]: [b] } : {}) });
  assert.equal(H.isCharging(w('Charging', 'Not Charging'), ids), true);
  assert.equal(H.isCharging(w('Not Charging', 'Charging'), ids), false, 'primary wins when it has a state');
  assert.equal(H.isCharging(w('unavailable', 'Charging'), ids), true, 'backup when primary is unavailable');
  assert.equal(H.isCharging(w('unknown', 'charging'), ids), true);
  assert.equal(H.isCharging(w(undefined, 'Charging'), ids), true, 'backup when primary is missing');
  assert.equal(H.isCharging(w('unavailable', 'unavailable'), ids), false);
  assert.equal(H.isCharging(w('Full', undefined), ids), false);
  assert.equal(H.isCharging(world({ 'sensor.x': ['Charging'] }), 'sensor.x'), true, 'a single id still works');
});

test('kiosk-home: hallway door shows as a grey note', () => {
  const b = H.banner(world({ 'binary_sensor.hallwaydoorsensor_contact': ['on'], 'sun.sun': ['above_horizon'] }), NOW);
  assert.equal(b.title, 'Hallway door open');
  assert.equal(b.level, 'note');
});

test('climate haze: each running aircon mode has its own colour and word; off has none', async () => {
  const { acMode } = await import('../../homeassistant/www/kiosk-home/views.js');
  assert.deepEqual(acMode('cool'), { cls: 'cool', label: 'Cooling' });
  assert.deepEqual(acMode('heat'), { cls: 'heat', label: 'Heating' });
  assert.deepEqual(acMode('heat_cool'), { cls: 'heatcool', label: 'Heat/cool' });
  assert.deepEqual(acMode('auto'), { cls: 'heatcool', label: 'Auto' });
  assert.deepEqual(acMode('fan_only'), { cls: 'fan', label: 'Fan only' });
  assert.deepEqual(acMode('dry'), { cls: 'dry', label: 'Drying' });
  for (const s of ['off', 'unavailable', 'unknown', undefined]) assert.equal(acMode(s), null);
});

test('media pop-up: each player listed once, playing first, unavailable last', () => {
  const get = world({
    'media_player.tv': ['off'], 'media_player.media_apple_tv': ['paused', { media_title: 'The Creek', media_series_title: 'Bluey' }],
    'media_player.spotify': ['playing', { media_title: 'Here Comes the Sun', media_artist: 'The Beatles' }],
    'media_player.kitchen_speaker': ['unavailable'], 'media_player.bedroom_google_tv': ['idle', { app_name: 'YouTube' }],
    'media_player.hubs_bedroom_apple_tv': ['unavailable'], 'media_player.bedroom_apple_tv': ['idle'], 'switch.bedroom_tv': ['on'],
  });
  const ps = H.mediaPlayers(get);
  assert.deepEqual(ps.map((p) => p.name), ['Spotify', 'Media Apple TV', 'Bedroom Google TV', 'Bedroom Apple TV', 'TV', 'Kitchen speaker']);
  assert.equal(ps.filter((p) => p.name === 'Bedroom Apple TV').length, 1);
  assert.equal(ps.find((p) => p.name === 'Bedroom Apple TV').id, 'media_player.bedroom_apple_tv', 'falls back to the available bedroom entity');
  assert.equal(ps[0].sub, 'Playing · Here Comes the Sun · The Beatles');
  assert.equal(ps[1].sub, 'Paused · The Creek · Bluey');
  assert.equal(ps[2].sub, 'Idle · YouTube');
  assert.equal(ps.at(-1).sub, 'Unavailable');
  assert.equal(H.mediaSummary(ps), '1 playing · Media Apple TV paused · Bedroom Google TV on');
});

test('media pop-up: a device powered off at its switch reads as off; feature bits gate controls', () => {
  const get = world({ 'media_player.hubs_bedroom_apple_tv': ['idle', { supported_features: H.MF.PAUSE | H.MF.PLAY }], 'switch.bedroom_tv': ['off'] });
  const p = H.mediaPlayers(get).find((x) => x.name === 'Bedroom Apple TV');
  assert.equal(p.id, 'media_player.hubs_bedroom_apple_tv');
  assert.equal(p.isOn, false); assert.equal(p.powerOn, false);
  assert.equal(p.sub, 'Off · Bedroom TV power off');
  assert.equal(p.can(H.MF.PAUSE), true); assert.equal(p.can(H.MF.NEXT), false);
  assert.equal(H.mediaSummary(H.mediaPlayers(world({}))), 'All off');
});

test('media pop-up: progress clock', () => {
  const at = new Date(NOW).toISOString();
  assert.equal(H.mediaElapsed({ pos: 100, at, dur: 300, playing: true }, NOW + 30000), 130);
  assert.equal(H.mediaElapsed({ pos: 100, at, dur: 300, playing: false }, NOW + 30000), 100);
  assert.equal(H.mediaElapsed({ pos: 290, at, dur: 300, playing: true }, NOW + 60000), 300, 'stops at the end');
  assert.equal(H.mediaElapsed({ pos: 10, at, dur: undefined, playing: true }, NOW), null);
  assert.equal(H.clockTime(161), '2:41'); assert.equal(H.clockTime(3725), '1:02:05'); assert.equal(H.clockTime(5), '0:05');
});

test('every dark style also applies when the page goes dark at sunset (data-theme="dark")', async () => {
  const { readFileSync } = await import('node:fs');
  for (const page of ['kiosk-home', 'kiosk-home-glass']) {
    const s = readFileSync(new URL(`../../homeassistant/www/${page}/styles.css`, import.meta.url), 'utf8');
    const norm = (x) => x.replace(/\s+/g, ' ').trim();
    const whole = norm(s);
    const missing = [];
    for (const m of s.matchAll(/@media \(prefers-color-scheme: dark\) \{/g)) {
      let i = m.index + m[0].length, depth = 1, start = i, d = 0;
      for (; depth; i++) { if (s[i] === '{') depth++; else if (s[i] === '}') depth--; }
      const body = s.slice(start, i - 1);
      let from = 0;
      for (let k = 0; k < body.length; k++) {
        if (body[k] === '{') d++;
        else if (body[k] === '}' && --d === 0) {
          const rule = norm(body.slice(from, k + 1).replaceAll(':root:not([data-theme="light"])', ':root[data-theme="dark"]'));
          if (!whole.includes(rule)) missing.push(rule.slice(0, 120));
          from = k + 1;
        }
      }
    }
    assert.deepEqual(missing, [], `${page}: dark rules with no data-theme="dark" copy`);
  }
});
