// Sub-views ported from master.yaml (security, lights, homeclimate, living-room, garage, kidsroom,
// outdoor, laundry, music). Each view: { ids, render(c), actions? }. `c` is the context from app.js.
import { energyHud } from './energyhud.js?v=8';

// ---- Shared helpers ----
const st = (c, id) => c.get(id)?.state;
const on = (c, id) => st(c, id) === 'on';
const off = (c, id) => c.isUnavailable(c.get(id));
const num = (c, id) => { const v = parseFloat(st(c, id)); return Number.isFinite(v) ? v : null; };
const unit = (c, id) => c.get(id)?.attributes?.unit_of_measurement ?? '';
const fname = (c, id, fallback) => fallback ?? c.get(id)?.attributes?.friendly_name ?? id;
const cap = (s) => String(s ?? '—').replace(/_/g, ' ').replace(/^\w/, (x) => x.toUpperCase());
const pct = (s) => (s?.attributes?.brightness != null ? Math.round(s.attributes.brightness / 2.55) : null);
const valueText = (c, id, round = false) => {
  const v = num(c, id);
  if (v === null) return off(c, id) ? 'Unavailable' : cap(st(c, id));
  return `${round ? Math.round(v) : v}${unit(c, id) ? ` ${unit(c, id)}` : ''}`;
};

function head(c, { icon, title, sub = '', right = '' }) {
  return `<header class="vhead b"><span class="well">${c.ic(icon)}</span><div><h1>${c.esc(title)}</h1>${sub ? `<div class="sub-line">${sub}</div>` : ''}</div><span class="grow"></span>${right}</header>`;
}
const chip = (c, { icon, text, alert = false, on: lit = false, act = '', arg = '' }) =>
  `<${act ? 'button' : 'span'} class="chip b${alert ? ' alert' : ''}${lit ? ' on' : ''}"${act ? ` data-act="${act}" data-arg="${c.esc(arg)}"` : ''}>${c.ic(icon)}<span>${c.esc(text)}</span></${act ? 'button' : 'span'}>`;
const panel = (c, { title, sub = '', icon, right = '', body, cls = '', style = '' }) =>
  `<section class="panel b ${cls}" style="${style}"><div class="phead">${icon ? `<span class="well">${c.ic(icon)}</span>` : ''}<div><h2 class="name">${c.esc(title)}</h2>${sub ? `<span class="sub">${sub}</span>` : ''}</div><span class="grow"></span>${right}</div>${body}</section>`;
const grid = (cols, html) => `<div class="grid" style="--cols:${cols}">${html}</div>`;
const cols = (spec, html) => `<div class="vbody" style="grid-template-columns:${spec}">${html}</div>`;

/** A toggle tile for a light/switch/input_boolean. */
const toggleTile = (c, id, name, icon) => {
  const s = c.get(id);
  const p = pct(s);
  const sub = c.isUnavailable(s) ? 'Unavailable' : s.state === 'on' ? (p != null ? `${p}%` : 'On') : 'Off';
  return c.tile({ act: 'toggle', arg: id, icon, name: fname(c, id, name), sub, on: s?.state === 'on', off: c.isUnavailable(s), hold: id });
};
/** A read-only door/contact tile: open reads as an alert. */
const doorTile = (c, id, name, icon = 'door') => {
  const s = c.get(id);
  return c.tile({ act: 'noop', icon, name, sub: c.isUnavailable(s) ? 'Unavailable' : s.state === 'on' ? 'Open' : 'Closed', alert: s?.state === 'on', off: c.isUnavailable(s) });
};
const camImg = (c, id, name, live = true) => {
  const s = c.get(id);
  const pic = s?.attributes?.entity_picture;
  // When Home Assistant last updated the camera, as on the Home camera card.
  const upd = s?.last_updated ? `Updated ${c.fmtTime(new Date(s.last_updated), c.tz())}` : '';
  const hint = off(c, id) ? 'Unavailable' : live ? 'Tap for live' : '';
  return `<button class="camtile b" data-act="cam-live" data-arg="${id}">${pic ? `<img data-cam="${id}" src="${c.esc(pic)}" alt="${c.esc(name)} camera">` : ''}<span class="cap"><span class="camname">${c.esc(name)}${upd && !off(c, id) ? `<small class="upd">${upd}</small>` : ''}</span><small>${hint}</small></span></button>`;
};
const meter = (v) => `<span class="meter" style="--lvl:${Math.max(0, Math.min(100, v ?? 0))}%"></span>`;
const twoTap = (c, key, text) => c.label(key, text);

// ---- Lights ----
const LIGHT_ROOMS = [
  { title: 'Living & Kitchen', icon: 'sofa', lights: [
    ['light.dining_light', 'Dining', 'pendant', 1], ['light.tall_lamp', 'Tall Lamp', 'lamp', 1], ['light.kitchen_pendants', 'Pendants', 'pendant', 1],
    ['light.kitchenled', 'Kitchen Bench', 'downlight', 1], ['light.sonoff_1000dbd8b7', 'Media Downlights', 'downlight', 1], ['light.kitchen_downlights', 'Kitchen Downlights', 'downlight', 0]] },
  { title: 'Hallways, Bedrooms & Garage', icon: 'kids', lights: [
    ['light.corridor_light', 'Corridor', 'downlight', 1], ['light.aarlo_samar_cam', 'Samar Night Light', 'downlight', 1], ['light.hallway_light', 'Hallway Light', 'downlight', 0],
    ['switch.sonoff_1000e54df1', null, 'downlight', 0], ['light.garage_light', 'Garage Downlight', 'downlight', 0]] },
  { title: 'Outdoor', icon: 'tree', lights: [
    ['light.driveway_light', 'Driveway Floodlight', 'spot', 0], ['switch.sonoff_1000905c71', 'Door Downlight', 'downlight', 0], ['switch.sonoff_100053e676', 'Outdoor Lights', 'bulb', 0],
    ['switch.patio_lights', 'Patio Lights', 'sparkle', 0], ['light.backyard_light', 'Backyard Spotlight', 'spot', 0], ['light.laundry_light', 'Laundry Spotlight', 'spot', 0], ['switch.festive_lights', 'Festive Light', 'sparkle', 0]] },
];
const ALL_LIGHTS = LIGHT_ROOMS.flatMap((r) => r.lights.map((l) => l[0]));

const lights = {
  ids: [...ALL_LIGHTS, 'scene.good_evening', 'scene.good_night'],
  render(c) {
    const n = ALL_LIGHTS.filter((id) => on(c, id)).length;
    const live = c.H.activeScene(c.get, ['scene.good_evening', 'scene.good_night']);
    const lit = (id) => (live === id ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"');
    const right = `<div class="seg">
      <button${lit('scene.good_evening')} data-act="call" data-arg="scene.turn_on|scene.good_evening">${c.ic('sunset')}Evening</button>
      <button${lit('scene.good_night')} data-act="call-confirm" data-arg="scene.turn_on|scene.good_night">${c.ic('moon')}${twoTap(c, 'scene.turn_on|scene.good_night', 'Night')}</button>
      <button data-act="call-confirm" data-arg="homeassistant.turn_off|${ALL_LIGHTS.join(',')}">${c.ic('stop')}${twoTap(c, `homeassistant.turn_off|${ALL_LIGHTS.join(',')}`, 'All off')}</button></div>`;
    const rooms = LIGHT_ROOMS.map((r) => {
      const ids = r.lights.map((l) => l[0]);
      const lit = ids.filter((id) => on(c, id));
      const levels = lit.map((id) => pct(c.get(id))).filter((v) => v != null);
      const lv = levels.length ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) : null;
      const sub = lit.length ? `${lit.length} of ${ids.length} on${lv != null ? ` · ${lv}%` : ''}` : 'All off';
      const sw = `<button class="switch-btn${lit.length ? ' on' : ''}" data-act="call" data-arg="homeassistant.${lit.length ? 'turn_off' : 'turn_on'}|${ids.join(',')}" aria-label="${lit.length ? 'Turn all off' : 'Turn all on'}"><i></i></button>`;
      const tiles = r.lights.map(([id, name, icon, dim]) => {
        const t = toggleTile(c, id, name, icon);
        return dim && on(c, id) ? `<div class="dimwrap">${t}<button class="dimbtn b" data-act="dim" data-arg="${id}" aria-label="Brightness">${c.ic('sun')}</button></div>` : t;
      }).join('');
      return panel(c, { title: r.title, icon: r.icon, sub, right: sw, body: `<span class="share" style="--lvl:${Math.round((lit.length / ids.length) * 100)}%" aria-hidden="true"></span>` + grid(1, tiles) });
    }).join('');
    return head(c, { icon: 'bulb', title: 'Lighting', sub: `<b class="num">${n}</b> of ${ALL_LIGHTS.length} lights on`, right }) + cols('repeat(3, minmax(0, 1fr))', rooms);
  },
  actions: {
    dim(id, c) {
      c.openSheet(`<h2>${c.esc(fname(c, id))}</h2><p>Brightness</p><div class="acts">${[10, 25, 50, 75, 100].map((p) => `<button class="tile b" data-act="call" data-arg="light.turn_on|${id}|${JSON.stringify({ brightness_pct: p }).replace(/"/g, '&quot;')}">${p}%</button>`).join('')}</div>`);
    },
  },
};

// ---- Climate ----
const CLIMATE_ROOMS = [
  ['Living Room', 'sensor.living_room_inside_temperature', 'climate.living_room'],
  ['Bedroom', 'sensor.bedroom_roomtemp_temperature', 'climate.bed_ac'],
  ['Samar Room', 'sensor.aarlo_temperature_samar_cam', 'climate.samar_room'],
  ['Shanaya Room', 'sensor.shanayaroomtemp_temperature', 'climate.shanaya_room'],
];
const AVG_SOURCES = ['sensor.living_room_inside_temperature', 'sensor.aarlo_temperature_samar_cam', 'sensor.shanayaroomtemp_temperature', 'sensor.bedroom_temperature_temperature'];
const AC_TIMERS = [['Living AC', 'timer.ac_off_living'], ['Bedroom AC', 'timer.ac_off_bedroom'], ['Samar Room AC', 'timer.ac_off_samar'], ['Shanaya Room AC', 'timer.ac_off_shanaya']];

const MODE_ORDER = ['off', 'cool', 'heat', 'dry', 'fan_only', 'heat_cool', 'auto'];
const MODE_LABEL = { off: 'Off', cool: 'Cool', heat: 'Heat', dry: 'Dry', fan_only: 'Fan', heat_cool: 'Heat/cool', auto: 'Auto' };
const sortModes = (list) => [...list].sort((a, b) => (MODE_ORDER.indexOf(a) + 1 || 99) - (MODE_ORDER.indexOf(b) + 1 || 99));
function climateBlock(c, climateId, modes = null) {
  const s = c.get(climateId);
  const a = s?.attributes ?? {};
  const range = a.temperature == null && a.target_temp_low != null;
  const target = a.temperature;
  const list = sortModes(modes ?? a.hvac_modes ?? ['off', 'cool', 'heat']);
  const unav = c.isUnavailable(s);
  return `<div class="clim">
    <div class="kv"><span>Aircon</span><span>${unav ? 'Unavailable' : cap(a.hvac_action ?? s.state)}</span></div>
    <div class="temprow">${range || unav ? `<span class="sub">${range ? `${a.target_temp_low}–${a.target_temp_high}°` : '—'}</span>` : `
      <button class="sq b" data-act="temp" data-arg="${climateId}|-1" aria-label="Cooler">${c.ic('minus')}</button>
      <span class="big num">${target != null ? c.H.halfDeg(target) : '—'}°</span>
      <button class="sq b" data-act="temp" data-arg="${climateId}|1" aria-label="Warmer">${c.ic('plus')}</button>`}</div>
    <div class="seg modes">${list.map((m) => `<button class="${s?.state === m ? 'cur' : ''}" aria-pressed="${s?.state === m}" data-act="call" data-arg="climate.set_hvac_mode|${climateId}|${JSON.stringify({ hvac_mode: m }).replace(/"/g, '&quot;')}"${unav ? ' disabled' : ''}>${MODE_LABEL[m] ?? cap(m)}</button>`).join('')}</div></div>`;
}

export function averageTemp(values) {
  const v = values.filter((x) => Number.isFinite(x));
  if (!v.length) return null;
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 2) / 2;
}

export function acTimerText(timers, now = Date.now()) {
  let best = null;
  for (const [room, s] of timers) {
    if (s?.state !== 'active' || !s.attributes?.finishes_at) continue;
    const left = Math.max(0, (Date.parse(s.attributes.finishes_at) - now) / 1000);
    if (!best || left < best.left) best = { room, left };
  }
  if (!best) return { text: 'AC timer', active: false };
  const mins = Math.ceil(best.left / 60);
  return { text: `${best.room} · ${mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`}`, active: true };
}

/** An aircon's running mode as a haze colour and a word, or null while it's off or unavailable. */
export function acMode(state) {
  const m = { cool: ['cool', 'Cooling'], heat: ['heat', 'Heating'], heat_cool: ['heatcool', 'Heat/cool'], auto: ['heatcool', 'Auto'],
    fan_only: ['fan', 'Fan only'], dry: ['dry', 'Drying'] }[state];
  return m ? { cls: m[0], label: m[1] } : null;
}

// ---- AC off timer pop-up ----
const acT = { room: '', preset: '', custom: 60 };
const isCustom = (o) => /custom/i.test(o ?? '');
/** Minutes in a preset's words: "30 minutes", "1 hour", "1.5 hours", "2 h", "1 h 30 min", "90 min". null if none. */
export function acMinutes(opt) {
  if (!opt || isCustom(opt)) return null;
  const h = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i.exec(opt);
  const m = /(\d+)\s*(?:m|min|mins|minute|minutes)\b/i.exec(opt);
  if (!h && !m) return null;
  return Math.round((h ? parseFloat(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0));
}
const durText = (mins) => (mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`);
function acTimerSheet(c) {
  const opts = (c.get('input_select.ac_timer_preset')?.attributes?.options ?? ['30 minutes', '1 hour', '2 hours', 'Custom']);
  const seg = (act, items, cur) => `<div class="seg wrap">${items.map(([v, label]) => `<button type="button" data-act="${act}" data-arg="${c.esc(v)}" aria-pressed="${v === cur}"${v === cur ? ' class="on"' : ''}>${c.esc(label)}</button>`).join('')}</div>`;
  const mins = acMinutes(acT.preset) ?? (isCustom(acT.preset) ? acT.custom : null);
  const now = Date.now();
  const running = AC_TIMERS.map(([room, id]) => {
    const s = c.get(id);
    const fin = Date.parse(s?.attributes?.finishes_at ?? '');
    const left = s?.state === 'active' && Number.isFinite(fin) ? Math.max(0, Math.ceil((fin - now) / 60000)) : null;
    const status = left != null ? `Off in ${durText(left)}` : s?.state === 'paused' ? `Paused · ${c.esc(s.attributes?.remaining ?? '')}` : 'Not set';
    return `<div class="tmrow${left != null ? ' on' : ''}"><span class="tmname">${c.esc(room)}</span><span class="tmleft num">${status}</span>${left != null || s?.state === 'paused' ? `<button type="button" class="btn ghost sm" data-act="act-cancel" data-arg="${id}">Cancel</button>` : ''}</div>`;
  }).join('');
  return `<h2>AC off timer</h2><p>Turns the aircon off when the time runs out.</p>
    <h3 class="sh">Room</h3>${seg('act-room', AC_TIMERS.map(([r]) => [r, r]), acT.room)}
    <h3 class="sh">Turn off in</h3>${seg('act-dur', opts.map((o) => [o, o]), acT.preset)}
    ${isCustom(acT.preset) ? `<div class="tstep"><button type="button" class="tbtn" data-act="act-custom" data-arg="-15" aria-label="15 minutes less">${c.ic('minus')}</button><b class="num">${durText(acT.custom)}</b><button type="button" class="tbtn" data-act="act-custom" data-arg="15" aria-label="15 minutes more">${c.ic('plus')}</button></div>` : ''}
    <div class="acts"><button class="tile b on" data-act="act-start"${mins == null && !acT.preset ? ' disabled' : ''}>${c.ic('timer')}${mins != null ? `Start: ${c.esc(acT.room)} off in ${durText(mins)}` : 'Start'}</button></div>
    <h3 class="sh">Timers</h3><div class="tmlist">${running}</div>`;
}

const homeclimate = {
  ids: [...new Set([...CLIMATE_ROOMS.flatMap((r) => [r[1], r[2]]), ...AVG_SOURCES, ...AC_TIMERS.map((t) => t[1]),
    'input_select.ac_timer_target', 'input_select.ac_timer_preset', 'script.ac_off_timer_start', 'script.ac_off_timer_cancel'])],
  render(c) {
    const avg = averageTemp(AVG_SOURCES.map((id) => num(c, id)));
    const band = avg == null ? '' : avg < 22 ? 'cool' : avg < 27 ? '' : 'hot';
    const timer = acTimerText(AC_TIMERS.map(([r, id]) => [r, c.get(id)]));
    const right = chip(c, { icon: 'thermo', text: avg == null ? 'No data' : `Average ${avg}°`, alert: band === 'hot' })
      + chip(c, { icon: 'timer', text: timer.text, on: timer.active, act: 'ac-timer' });
    // A running aircon's panel gets a soft haze in its mode's colour (blue cool, red heat, amber heat/cool,
    // teal fan only, violet dry) and the mode under its name, so it's clear at a glance which are on.
    const rooms = CLIMATE_ROOMS.map(([name, sensor, climate]) => {
      const mode = acMode(c.get(climate)?.state);
      const target = c.get(climate)?.attributes?.temperature;
      return panel(c, {
        title: name, icon: 'thermo', cls: mode ? `ac ac-${mode.cls}` : '',
        sub: mode ? `<span class="acmode">${mode.label}${target != null ? ` · ${c.H.halfDeg(target)}°` : ''}</span>` : '',
        body: `${mode ? '<span class="haze" aria-hidden="true"></span>' : ''}<div class="big num" style="font-size:52px">${num(c, sensor) != null ? c.H.halfDeg(num(c, sensor)) : '—'}<small style="font-size:22px">°</small></div><span class="sub">Room temperature</span>${climateBlock(c, climate)}`,
      });
    }).join('');
    return head(c, { icon: 'thermo', title: 'Climate', right: `<div class="seg">${right}</div>` }) + cols('repeat(4, minmax(0, 1fr))', rooms);
  },
  actions: {
    // AC off timer: pick a room and a duration (a preset, or Custom with + and −), then Start. The page starts the
    // room's timer itself (timer.start with the duration), so presets and custom times both work; the automation
    // that turns the aircon off when its timer finishes is unchanged. The Room and Duration input_selects are kept
    // in step so the Lovelace dashboard shows the same choice.
    'ac-timer'(_, c) {
      const t = c.get('input_select.ac_timer_target'), p = c.get('input_select.ac_timer_preset');
      acT.room = AC_TIMERS.some(([r]) => r === t?.state) ? t.state : AC_TIMERS[0][0];
      acT.preset = p?.state ?? '';
      acT.custom = acT.custom || 60;
      c.openLive(() => acTimerSheet(c));
    },
    'act-room'(room, c) { acT.room = room; c.call('input_select', 'select_option', { entity_id: 'input_select.ac_timer_target', option: room }).catch(() => {}); c.rerender(); },
    'act-dur'(opt, c) { acT.preset = opt; c.call('input_select', 'select_option', { entity_id: 'input_select.ac_timer_preset', option: opt }).catch(() => {}); c.rerender(); },
    'act-custom'(step, c) { acT.custom = Math.min(720, Math.max(15, acT.custom + Number(step))); c.rerender(); },
    'act-start'(_, c) {
      const id = AC_TIMERS.find(([r]) => r === acT.room)?.[1];
      const mins = acMinutes(acT.preset) ?? (isCustom(acT.preset) ? acT.custom : null);
      if (!id) return;
      // A preset we can't read (an unusual wording): fall back to the dashboard's own script.
      if (mins == null) { c.call('script', 'turn_on', { entity_id: 'script.ac_off_timer_start' }).catch(() => {}); return; }
      const hh = String(Math.floor(mins / 60)).padStart(2, '0'), mm = String(mins % 60).padStart(2, '0');
      c.call('timer', 'start', { entity_id: id, duration: `${hh}:${mm}:00` }).catch(() => {});
    },
    'act-cancel'(id, c) { c.call('timer', 'cancel', { entity_id: id }).catch(() => {}); },
  },
};

// ---- Security ----
const DOORS = [['binary_sensor.front_door_contact', 'Front'], ['binary_sensor.crimsafe_door_contact', 'Screen'], ['binary_sensor.garage_door_sensor_contact', 'Garage'],
  ['binary_sensor.hallwaydoorsensor_contact', 'Hallway'], ['binary_sensor.patio_door_contact', 'Patio'], ['binary_sensor.side_door_contact', 'Side'], ['binary_sensor.laundrydoorsensor_contact', 'Laundry']];
const CAMERAS = [['camera.driveway_live_view', 'Driveway'], ['camera.front_door_live_view_2', 'Front Door'], ['camera.garage_live_view', 'Garage'], ['camera.patio_live_view', 'Patio'],
  ['camera.backyard_live_view', 'Backyard'], ['camera.laundry_live_view', 'Laundry'], ['camera.side_live_view', 'Side Access']];
const SEC_BADGES = [['binary_sensor.patiopresencesensor_occupancy', 'Patio presence'], ['binary_sensor.patio_motion', 'Patio motion'], ['binary_sensor.backyard_motion', 'Backyard motion']];

function alarmPanel(c) {
  const id = 'alarm_control_panel.home_alarm';
  const a = c.H.alarmState(st(c, id));
  const unav = off(c, id);
  const b = (act, icon, text) => `<button class="abtn" data-act="${act}"${unav ? ' disabled' : ''}>${c.ic(icon)}${text}</button>`;
  return panel(c, { title: 'Home Alarm', icon: 'shield', sub: `<span class="${a.armed || a.alert ? '' : 'ok'}">${a.label}</span>`, cls: a.alert ? 'alert' : '',
    body: `<div class="btns" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${a.armed || a.alert ? b('alarm-disarm', 'lock', 'Disarm') : b('alarm-arm-home', 'home', 'Arm home') + b('alarm-arm-away', 'away', 'Arm away')}</div>` });
}

const security = {
  ids: [...DOORS.map((d) => d[0]), ...CAMERAS.map((d) => d[0]), ...SEC_BADGES.map((d) => d[0]), 'alarm_control_panel.home_alarm', 'cover.garage_door_v2', 'lock.front_door_lock'],
  render(c) {
    const open = DOORS.filter(([id]) => on(c, id)).length;
    const right = `<div class="seg">${SEC_BADGES.map(([id, name]) => chip(c, { icon: 'eye', text: `${name}: ${on(c, id) ? 'Detected' : off(c, id) ? 'Unavailable' : 'Clear'}`, on: on(c, id) })).join('')}</div>`;
    const cover = st(c, 'cover.garage_door_v2');
    const garage = panel(c, { title: 'Garage door', icon: 'garage', sub: cap(cover), cls: cover === 'open' || cover === 'opening' ? 'alert' : '',
      body: `<div class="seg"><button data-act="call-confirm" data-arg="cover.open_cover|cover.garage_door_v2">${twoTap(c, 'cover.open_cover|cover.garage_door_v2', 'Open')}</button><button data-act="call" data-arg="cover.stop_cover|cover.garage_door_v2">Stop</button><button data-act="close-garage">Close</button></div>` });
    const lk = st(c, 'lock.front_door_lock');
    const lock = panel(c, { title: 'Front door lock', icon: 'lock', sub: cap(lk), cls: lk === 'unlocked' || lk === 'open' ? 'alert' : '',
      body: `<div class="seg"><button data-act="call" data-arg="lock.lock|lock.front_door_lock">Lock</button><button data-act="call-confirm" data-arg="lock.unlock|lock.front_door_lock">${twoTap(c, 'lock.unlock|lock.front_door_lock', 'Unlock')}</button></div>` });
    const doors = panel(c, { title: 'Doors', icon: 'door', sub: open ? `${open} open` : 'All closed', body: grid(3, DOORS.map(([id, n]) => doorTile(c, id, n)).join('')) });
    const cams = panel(c, { title: 'Cameras', icon: 'camera', cls: 'fill', body: `<div class="camgrid">${CAMERAS.map(([id, n]) => camImg(c, id, n)).join('')}</div>` });
    return head(c, { icon: 'shield', title: 'Security & Access', right })
      + cols('minmax(0, 1fr) minmax(0, 1.45fr)', `<div class="stackv">${alarmPanel(c)}<div class="pair2">${garage}${lock}</div>${doors}</div>${cams}`);
  },
};

// ---- Living room ----
const PLAN = [['light.dining_light', 'Dining', 40, 40], ['light.tall_lamp', 'Lamp', 4, 61], ['light.kitchen_pendants', 'Pendants', 75, 39],
  ['light.kitchen_downlights', 'Downlights', 88, 21], ['light.kitchenled', 'Bench', 90, 66]];
const ROBBIE_BTNS = [['button.robbie_kitchen_clean', 'Kitchen'], ['button.robbie_media_clean', 'Media Room'], ['button.robbie_media_kitchen2', 'Media & Kitchen'],
  ['button.robbie_coffee_station_clean', 'Coffee Station'], ['button.robbie_tiled_area_clean', 'Mop Tiled Area']];
const LR_BADGES = [['binary_sensor.corridormotionsensor_occupancy', 'Corridor'], ['binary_sensor.hallwaymotionsensor_occupancy', 'Hallway'], ['binary_sensor.dining_sensor_vibration', 'Dining table']];

const livingRoom = {
  ids: [...PLAN.map((p) => p[0]), 'climate.living_room', 'vacuum.robbie', ...ROBBIE_BTNS.map((b) => b[0]), ...LR_BADGES.map((b) => b[0])],
  render(c) {
    const t = document.documentElement.dataset.theme;  // set by the sun (app.js applyTheme), else the tablet's setting
    const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const img = dark ? '/api/image/serve/cbbd3b4658275dd38c08c3e87ddacc41/512x512' : '/api/image/serve/4f7585416645db017d4cdb7d40e9bb2a/512x512';
    const pins = PLAN.map(([id, name, x, y]) => `<button class="pin b${on(c, id) ? ' on' : ''}" style="left:${x}%;top:${y}%" data-act="toggle" data-arg="${id}" data-hold="${id}" aria-label="${name}">${c.ic('bulb')}<span>${name}</span></button>`).join('')
      + `<button class="pin b${['off', 'unavailable'].includes(st(c, 'climate.living_room')) ? '' : ' on'}" style="left:8%;top:22%" data-act="go" data-arg="#homeclimate" aria-label="Aircon">${c.ic('snow')}<span>Aircon</span></button>`;
    const plan = panel(c, { title: 'Floor plan', icon: 'rooms', cls: 'fill', body: `<div class="plan"><img src="${img}" alt="Living, kitchen and dining floor plan">${pins}</div>` });
    const v = st(c, 'vacuum.robbie');
    const r = c.H.robbie(c.get);
    const robbie = panel(c, { title: 'Robbie', icon: 'robot', sub: r.label, cls: r.alert ? 'alert' : '',
      right: chip(c, { icon: 'chevron', text: 'Details', act: 'robbie' }),
      body: `<div class="seg"><button data-act="call" data-arg="vacuum.${v === 'cleaning' ? 'pause' : 'start'}|vacuum.robbie">${c.ic(v === 'cleaning' ? 'pause' : 'play')}${v === 'cleaning' ? 'Pause' : 'Start'}</button>
        <button data-act="call" data-arg="vacuum.return_to_base|vacuum.robbie">${c.ic('home')}Dock</button><button data-act="call" data-arg="vacuum.stop|vacuum.robbie">${c.ic('stop')}Stop</button></div>`
        + grid(1, ROBBIE_BTNS.map(([id, n]) => c.tile({ act: 'call', arg: `button.press|${id}`, icon: 'robot', name: n, sub: 'Clean' })).join('')) });
    const right = `<div class="seg">${LR_BADGES.map(([id, n]) => chip(c, { icon: 'eye', text: `${n}: ${on(c, id) ? 'Detected' : 'Clear'}`, on: on(c, id) })).join('')}</div>`;
    return head(c, { icon: 'sofa', title: 'Living, Kitchen & Dining', right }) + cols('minmax(0, 1.7fr) minmax(0, 1fr)', plan + robbie);
  },
};

// ---- Garage ----
function vehicle(c, { title, image, battery, tracker, onroad, charging, chips }) {
  const t = st(c, tracker);
  const place = !t || ['unknown', 'unavailable'].includes(t) ? 'Unknown' : t === 'home' ? 'Home' : t === 'not_home' ? 'Away' : t;
  const b = num(c, battery);
  const driving = on(c, onroad);
  return panel(c, { title, icon: 'car', sub: `${c.esc(place)} · ${driving ? 'Driving' : 'Parked'}`, cls: charging ? 'on' : '',
    body: `<img class="carimg" src="${image}" alt="${title}">
      <div class="kv"><span>Battery</span><span>${b != null ? `${Math.round(b)}%` : '—'}</span></div>${meter(b)}
      <div class="kv"><span>Charging</span><span>${charging ? 'Charging' : 'Not charging'}</span></div>${grid(2, chips)}` });
}

const garage = {
  ids: ['cover.garage_door_v2', 'light.garage_light', 'input_boolean.keep_garage_door_open', 'binary_sensor.tesla_at_home', 'binary_sensor.kia_at_home',
    'binary_sensor.garage_door_sensor_contact', 'binary_sensor.hallwaydoorsensor_contact', 'binary_sensor.garagemotionsensor_occupancy', 'sensor.garagemotionsensor_device_temperature',
    'camera.garage_live_view', 'sensor.sonic_battery', 'device_tracker.tesla', 'input_boolean.tesla_onroad', 'binary_sensor.sonic_charging', 'sensor.sonic_range_rated',
    'sensor.bluey_charge_energy_added', 'lock.bluey_lock', 'cover.bluey_trunk', 'input_number.kia_battery_estimate', 'device_tracker.kia_gps_location', 'input_boolean.kia_onroad',
    'sensor.kia_charger_power', 'sensor.kia_last_charge_added', 'switch.kia_charger'],
  render(c) {
    const cover = st(c, 'cover.garage_door_v2');
    const right = `<div class="seg">${chip(c, { icon: 'garage', text: `Door sensor: ${on(c, 'binary_sensor.garage_door_sensor_contact') ? 'Open' : 'Closed'}`, alert: on(c, 'binary_sensor.garage_door_sensor_contact') })}
      ${chip(c, { icon: 'door', text: `Hallway door: ${on(c, 'binary_sensor.hallwaydoorsensor_contact') ? 'Open' : 'Closed'}`, alert: on(c, 'binary_sensor.hallwaydoorsensor_contact') })}
      ${chip(c, { icon: 'eye', text: `Motion: ${on(c, 'binary_sensor.garagemotionsensor_occupancy') ? 'Detected' : 'Clear'}`, on: on(c, 'binary_sensor.garagemotionsensor_occupancy') })}
      ${chip(c, { icon: 'thermo', text: valueText(c, 'sensor.garagemotionsensor_device_temperature') })}</div>`;
    const door = panel(c, { title: 'Garage door', icon: 'garage', sub: `${cap(cover)} · cars: ${[on(c, 'binary_sensor.tesla_at_home') && 'Bluey', on(c, 'binary_sensor.kia_at_home') && 'Kia'].filter(Boolean).join(' & ') || 'none'}`,
      cls: cover === 'open' || cover === 'opening' ? 'alert' : '',
      body: `<div class="seg"><button data-act="call-confirm" data-arg="cover.open_cover|cover.garage_door_v2">${twoTap(c, 'cover.open_cover|cover.garage_door_v2', 'Open')}</button><button data-act="call" data-arg="cover.stop_cover|cover.garage_door_v2">Stop</button><button data-act="close-garage">Close</button></div>`
        + grid(2, toggleTile(c, 'light.garage_light', 'Light', 'downlight') + toggleTile(c, 'input_boolean.keep_garage_door_open', 'Keep open', 'garage'))
        + camImg(c, 'camera.garage_live_view', 'Garage') });
    const bluey = vehicle(c, { title: 'Bluey', image: '/api/image/serve/cdd510be49f2493bc87fd540c01cea69/512x512', battery: 'sensor.sonic_battery', tracker: 'device_tracker.tesla',
      onroad: 'input_boolean.tesla_onroad', charging: on(c, 'binary_sensor.sonic_charging'),
      chips: c.tile({ act: 'noop', icon: 'gauge', name: 'Range', sub: valueText(c, 'sensor.sonic_range_rated', true) })
        + c.tile({ act: 'noop', icon: 'bolt', name: 'Last charge', sub: valueText(c, 'sensor.bluey_charge_energy_added') })
        + c.tile({ act: 'call-confirm', arg: `lock.${st(c, 'lock.bluey_lock') === 'locked' ? 'unlock' : 'lock'}|lock.bluey_lock`, key: `lock.${st(c, 'lock.bluey_lock') === 'locked' ? 'unlock' : 'lock'}|lock.bluey_lock`, icon: 'lock', name: 'Lock', sub: cap(st(c, 'lock.bluey_lock')), alert: st(c, 'lock.bluey_lock') === 'unlocked' })
        + c.tile({ act: 'call-confirm', arg: 'cover.toggle|cover.bluey_trunk', key: 'cover.toggle|cover.bluey_trunk', icon: 'car', name: 'Boot', sub: cap(st(c, 'cover.bluey_trunk')), alert: st(c, 'cover.bluey_trunk') === 'open' }) });
    const kiaPower = num(c, 'sensor.kia_charger_power');
    const kia = vehicle(c, { title: 'Kia', image: '/api/image/serve/b0801eee9b5f2d6fcf7972d71f0d7711/512x512', battery: 'input_number.kia_battery_estimate', tracker: 'device_tracker.kia_gps_location',
      onroad: 'input_boolean.kia_onroad', charging: kiaPower != null && kiaPower > 10,
      chips: c.tile({ act: 'noop', icon: 'plug', name: 'Charge power', sub: valueText(c, 'sensor.kia_charger_power') })
        + c.tile({ act: 'noop', icon: 'bolt', name: 'Last charge', sub: valueText(c, 'sensor.kia_last_charge_added') })
        + toggleTile(c, 'switch.kia_charger', 'Charger', 'plug')
        + c.tile({ act: 'toggle', arg: 'input_boolean.kia_onroad', icon: 'car', name: 'On road', sub: on(c, 'input_boolean.kia_onroad') ? 'Driving' : 'Parked', on: on(c, 'input_boolean.kia_onroad') }) });
    return head(c, { icon: 'garage', title: 'Garage', right }) + cols('repeat(3, minmax(0, 1fr))', door + bluey + kia);
  },
};

// ---- Kids rooms ----
const kidTemp = (c, id) => { const v = num(c, id); return v === null ? valueText(c, id) : `${c.H.halfDeg(v)}°`; };
function kidPanel(c, { title, icon, chips, camera, climate }) {
  return panel(c, { title, icon, cls: 'fill kid', body: `<div class="seg">${chips}</div>${camImg(c, camera, title)}${climateBlock(c, climate, ['cool', 'heat', 'off'])}` });
}
const kidsroom = {
  ids: ['sensor.aarlo_temperature_samar_cam', 'binary_sensor.samar_room_occupancy_new', 'light.aarlo_samar_cam', 'light.tall_lamp', 'media_player.aarlo_samar_cam',
    'camera.aarlo_samar_cam', 'climate.samar_room', 'sensor.shanayaroomtemp_temperature', 'binary_sensor.shanaya_presence_sensor_presence',
    'input_boolean.shanaya_motion_detected', 'camera.shanaya_cam_live_view', 'climate.shanaya_room'],
  render(c) {
    const samar = kidPanel(c, { title: 'Samar Room', icon: 'kids', camera: 'camera.aarlo_samar_cam', climate: 'climate.samar_room',
      chips: chip(c, { icon: 'thermo', text: kidTemp(c, 'sensor.aarlo_temperature_samar_cam') })
        + chip(c, { icon: 'eye', text: on(c, 'binary_sensor.samar_room_occupancy_new') ? 'In room' : 'Empty', on: on(c, 'binary_sensor.samar_room_occupancy_new') })
        + chip(c, { icon: 'moon', text: 'Night light', on: on(c, 'light.aarlo_samar_cam'), act: 'toggle', arg: 'light.aarlo_samar_cam' })
        + chip(c, { icon: 'lamp', text: `Lamp ${on(c, 'light.tall_lamp') ? 'on' : 'off'}`, on: on(c, 'light.tall_lamp'), act: 'toggle', arg: 'light.tall_lamp' })
        + chip(c, { icon: 'music', text: `Noise ${st(c, 'media_player.aarlo_samar_cam') === 'playing' ? 'on' : 'off'}`, on: st(c, 'media_player.aarlo_samar_cam') === 'playing' }) });
    const shanaya = kidPanel(c, { title: 'Shanaya Room', icon: 'kids', camera: 'camera.shanaya_cam_live_view', climate: 'climate.shanaya_room',
      chips: chip(c, { icon: 'thermo', text: kidTemp(c, 'sensor.shanayaroomtemp_temperature') })
        + chip(c, { icon: 'eye', text: on(c, 'binary_sensor.shanaya_presence_sensor_presence') ? 'In room' : 'Empty', on: on(c, 'binary_sensor.shanaya_presence_sensor_presence') })
        + chip(c, { icon: 'kids', text: `Occupancy ${on(c, 'input_boolean.shanaya_motion_detected') ? 'on' : 'off'}`, on: on(c, 'input_boolean.shanaya_motion_detected'), act: 'toggle', arg: 'input_boolean.shanaya_motion_detected' }) });
    return head(c, { icon: 'kids', title: 'Kids Rooms' }) + cols('repeat(2, minmax(0, 1fr))', samar + shanaya);
  },
};

// ---- Outdoor ----
const outdoor = {
  ids: ['switch.patio_lights', 'light.backyard_light', 'binary_sensor.patio_door', 'binary_sensor.patiopresencesensor_occupancy', 'binary_sensor.patio_motion',
    'input_boolean.front_door', 'switch.sonoff_1000905c71', 'switch.sonoff_100053e676', 'light.driveway_light', 'switch.single_adaptor_pc190ha_socket_1',
    'binary_sensor.side_door_contact', 'binary_sensor.laundrydoorsensor_contact', 'input_boolean.keep_side_door_open', 'light.laundry_light'],
  render(c) {
    const front = c.H.frontDoor(c.get);
    const p1 = panel(c, { title: 'Backyard & Patio', icon: 'tree',
      sub: `Presence: ${on(c, 'binary_sensor.patiopresencesensor_occupancy') ? 'detected' : 'clear'} · motion: ${on(c, 'binary_sensor.patio_motion') ? 'detected' : 'clear'}`,
      body: grid(1, toggleTile(c, 'switch.patio_lights', 'Patio Lights', 'sparkle') + toggleTile(c, 'light.backyard_light', 'Spotlight', 'spot') + doorTile(c, 'binary_sensor.patio_door', 'Patio Door')) });
    const p2 = panel(c, { title: 'Front', icon: 'home',
      body: grid(1, c.tile({ act: 'front-toggle', icon: front.unlocked ? 'door' : 'lock', name: 'Front Door', sub: front.label, alert: front.alert, key: 'front-toggle' })
        + toggleTile(c, 'switch.sonoff_1000905c71', 'Door Downlight', 'downlight') + toggleTile(c, 'switch.sonoff_100053e676', 'Outdoor Lights', 'bulb')
        + toggleTile(c, 'light.driveway_light', 'Driveway', 'spot') + toggleTile(c, 'switch.single_adaptor_pc190ha_socket_1', 'Outdoor Plug', 'plug')) });
    const p3 = panel(c, { title: 'Side & Laundry', icon: 'door',
      body: grid(1, doorTile(c, 'binary_sensor.side_door_contact', 'Side Door') + doorTile(c, 'binary_sensor.laundrydoorsensor_contact', 'Laundry Door')
        + toggleTile(c, 'input_boolean.keep_side_door_open', 'Keep Side Door Open', 'door') + toggleTile(c, 'light.laundry_light', 'Laundry Spotlight', 'spot')) });
    return head(c, { icon: 'tree', title: 'Outdoor' }) + cols('repeat(3, minmax(0, 1fr))', p1 + p2 + p3);
  },
};

// ---- Laundry ----
export function dryingText(weather) {
  const w = weather?.state;
  const h = parseFloat(weather?.attributes?.humidity) || 0;
  const r = parseFloat(weather?.attributes?.rain_rate) || 0;
  if (['rainy', 'pouring', 'snowy', 'snowy-rainy', 'lightning-rainy', 'hail'].includes(w) || r > 0 || h > 75) return { text: 'Drying: poor, use the dryer', level: 'bad' };
  if (h > 60) return { text: 'Drying: OK', level: 'mid' };
  return { text: 'Drying: good', level: 'good' };
}
const LEAK = 'binary_sensor.0x0c2a6ffffe3be7d5_water_leak';
const fmtDate = (c, id) => { const s = st(c, id); const t = Date.parse(s); return Number.isFinite(t) ? new Date(t).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '—'; };

// ---- Laundry: animated washer and dryer ----
// Original drawing in Soft Stone. One data-phase attribute (off, wash, rinse, spin, dry, cooling, pause, end) drives
// CSS-only motion around the drum; the approach is inspired by sionetta/wm_animated_ha_card (MIT), no code copied.
const CLOTHES = [['#d9534f', 'M40 96c10-14 30-16 40-4 6 8-2 20-16 20-14 0-28-6-24-16z'], ['#4f8fc9', 'M80 104c12-10 32-6 34 8 1 10-14 14-26 10-10-3-14-12-8-18z'],
  ['#e8b84a', 'M52 112c8-6 22-4 26 4 3 7-6 12-16 11-9-1-14-9-10-15z'], ['#e7e1d6', 'M88 84c8-8 22-6 24 4 1 8-10 11-18 9-8-2-11-8-6-13z']];
function machineArt(kind, phase, progress, display) {
  const holes = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<circle cx="${(78 + Math.cos(a) * 64).toFixed(1)}" cy="${(78 + Math.sin(a) * 64).toFixed(1)}" r="3"/>`; }).join('');
  const cloth = CLOTHES.map(([col, d]) => `<path d="${d}" fill="${col}"/>`).join('');
  const bubbles = Array.from({ length: 9 }, (_, i) => `<circle cx="${32 + (i * 11) % 92}" cy="${118 + (i % 3) * 8}" r="${2 + (i % 3)}" style="animation-delay:${(i * 0.27).toFixed(2)}s"/>`).join('');
  const lint = Array.from({ length: 6 }, (_, i) => `<circle cx="${40 + i * 15}" cy="${110 - (i % 2) * 14}" r="1.8" style="animation-delay:${(i * 0.5).toFixed(1)}s"/>`).join('');
  return `<div class="lmach ${kind}" data-phase="${phase}" style="--p:${progress}" aria-hidden="true"><div class="lbody"></div>
    <div class="lbar"><div class="lcd"><span class="num">${display}</span><span class="ldot"></span></div><div class="knob"></div></div>
    <div class="ldoor"><svg class="lring" viewBox="0 0 224 224"><circle class="track" cx="112" cy="112" r="100"/><circle class="prog" cx="112" cy="112" r="100"/></svg>
      <div class="lwell"><div class="lglass"><svg viewBox="0 0 156 156">
        <defs><radialGradient id="lheat-${kind}" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".55"/><stop offset="1" stop-color="#ff6a1f" stop-opacity="0"/></radialGradient></defs>
        <g class="heat"><circle cx="78" cy="78" r="78" fill="url(#lheat-${kind})"/></g><g class="holes">${holes}</g><g class="laundry">${cloth}</g>
        <g class="water"><path class="wave" d="M0 92 q19.5 -8 39 0 t39 0 t39 0 t39 0 t39 0 t39 0 V160 H0z"/></g><g class="bubbles">${bubbles}</g>
        <g class="blur"><circle cx="78" cy="78" r="44" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="22" stroke-dasharray="40 30"/></g><g class="lint">${lint}</g>
      </svg><span class="shine"></span></div></div></div></div>`;
}
function laundryPanel(c, { kind, title, statusId, endId, durId, startId, kv, toggles }) {
  const m = c.H.machine(c.get, statusId, endId);
  const phase = c.H.laundryPhase(st(c, statusId), kind);
  const prog = phase === 'end' ? 1 : phase === 'off' ? 0 : c.H.laundryProgress(st(c, endId), st(c, durId)) ?? 0;
  const left = Date.parse(st(c, endId) ?? '');
  const mins = Number.isFinite(left) ? Math.max(0, Math.ceil((left - Date.now()) / 60000)) : null;
  const display = phase === 'off' ? '--:--' : phase === 'end' ? 'End' : mins != null && mins > 0 ? `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}` : '-:--';
  const steps = kind === 'washer' ? [['wash', 'Wash'], ['rinse', 'Rinse'], ['spin', 'Spin']] : [['dry', 'Dry'], ['cooling', 'Cool']];
  const at = steps.findIndex(([k]) => k === phase);
  const stepsHtml = `<div class="lsteps">${steps.map(([k, n], i) => `<span class="${phase === 'end' || (at > i) ? 'done' : at === i ? 'now' : ''}">${n}</span>`).join('')}</div>`;
  return `<section class="panel b lpanel${m.on ? ' running' : ''}">${machineArt(kind, phase, prog.toFixed(3), display)}
    <div class="lside"><h2>${title}</h2><div class="lstate${m.on && phase !== 'end' ? '' : ' idle'}">${c.esc(phase === 'end' ? 'Finished' : m.label)}</div>${stepsHtml}
      <div class="lkv">${kv.map(([k, v]) => `<div><small>${k}</small><b class="num">${v}</b></div>`).join('')}</div>${toggles}</div></section>`;
}

const laundry = {
  ids: ['weather.north_lakes_weather', LEAK, 'binary_sensor.laundrydoorsensor_contact', 'sensor.washer_current_status', 'sensor.washer_remaining_time', 'sensor.laundry_plug_energy',
    'input_number.energy_rate_day', 'input_number.wm_last_duration', 'input_datetime.wm_last_start', 'automation.washing_completed_notification',
    'sensor.dryer_current_status', 'sensor.dryer_remaining_time', 'switch.dryer_power', 'input_number.dm_last_duration', 'input_datetime.dm_last_start', 'automation.washing_machine_finished_announcement'],
  render(c) {
    const dry = dryingText(c.get('weather.north_lakes_weather'));
    const right = `<div class="seg">${chip(c, { icon: dry.level === 'bad' ? 'rain' : 'sun', text: dry.text, alert: dry.level === 'bad', on: dry.level === 'good' })}
      ${chip(c, { icon: 'drop', text: on(c, LEAK) ? 'Water leak' : 'No leak', alert: on(c, LEAK) })}
      ${chip(c, { icon: 'door', text: `Laundry door: ${on(c, 'binary_sensor.laundrydoorsensor_contact') ? 'Open' : 'Closed'}`, alert: on(c, 'binary_sensor.laundrydoorsensor_contact') })}</div>`;
    const energy = num(c, 'sensor.laundry_plug_energy');
    const rate = num(c, 'input_number.energy_rate_day');
    const washer = laundryPanel(c, { kind: 'washer', title: 'Washer', statusId: 'sensor.washer_current_status', endId: 'sensor.washer_remaining_time', durId: 'input_number.wm_last_duration',
      kv: [['Last run', `${num(c, 'input_number.wm_last_duration') ?? '—'} min`], ['Last started', fmtDate(c, 'input_datetime.wm_last_start')],
        ['Energy', energy != null ? `${energy} ${unit(c, 'sensor.laundry_plug_energy')}` : '—'], ['Cost', energy != null && rate != null ? `$${(energy * rate).toFixed(2)}` : '—']],
      toggles: grid(1, toggleTile(c, 'automation.washing_completed_notification', 'Notify when done', 'megaphone')) });
    const dryer = laundryPanel(c, { kind: 'dryer', title: 'Dryer', statusId: 'sensor.dryer_current_status', endId: 'sensor.dryer_remaining_time', durId: 'input_number.dm_last_duration',
      kv: [['Last run', `${num(c, 'input_number.dm_last_duration') ?? '—'} min`], ['Last started', fmtDate(c, 'input_datetime.dm_last_start')]],
      toggles: grid(1, toggleTile(c, 'switch.dryer_power', 'Dryer power', 'plug') + toggleTile(c, 'automation.washing_machine_finished_announcement', 'Notify when done', 'megaphone')) });
    return head(c, { icon: 'washer', title: 'Laundry', right }) + cols('repeat(2, minmax(0, 1fr))', washer + dryer);
  },
};

// ---- Music: the Music Assistant panel, embedded so the tab bar stays to come back ----
const music = {
  ids: [],
  render(c) {
    return head(c, { icon: 'music', title: 'Music', right: `<a class="btn line b" href="${c.musicPanel}" style="display:flex;align-items:center;text-decoration:none;color:inherit">Open full screen</a>` })
      + `<div class="vbody"><iframe class="embed b" src="${c.musicPanel}" title="Music Assistant" allow="autoplay; fullscreen"></iframe></div>`;
  },
};

export const VIEWS = { lights, homeclimate, security, 'living-room': livingRoom, garage, kidsroom, outdoor, laundry, music, 'energy-dashboard': energyHud };
export const viewEntityIds = () => [...new Set(Object.values(VIEWS).flatMap((v) => v.ids))];
