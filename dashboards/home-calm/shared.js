// SuPar Home, calm redesign mock-ups: shared sample data and behaviour (static, no network).
// Each option page supplies its own markup and CSS; this file fills [data-*] hooks and runs the pop-ups.

const ICONS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 9.5V20h5v-5h4v5h5V9.5"/>',
  rooms: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h9M12 3v18M16 12v4"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  thermo: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>',
  shield: '<path d="m12 3 8 3.5V12c0 4.6-3.3 8.3-8 9-4.7-.7-8-4.4-8-9V6.5z"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  megaphone: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".9"/>',
  robot: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v3"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 18v2M19 18v2"/>',
  kids: '<circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="9" r="2"/><path d="M4 20v-4a4 4 0 0 1 8 0v4M13 20v-3a3 3 0 0 1 6 0v3"/>',
  garage: '<path d="M3 9.5 12 4l9 5.5V20H3z"/><path d="M7 20v-8h10v8M7 14.5h10M7 17h10"/>',
  tree: '<path d="M12 21v-5"/><path d="M12 3c-3.5 0-6 3-6 6.5 0 3 2.5 5.5 6 5.5s6-2.5 6-5.5C18 6 15.5 3 12 3z"/>',
  washer: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M7.5 6h1M11 6h1"/>',
  tv: '<rect x="2.5" y="4.5" width="19" height="13" rx="2"/><path d="M8 21h8"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/>',
  pendant: '<path d="M12 2v6"/><path d="M6 14a6 6 0 0 1 12 0z"/><path d="M10.5 17a1.5 1.5 0 0 0 3 0"/>',
  lamp: '<path d="M8 3h8l3 8H5z"/><path d="M12 11v9M8 21h8"/>',
  downlight: '<path d="M5 6h14"/><path d="M7 6a5 5 0 0 0 10 0"/><path d="M9 15l-1 2M15 15l1 2M12 15.5V18"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  car: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/><path d="M5 12h14"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  door: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><circle cx="15" cy="12" r=".9"/>',
  bin: '<path d="M4 6h16M9 6V4h6v2"/><path d="M6 6l1 15h10l1-15"/><path d="M10 10v7M14 10v7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cloudsun: '<path d="M8 3v1.5M3.5 7.5H2M4.6 4.1l1 1M12.4 4.1l-1 1"/><path d="M5 11a4 4 0 0 1 7.6-1.7"/><path d="M8 20h10a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 9 12.5 3.8 3.8 0 0 0 8 20z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  tower: '<path d="M12 2 7 22M12 2l5 20M8.5 15h7M9.8 9.5h4.4M5 6h14"/>',
  dryer: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M10 12c1-1 3 1 4 0"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  next: '<path d="M6 5l9 7-9 7zM18 5v14"/>',
  prev: '<path d="M18 5l-9 7 9 7zM6 5v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  volume: '<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 20.5h1M20.5 14v1"/>',
  sunset: '<path d="M3 18h18M6 14a6 6 0 0 1 12 0"/><path d="M12 4v3M4.6 7.6l2 2M19.4 7.6l-2 2M8 21h8"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  back: '<path d="M20 6H9l-6 6 6 6h11z"/><path d="m12.5 9.5 5 5M17.5 9.5l-5 5"/>',
  gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 17 4-5"/>',
  recycle: '<path d="M7 19H4.5a1.8 1.8 0 0 1-1.5-2.7l2.6-4.5M10 5.6l1-1.8a1.8 1.8 0 0 1 3 0l2.6 4.5M17 19h2.5a1.8 1.8 0 0 0 1.5-2.7L19.4 13"/><path d="m14 16-3 3 3 3M8.5 8.5 7.4 12.6 3.3 11.5M15.5 8.5l4.1-1.1 1.1 4.1"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19 13 11"/>',
};

// ---------------------------------------------------------------- sample data
const HOME = {
  people: [
    { id: 'sushen', name: 'Sushen', initial: 'S', home: true, where: 'Home', battery: 85 },
    { id: 'paro', name: 'Paro', initial: 'P', home: false, where: 'At work', battery: 67 },
  ],
  lights: [
    { id: 'kitchen', name: 'Kitchen pendants', short: 'Kitchen', room: 'Kitchen', icon: 'pendant', on: false, b: 80, fav: true },
    { id: 'dining', name: 'Dining', short: 'Dining', room: 'Dining', icon: 'pendant', on: false, b: 70, fav: true },
    { id: 'bedroom', name: 'Bedroom downlights', short: 'Bedroom', room: 'Main bedroom', icon: 'downlight', on: true, b: 45, fav: true },
    { id: 'lamp', name: 'Tall lamp', short: 'Tall lamp', room: 'Living', icon: 'lamp', on: false, b: 60, fav: true },
    { id: 'corridor', name: 'Corridor', short: 'Corridor', room: 'Hall', icon: 'downlight', on: false, b: 100, fav: true },
    { id: 'hallway', name: 'Hallway', short: 'Hallway', room: 'Hall', icon: 'downlight', on: false, b: 100, fav: true },
    { id: 'living', name: 'Living ceiling', room: 'Living', icon: 'downlight', on: false, b: 100 },
    { id: 'kids', name: 'Kids room', room: 'Kids', icon: 'downlight', on: false, b: 30 },
    { id: 'garage', name: 'Garage light', room: 'Garage', icon: 'bulb', on: false, b: 100 },
    { id: 'porch', name: 'Porch', room: 'Outdoor', icon: 'bulb', on: false, b: 100 },
    { id: 'patio', name: 'Patio string lights', room: 'Outdoor', icon: 'sparkle', on: false, b: 100 },
    { id: 'laundry', name: 'Laundry', room: 'Laundry', icon: 'bulb', on: false, b: 100 },
  ],
  rooms: [
    { name: 'Living', icon: 'sofa', sub: 'All off · 26°' },
    { name: 'Kids', icon: 'kids', sub: 'Shanaya in · all off' },
    { name: 'Garage', icon: 'garage', sub: 'Door closed · light off' },
    { name: 'Outdoor', icon: 'tree', sub: 'All off · patio closed' },
    { name: 'Laundry', icon: 'washer', sub: 'Washer and dryer idle' },
    { name: 'Media', icon: 'tv', sub: 'TV off' },
  ],
  calendar: [
    { day: 'Wed', date: '2', title: 'Swim class, Samar and Shanaya', when: '4:30 pm · Rackley Swimming' },
    { day: 'Thu', date: '3', title: 'Care plan with Navali', when: '2:30 pm · Murrumba Downs Medical' },
    { day: 'Fri', date: '4', title: 'Day off work', when: 'All day' },
  ],
  energy: { solar: 2.9, home: 0.894, export: 2.0, today: 0.82, sold: 0.55, bill: 76.72, estimate: 153.44, rate: 0.38, self: 100 },
  cars: [
    { name: 'Sorento', make: 'Kia Sorento PHEV', body: 'suv', paint: '#b9bcc0', where: 'Home', charge: 100, state: 'Not charging', moving: 'Parked',
      stats: [ ['plug', 'Charge power', '0 W'], ['bolt', 'Last charge', '6.7 kWh'], ['plug', 'Charger', 'Off', 'kia-charger'], ['car', 'On road', 'Parked'], ['home', 'Location', 'At home'] ] },
    { name: 'Bluey', make: 'Tesla Model 3', body: 'sedan', paint: '#24459a', where: 'Home', charge: 50, state: 'Not charging', moving: 'Parked',
      stats: [ ['gauge', 'Range', '202.9 km'], ['bolt', 'Last charge', '21.9 kWh'], ['lock', 'Lock', 'Locked', 'bluey-lock'], ['car', 'Boot', 'Closed'], ['plug', 'Charger', 'Idle'] ] },
  ],
  weather: { temp: 25, text: 'Partly cloudy', place: 'Griffin', hi: 29, lo: 21, icon: 'cloudsun' },
  alarm: 'Disarmed',
  festive: false,
  robbie: 'Docked',
  garage: 'Closed',
  keepGarage: false,
  bins: { list: [ ['General', '#c8372b'], ['Recycling', '#e3b21c'] ], day: null }, // day: demo override (1 Mon, 2 Tue, other)
  lock: 'Locked',
  doors: [ { n: 'Front', open: false }, { n: 'Screen', open: false }, { n: 'Garage', open: false }, { n: 'Hallway', open: false }, { n: 'Patio', open: false }, { n: 'Side', open: false }, { n: 'Laundry', open: false } ],
  cameras: [ { n: 'Driveway', at: '5:06 pm', f: 'hue-rotate(-20deg) saturate(1.2)' }, { n: 'Front door', at: '5:06 pm', f: 'none' }, { n: 'Garage', at: '5:04 pm', f: 'hue-rotate(180deg) saturate(.7)' },
    { n: 'Patio', at: '5:06 pm', f: 'sepia(.4) saturate(1.3)' }, { n: 'Backyard', at: '5:06 pm', f: 'hue-rotate(60deg) saturate(1.4)' }, { n: 'Laundry', at: '5:04 pm', f: 'grayscale(.6) brightness(1.1)' }, { n: 'Side access', at: '5:04 pm', f: 'grayscale(1) brightness(.45)' } ],
  motion: [ { n: 'Patio presence', on: true }, { n: 'Patio motion', on: true }, { n: 'Backyard motion', on: false } ],
  media: { playing: true, title: 'How to Make Gravy', artist: 'Paul Kelly', where: 'Kitchen speaker', vol: 35 },
  climate: { mode: 'off', set: 24, room: 27 },
  level: 'calm', // calm | warn | urgent (demo cycles these)
};

const ALERTS = {
  calm: null,
  warn: { lead: 'The garage has been open 12 minutes.', rest: 'Everything else is settled.', act: 'Close garage', done: 'Garage closed.', more: [['keep-garage', 'Keep garage open'], ['snooze', 'Snooze 30 min']] },
  urgent: { lead: 'The front door is unlocked and open.', rest: 'Since 4:11 pm, with Sushen home.', act: 'Lock front door', done: 'Front door locked.' },
};

// ---------------------------------------------------------------- helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = (k, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const set = (sel, v, prop = 'textContent') => $$(sel).forEach((n) => { if (n[prop] !== v) n[prop] = v; });
const light = (id) => HOME.lights.find((l) => l.id === id);
const lightsOn = () => HOME.lights.filter((l) => l.on).length;

function injectIcons() {
  const defs = Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs}</svg>`);
}

function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.documentElement.style.setProperty('--fit', String(s));
}

// ---------------------------------------------------------------- theme
const THEMES = ['auto', 'light', 'dark'];
function setTheme(t) {
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('home-calm-theme', t); } catch {}
  set('[data-theme-label]', t === 'auto' ? 'Auto' : t[0].toUpperCase() + t.slice(1));
}
const cycleTheme = () => setTheme(THEMES[(THEMES.indexOf(document.documentElement.getAttribute('data-theme') || 'auto') + 1) % 3]);

// ---------------------------------------------------------------- clock
function clocks() {
  const now = new Date();
  const f = (tz, o) => now.toLocaleString('en-AU', { timeZone: tz, ...o });
  const hm = f('Australia/Brisbane', { hour: 'numeric', minute: '2-digit', hour12: true });
  set('[data-clock]', hm.replace(/\s?(am|pm)$/i, ''));
  set('[data-ampm]', /pm/i.test(hm) ? 'pm' : 'am');
  set('[data-date]', f('Australia/Brisbane', { weekday: 'long', day: 'numeric', month: 'long' }));
  set('[data-date-short]', f('Australia/Brisbane', { weekday: 'short', day: 'numeric', month: 'short' }));
  set('[data-india]', f('Asia/Kolkata', { hour: 'numeric', minute: '2-digit', hour12: true }));
  set('[data-austin]', f('America/Chicago', { hour: 'numeric', minute: '2-digit', hour12: true }));
  const h = Number(f('Australia/Brisbane', { hour: 'numeric', hourCycle: 'h23' }));
  set('[data-greeting]', h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
}

// ---------------------------------------------------------------- status sentence (the hero)
function statusParts() {
  const a = ALERTS[HOME.level];
  if (a) return { level: HOME.level, lead: a.lead, rest: a.rest, act: a.act, more: a.more || [] };
  const [s, p] = HOME.people;
  const people = s.home && p.home ? "Everyone's home" : s.home ? `${s.name}'s home and ${p.name}'s ${p.where.toLowerCase()}` : p.home ? `${p.name}'s home and ${s.name}'s out` : 'Nobody is home';
  const e = HOME.energy;
  const sun = e.solar > e.home ? 'the sun is running the house' : 'the house is on the grid';
  return { level: 'calm', lead: 'All clear.', rest: `${people}, and ${sun}.` };
}
function renderStatus() {
  const st = statusParts();
  document.documentElement.dataset.level = st.level;
  $$('[data-status]').forEach((n) => {
    n.innerHTML = `<span class="lead">${st.lead}</span> <span class="rest">${st.rest}</span>`;
  });
  $$('[data-status-more]').forEach((box) => {
    const html = (st.more || []).map(([k, t]) => `<button class="btn ghost" type="button" data-alert-act="${k}"><span>${t}</span></button>`).join('');
    if (box.innerHTML !== html) box.innerHTML = html;
  });
  $$('[data-status-act]').forEach((b) => {
    b.hidden = !st.act;
    if (st.act && !b.dataset.armed) b.querySelector('span').textContent = st.act;
  });
  set('[data-level-word]', st.level === 'calm' ? 'All clear' : st.level === 'warn' ? 'Needs a look' : 'Act now');
}

// ---------------------------------------------------------------- live values
function renderValues() {
  const e = HOME.energy;
  set('[data-lights-on]', String(lightsOn()));
  set('[data-lights-word]', lightsOn() === 1 ? 'light on' : 'lights on');
  set('[data-solar]', `${e.solar.toFixed(1)} kW`);
  set('[data-home-w]', `${Math.round(e.home * 1000)} W`);
  set('[data-export]', `${e.export.toFixed(1)} kW`);
  set('[data-today]', `$${e.today.toFixed(2)}`);
  set('[data-alarm]', HOME.alarm);
  set('[data-garage]', HOME.garage);
  set('[data-garage-act]', HOME.garage === 'Closed' ? 'Open' : 'Close');
  set('[data-lock]', HOME.lock);
  set('[data-lock-act]', HOME.lock === 'Locked' ? 'Unlock' : 'Lock');
  $$('[data-garage-row]').forEach((n) => n.classList.toggle('alert', HOME.garage === 'Open' && !HOME.keepGarage));
  set('[data-garage]', HOME.garage === 'Open' && HOME.keepGarage ? 'Open · kept open' : HOME.garage);
  HOME.cars.forEach((c) => c.stats.forEach(([, , v, ctl]) => { if (ctl) set(`[data-ctl="${ctl}"]`, v); }));
  $$('[data-alarm-btn]').forEach((n) => { const off = HOME.alarm === 'Disarmed'; n.textContent = off ? 'Arm' : 'Disarm'; n.dataset.arg = off ? 'Arm home' : 'Disarm'; });
  const bins = binsToday();
  $$('[data-bins]').forEach((n) => {
    n.hidden = !bins; if (!bins) return;
    n.dataset.level = bins.level; n.setAttribute("aria-label", `${bins.title}: ${HOME.bins.list.map((b) => b[0]).join(" and ")}. ${bins.sub}`);
    const html = `<span class="bimgs">${HOME.bins.list.map(([, lid]) => binArt(lid)).join('')}</span><span><b>${bins.title}</b><small>${bins.sub}</small></span>`;
    if (n.innerHTML !== html) n.innerHTML = html;
  });
  $$('[data-lock-row]').forEach((n) => n.classList.toggle('alert', HOME.lock === 'Unlocked'));
  set('[data-robbie]', HOME.robbie);
  set('[data-festive]', HOME.festive ? 'On' : 'Off');
  set('[data-temp]', `${HOME.weather.temp}°`);
  set('[data-weather]', HOME.weather.text);
  set('[data-media-title]', HOME.media.title);
  set('[data-media-artist]', HOME.media.artist);
  $$('[data-light]').forEach((n) => {
    const l = light(n.dataset.light); n.classList.toggle('on', l.on); n.setAttribute('aria-pressed', String(l.on));
    n.style.setProperty('--b', String(l.on ? l.b / 100 : 0));
    const s = $('.st', n); if (s) s.textContent = l.on ? `${l.b}%` : 'Off';
  });
  $$('[data-person]').forEach((n) => {
    const p = HOME.people.find((x) => x.id === n.dataset.person); n.classList.toggle('home', p.home);
    const w = $('.where', n); if (w) w.textContent = p.where;
  });
  $$('[data-toggle-festive]').forEach((n) => { n.classList.toggle('on', HOME.festive); n.setAttribute('aria-pressed', String(HOME.festive)); });
  $$('[data-robbie-btn]').forEach((n) => n.classList.toggle('on', HOME.robbie === 'Cleaning'));
  $$('[data-media-btn]').forEach((n) => n.classList.toggle('on', HOME.media.playing));
  $$('[data-alarm-chip]').forEach((n) => n.classList.toggle('armed', HOME.alarm !== 'Disarmed'));
  // sheet controls
  $$('[data-sw]').forEach((n) => {
    const [kind, id] = n.dataset.sw.split(':');
    const on = kind === 'light' ? light(id).on : false;
    n.setAttribute('aria-checked', String(on)); n.classList.toggle('on', on);
    const row = n.closest('.row'); if (row) { row.classList.toggle('on', on); const r = $('input[type=range]', row); if (r) r.disabled = !on; const s = $('.rs', row); if (s) s.textContent = on ? `${light(id).b}%` : 'Off'; }
  });
}
// Alert level and the doors it is about stay in step both ways.
function fromLevel() {
  HOME.keepGarage = false; HOME.garage = HOME.level === 'warn' ? 'Open' : 'Closed'; HOME.doors[2].open = HOME.level === 'warn';
  HOME.lock = HOME.level === 'urgent' ? 'Unlocked' : 'Locked'; HOME.doors[0].open = HOME.level === 'urgent';
}
function toLevel() { if (HOME.garage === 'Closed') HOME.keepGarage = false; HOME.level = HOME.lock === 'Unlocked' ? 'urgent' : HOME.garage === 'Open' && !HOME.keepGarage ? 'warn' : 'calm'; HOME.doors[0].open = HOME.lock === 'Unlocked' && HOME.doors[0].open; }
function binsToday() {
  const wd = HOME.bins.day ?? new Date().toLocaleDateString('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short' });
  const d = typeof wd === 'number' ? wd : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);

  if (d === 1) return { level: 'due', title: 'Bins due tomorrow', sub: "Put them out tonight" };
  if (d === 2) return { level: 'out', title: 'Keep bins out', sub: "Collected today" };
  return null;
}
// A wheelie bin with its lid colour.
const binArt = (lid) => `<svg class="wbin" viewBox="0 0 32 40" aria-hidden="true"><path d="M5 9h22l-2.2 25.5a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8z" fill="#3f4a44"/><path d="M3 6.5h26a1 1 0 0 1 1 1V10H2V7.5a1 1 0 0 1 1-1z" fill="${lid}"/><rect x="12" y="3.5" width="8" height="3" rx="1.2" fill="${lid}"/><circle cx="10" cy="36.5" r="2.6" fill="#1d1a18"/><circle cx="22" cy="36.5" r="2.6" fill="#1d1a18"/><path d="M11 15v14M16 15v14M21 15v14" stroke="rgba(255,255,255,.14)" stroke-width="1.4"/></svg>`;
function render() { renderStatus(); renderValues(); }

// ---------------------------------------------------------------- favourites (markup shared, styling per option)
function renderFavourites() {
  $$('[data-fav-lights]').forEach((box) => {
    box.innerHTML = HOME.lights.filter((l) => l.fav).map((l) => `
      <button class="light" data-light="${l.id}" aria-pressed="false" type="button">
        <span class="lamp">${icon(l.icon)}</span>
        <span class="nm">${l.short}</span><span class="st">Off</span>
      </button>`).join('');
  });
}

// ---------------------------------------------------------------- toast
let toastT;
function toast(msg) {
  const t = $('[data-toast]'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------------------------------------------------------------- confirm (tap twice for risky actions)
function confirmTap(btn, run) {
  if (btn.dataset.armed) {
    clearTimeout(Number(btn.dataset.armed)); delete btn.dataset.armed; btn.classList.remove('armed');
    const s = $('.cl', btn) || $('span', btn) || btn; s.textContent = btn.dataset.label; run(); return;
  }
  const s = $('.cl', btn) || $('span', btn) || btn;
  btn.dataset.label = s.textContent; s.textContent = 'Tap again'; btn.classList.add('armed');
  btn.dataset.armed = String(setTimeout(() => { delete btn.dataset.armed; btn.classList.remove('armed'); s.textContent = btn.dataset.label; }, 3000));
}

// ---------------------------------------------------------------- pop-ups
const row = (ic, title, sub, ctrl = '', extra = '') => `<div class="row ${extra}">${icon(ic)}<div class="rt"><b>${title}</b><small>${sub}</small></div>${ctrl}</div>`;
const sw = (key, label) => `<button class="switch" role="switch" aria-checked="false" aria-label="${label}" data-sw="${key}" type="button"><i></i></button>`;
const camArt = () => `<svg class="cam-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="camsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4c4"/><stop offset="1" stop-color="#d8d2c4"/></linearGradient></defs>
  <rect width="400" height="240" fill="url(#camsky)"/><rect x="0" y="120" width="400" height="120" fill="#8d8476"/>
  <rect x="210" y="20" width="190" height="220" fill="#b9b1a3"/><rect x="236" y="54" width="92" height="186" fill="#4c4038"/>
  <rect x="244" y="62" width="76" height="170" fill="#5d4f45"/><circle cx="310" cy="150" r="3.5" fill="#d6b56a"/>
  <path d="M30 240c8-60 30-92 60-104 10 30 4 70-6 104z" fill="#6f7a5a"/><path d="M60 240c14-44 40-70 70-76-2 30-16 58-30 76z" fill="#808b66"/>
  <rect x="0" y="228" width="400" height="12" fill="#00000022"/></svg>`;

// Side-view car drawings stand in for real photos (none are in the repo).
function carArt(c) {
  const suv = c.body === 'suv';
  const bodyPath = suv
    ? 'M30 118 L34 92 Q38 80 52 78 L96 74 L130 46 Q138 40 150 40 L262 40 Q276 40 284 50 L308 78 L352 84 Q372 88 374 104 L376 118 Z'
    : 'M24 120 L28 100 Q32 90 46 88 L104 80 L148 54 Q158 48 172 48 L246 48 Q262 48 274 58 L306 82 L356 90 Q376 94 376 110 L376 120 Z';
  const glass = suv
    ? 'M106 76 L136 50 Q140 46 148 46 L196 46 L196 76 Z M204 46 L258 46 Q270 46 278 54 L298 76 L204 76 Z'
    : 'M116 82 L154 58 Q160 54 170 54 L212 54 L212 82 Z M220 54 L244 54 Q256 54 266 62 L292 84 L220 82 Z';
  const wy = suv ? 118 : 120, r = suv ? 25 : 23;
  const wheel = (x) => `<circle cx="${x}" cy="${wy}" r="${r}" fill="#1d1a18"/><circle cx="${x}" cy="${wy}" r="${r * .55}" fill="#8d8f93"/><circle cx="${x}" cy="${wy}" r="${r * .18}" fill="#3a3a3c"/>`;
  return `<svg class="car-art" viewBox="0 0 400 160" aria-hidden="true"><defs><linearGradient id="carsheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
    <ellipse cx="200" cy="${wy + r - 2}" rx="178" ry="9" fill="rgba(0,0,0,.18)"/>
    <path d="${bodyPath}" fill="${c.paint}"/>
    <path d="${bodyPath}" fill="url(#carsheen)"/>
    <path d="${glass}" fill="#2b3440" opacity=".88"/>
    <path d="M40 104 H368" stroke="rgba(0,0,0,.18)" stroke-width="2"/>
    <rect x="352" y="${suv ? 92 : 96}" width="16" height="6" rx="3" fill="#f3e6c4"/><rect x="30" y="${suv ? 96 : 100}" width="12" height="6" rx="3" fill="#c0392b"/>
    ${wheel(suv ? 104 : 98)}${wheel(suv ? 300 : 306)}
  </svg>`;
}

const SHEETS = {
  car: (n) => { const c = HOME.cars.find((x) => x.name === n) || HOME.cars[0]; return { title: c.name, sub: `${c.where} · ${c.moving} · ${c.state}`, body:
    `<div class="car-hero">${carArt(c)}<span class="cam-tag">Illustration</span></div>
     <div class="batt"><span>Battery</span><b>${c.charge}%</b><i style="--v:${c.charge}%"></i></div>
     <div class="stats">${c.stats.map(([ic, k, v, ctl]) => ctl
       ? `<button class="stat tap" type="button" ${ctl === 'bluey-lock' ? 'data-confirm="bluey-lock"' : 'data-act="kia-charger"'}>${icon(ic)}<span><b class="cl">${k}</b><small data-ctl="${ctl}">${v}</small></span></button>`
       : `<div class="stat">${icon(ic)}<span><b>${k}</b><small>${v}</small></span></div>`).join('')}</div>
     <p class="note">${icon('car')} ${c.make}. The live page shows the car's photo from Home Assistant.</p>` }; },
  garageclose: () => { const c = HOME.cameras.find((x) => x.n === 'Garage'); return { title: 'Close the garage door?', sub: 'Check the doorway is clear first', body:
    `<div class="cam-big" style="filter:${c.f}">${camArt()}<span class="cam-tag live">Live · Garage</span></div>
     <div class="sheet-foot"><button class="btn" data-close type="button"><span>Cancel</span></button><button class="btn primary" data-garage-close type="button">${icon('garage')}<span>Close garage door</span></button></div>` }; },
  lights: () => ({ title: 'Lights', sub: `<span data-lights-on></span> of ${HOME.lights.length} on`, body:
    `<div class="rows two">${HOME.lights.map((l) => `<div class="row light-row">${icon(l.icon)}<div class="rt"><b>${l.name}</b><small>${l.room} · <span class="rs"></span></small><input type="range" min="1" max="100" value="${l.b}" data-dim="${l.id}" aria-label="${l.name} brightness"></div>${sw(`light:${l.id}`, l.name)}</div>`).join('')}</div>
     <div class="sheet-foot"><button class="btn" data-all-off type="button">${icon('moon')}<span>Turn everything off</span></button></div>` }),
  rooms: () => ({ title: 'Rooms', sub: 'Six rooms', body: `<div class="rows two">${HOME.rooms.map((r) => row(r.icon, r.name, r.sub, icon('chevron', 'ic chev'))).join('')}</div>` }),
  camera: (n = 'Front door') => { const c = HOME.cameras.find((x) => x.n === n) || HOME.cameras[1]; return { title: c.n, sub: `Camera · updated ${c.at}`, body:
    `<div class="cam-big" style="filter:${c.f}">${camArt()}<span class="cam-tag live">Live · sample image</span></div>
     ${c.n === 'Front door' ? `<div class="sheet-foot"><button class="btn primary" type="button" data-open="security">${icon('shield')}<span>Open Security</span></button></div>` : ''}` }; },
  energy: () => { const e = HOME.energy; return { title: 'Energy', sub: `Day rate · $${e.rate.toFixed(2)}/kWh`, body:
    `<div class="flow"><div>${icon('sun')}<b>${e.solar.toFixed(1)} kW</b><small>Solar</small></div><i></i><div>${icon('home')}<b>${Math.round(e.home * 1000)} W</b><small>Home</small></div><i></i><div>${icon('tower')}<b>${e.export.toFixed(1)} kW</b><small>Exporting</small></div></div>
     <div class="rows two">${row('bolt', `$${e.today.toFixed(2)} today`, `$${e.sold.toFixed(2)} sold back`)}${row('calendar', `$${e.bill.toFixed(2)} bill to date`, `About $${e.estimate.toFixed(2)} by the end of the bill`)}
     ${HOME.cars.map((c) => `<button class="row tap" type="button" data-open="car" data-arg="${c.name}">${icon('car')}<div class="rt"><b>${c.name}</b><small>${c.where} · ${c.charge}% · ${c.state}</small></div>${icon('chevron', 'ic chev')}</button>`).join('')}</div>
     <p class="note">${icon('leaf')} The house is ${e.self}% self-powered right now.</p>
     <div class="sheet-foot"><a class="btn primary" href="#energy-dashboard" data-nav="energy-dashboard">${icon('bolt')}<span>Open full energy dashboard</span></a></div>` }; },
  people: () => ({ title: 'Who’s home', sub: 'Phones report location', body:
    `<div class="rows">${HOME.people.map((p) => row('person', p.name, `${p.where} · phone ${p.battery}%`, `<span class="pill ${p.home ? 'ok' : ''}">${p.home ? 'Home' : 'Away'}</span>`)).join('')}
     ${row('kids', 'Samar and Shanaya', 'Kids room occupied')}</div>` }),
  time: () => ({ title: 'Time', sub: 'Family clocks', body:
    `<div class="rows">${row('home', 'Brisbane', 'Home', '<b class="tv" data-clock></b>')}${row('sun', 'India', 'Kolkata', '<b class="tv" data-india></b>')}${row('moon', 'Austin', 'Texas', '<b class="tv" data-austin></b>')}</div>` }),
  calendar: () => ({ title: 'Family calendar', sub: 'Next three', body:
    `<div class="rows">${HOME.calendar.map((c) => `<div class="row cal"><span class="day"><small>${c.day}</small>${c.date}</span><div class="rt"><b>${c.title}</b><small>${c.when}</small></div></div>`).join('')}
     ${row('bin', 'Bins collected Tuesday', 'General (red lid) and recycling (yellow lid)')}</div>` }),
  security: () => { const open = HOME.doors.filter((d) => d.open).length; return { title: 'Security and access', sub: `Alarm <span data-alarm></span> · ${open ? `${open} door${open > 1 ? 's' : ''} open` : 'all doors closed'}`, wide: true, body:
    `<div class="sec">
      <div class="sec-left">
        <div class="row">${icon('shield')}<div class="rt"><b>Home alarm</b><small data-alarm></small></div></div>
        <div class="sheet-foot tight">${HOME.alarm === 'Disarmed'
          ? `<button class="btn" data-open="alarmcode" data-arg="Arm home" type="button">${icon('home')}<span>Arm home</span></button><button class="btn" data-open="alarmcode" data-arg="Arm away" type="button">${icon('lock')}<span>Arm away</span></button>`
          : `<button class="btn" data-open="alarmcode" data-arg="Disarm" type="button">${icon('shield')}<span>Disarm</span></button>`}</div>
        <div class="row" data-garage-row>${icon('garage')}<div class="rt"><b>Garage door</b><small data-garage></small></div><button class="btn sm" data-confirm="garage" type="button"><span data-garage-act></span></button></div>
        <div class="row" data-lock-row>${icon('lock')}<div class="rt"><b>Front door lock</b><small data-lock></small></div><button class="btn sm" data-confirm="lock" type="button"><span data-lock-act></span></button></div>
        <h3>Doors</h3>
        <div class="doors">${HOME.doors.map((d) => `<span class="door ${d.open ? 'open' : ''}">${icon('door')}<span><b>${d.n}</b><small>${d.open ? 'Open' : 'Closed'}</small></span></span>`).join('')}</div>
        <h3>Motion</h3>
        <div class="motion">${HOME.motion.map((m) => `<span class="mo ${m.on ? 'on' : ''}">${icon('eye')}${m.n}: ${m.on ? 'detected' : 'clear'}</span>`).join('')}</div>
      </div>
      <div class="cams">${HOME.cameras.map((c) => `<button class="camtile" type="button" data-open="camera" data-arg="${c.n}"><span class="ca" style="filter:${c.f}">${camArt()}</span><span class="cc"><b>${c.n}</b><small>Updated ${c.at}</small></span></button>`).join('')}</div>
    </div>
    <p class="note">${icon('shield')} Arming and disarming ask for the alarm code. Tap a camera for its live view. Camera images are samples.</p>` }; },
  alarm: () => ({ title: 'Home alarm', sub: `<span data-alarm></span>`, body:
    `<div class="rows">${row('garage', 'Garage door', 'Closed')}${row('door', 'Front door', HOME.level === 'urgent' ? 'Unlocked · open' : 'Locked · closed')}${row('shield', 'Patio and laundry', 'Closed')}</div>
     <div class="sheet-foot"><button class="btn" data-confirm="arm:Armed home" type="button">${icon('home')}<span>Arm home</span></button><button class="btn" data-confirm="arm:Armed away" type="button">${icon('lock')}<span>Arm away</span></button><button class="btn" data-confirm="arm:Disarmed" type="button">${icon('shield')}<span>Disarm</span></button></div>
     <p class="note">${icon('shield')} Disarming asks for the code on the keypad, never here.</p>` }),
  media: () => ({ title: 'Music', sub: HOME.media.where, body:
    `<div class="np"><div class="art">${icon('music')}</div><div><b data-media-title></b><small data-media-artist></small></div></div>
     <div class="transport"><button class="btn round" type="button" aria-label="Previous">${icon('prev')}</button><button class="btn round primary" data-media-btn data-play type="button" aria-label="Play or pause">${icon('pause')}</button><button class="btn round" type="button" aria-label="Next">${icon('next')}</button></div>
     <label class="vol">${icon('volume')}<input type="range" min="0" max="100" value="${HOME.media.vol}" aria-label="Volume"></label>` }),
  climate: () => ({ title: 'Living aircon', sub: `Room ${HOME.climate.room}°`, body:
    `<div class="thermo"><button class="btn round" data-temp-step="-1" type="button" aria-label="Cooler">${icon('minus')}</button><b><span data-set></span>°</b><button class="btn round" data-temp-step="1" type="button" aria-label="Warmer">${icon('plus')}</button></div>
     <div class="seg" role="radiogroup" aria-label="Mode">${['off', 'cool', 'heat', 'dry', 'fan'].map((m) => `<button type="button" role="radio" data-mode="${m}" aria-checked="${HOME.climate.mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>` }),
  more: () => ({ title: 'More actions', sub: 'Less frequent', body:
    `<div class="rows two">
      <button class="row tap" data-open="lostphone" type="button">${icon('phone')}<div class="rt"><b>Lost phone</b><small>Ring Sushen's or Paro's phone</small></div></button>
      <button class="row tap" data-open="wifi" type="button">${icon('wifi')}<div class="rt"><b>Guest WiFi</b><small>Show the QR code</small></div></button>
      <button class="row tap" data-robbie-btn data-act="robbie" type="button">${icon('robot')}<div class="rt"><b>Robbie</b><small data-robbie></small></div></button>
      <button class="row tap" data-open="announce" type="button">${icon('megaphone')}<div class="rt"><b>Announce</b><small>Speak through the house</small></div></button>
      <button class="row tap" data-toggle-festive data-act="festive" type="button">${icon('sparkle')}<div class="rt"><b>Festive lights</b><small data-festive></small></div></button>
      <button class="row tap" data-open="rooms" type="button">${icon('rooms')}<div class="rt"><b>Rooms</b><small>Living, Kids, Garage and more</small></div></button>
    </div>` }),
  lostphone: () => codeSheet({ title: 'Lost phone', sub: 'Rings even on silent. Enter the family passcode.', chips: HOME.people.map((p) => p.name), okLabel: 'Send alert', okIcon: 'phone', min: 4, max: 4,
    note: 'Home Assistant checks the passcode (script.lost_phone). It is never stored in this page.',
    submit: (code, who) => code === '0000' ? [false, 'Access denied: wrong passcode'] : [true, `Alert sent to ${who}`] }),
  alarmcode: (mode = 'Arm home') => codeSheet({ title: 'Home alarm', sub: 'Enter the alarm code', chips: mode === 'Disarm' ? ['Disarm'] : ['Arm home', 'Arm away'], chip: mode, okLabel: mode === 'Disarm' ? 'Disarm' : 'Arm', okIcon: 'shield', min: 4, max: 8,
    note: 'Home Assistant checks the code (script.alarm_keypad), then arms or disarms. It is never stored in this page.',
    submit: (code, how) => { if (code === '0000') return [false, 'Wrong code']; HOME.alarm = how === 'Disarm' ? 'Disarmed' : how === 'Arm away' ? 'Armed away' : 'Armed home'; return [true, how === 'Disarm' ? 'Alarm disarmed' : `Alarm ${HOME.alarm.toLowerCase()}`]; } }),
  wifi: () => ({ title: 'Guest WiFi', sub: 'Point a phone camera here', body:
    `<div class="qr"><svg viewBox="0 0 29 29" aria-label="Sample QR code">${qrish()}</svg><span class="cam-tag">Sample code</span></div>` }),
  announce: () => ({ title: 'Announce', sub: 'Kitchen and living speakers', body:
    `<label class="field"><span>Message</span><input type="text" data-say placeholder="Dinner's ready" maxlength="120"></label>
     <div class="sheet-foot"><button class="btn primary" data-speak disabled type="button">${icon('megaphone')}<span>Speak</span></button></div>` }),
  search: () => ({ title: 'Search', sub: 'Lights, rooms and actions', body:
    `<label class="field"><span>Find</span><input type="search" data-find placeholder="Try “kitchen”" autocomplete="off"></label><div class="rows two" data-found></div>` }),
};
function qrish() {
  let s = ''; let seed = 7;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="currentColor"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="var(--qr-bg)"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="currentColor"/>`;
  for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) {
    const inF = (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20);
    if (!inF && r() > 0.52) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="currentColor"/>`;
  }
  return s + finder(0, 0) + finder(22, 0) + finder(0, 22);
}

let lastFocus = null;
let pin = '';
let code = null; // the open keypad: { chip, min, max, submit }
function codeSheet(o) {
  pin = ''; code = { ...o, chip: o.chip || o.chips[0] };
  return { title: o.title, sub: o.sub, body:
    `<div class="pinwrap">
      <div class="pinside">
        ${o.chips.length > 1 ? `<div class="seg two" role="radiogroup" aria-label="Choose">${o.chips.map((c) => `<button type="button" role="radio" data-code-chip="${c}" aria-checked="${c === code.chip}">${c}</button>`).join('')}</div>` : ''}
        <div class="pindots" aria-label="Code entered" data-pindots></div>
        <p class="pinmsg" data-pinmsg role="status"></p>
        <button class="btn primary wide" data-code-ok disabled type="button">${icon(o.okIcon)}<span>${o.okLabel}</span></button>
        <p class="note">${icon('lock')} ${o.note}</p>
      </div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}">${n}</button>`).join('')}<button type="button" data-key="clear">Clear</button><button type="button" data-key="0">0</button><button type="button" data-key="back" aria-label="Delete">${icon('back')}</button></div>
    </div>` };
}
function renderPin() {
  if (!code) return;
  const box = $('[data-pindots]'); if (!box) return;
  box.innerHTML = '<i></i>'.repeat(Math.max(code.min, pin.length));
  $$('i', box).forEach((d, i) => d.classList.toggle('on', i < pin.length));
  const ok = $('[data-code-ok]'); if (ok) ok.disabled = pin.length < code.min;
  $$('[data-code-chip]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.codeChip === code.chip)));
}
function openSheet(name, arg) {
  const def = SHEETS[name]?.(arg); if (!def) return;
  const sh = $('[data-sheet]'); const scrim = $('[data-scrim]');
  sh.dataset.kind = name; sh.classList.toggle('wide', !!def.wide);
  $('[data-sheet-title]').textContent = def.title;
  $('[data-sheet-sub]').innerHTML = def.sub || '';
  $('[data-sheet-body]').innerHTML = def.body;
  lastFocus = document.activeElement;
  scrim.hidden = false; sh.hidden = false;
  requestAnimationFrame(() => { scrim.classList.add('open'); sh.classList.add('open'); });
  clocks(); render(); setClimate(); renderPin();
  if (name === 'search') { findInto(''); $('[data-find]').focus(); } else $('[data-close]').focus({ focusVisible: false });
}
function closeSheet() {
  const sh = $('[data-sheet]'); const scrim = $('[data-scrim]');
  if (sh.hidden) return;
  sh.classList.remove('open'); scrim.classList.remove('open');
  setTimeout(() => { sh.hidden = true; scrim.hidden = true; }, 220);
  lastFocus?.focus?.();
}
function setClimate() {
  set('[data-set]', String(HOME.climate.set));
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === HOME.climate.mode)));
}
function findInto(q) {
  const box = $('[data-found]'); if (!box) return;
  q = q.trim().toLowerCase();
  const items = [
    ...HOME.lights.map((l) => ({ ic: l.icon, t: l.name, s: `Light · ${l.room}`, key: `light:${l.id}` })),
    ...HOME.rooms.map((r) => ({ ic: r.icon, t: r.name, s: `Room · ${r.sub}`, open: 'rooms' })),
    { ic: 'shield', t: 'Home alarm', s: 'Security', open: 'alarm' }, { ic: 'bolt', t: 'Energy', s: 'Solar and bill', open: 'energy' },
    { ic: 'snow', t: 'Living aircon', s: 'Climate', open: 'climate' }, { ic: 'music', t: 'Music', s: 'Kitchen speaker', open: 'media' },
  ].filter((i) => !q || `${i.t} ${i.s}`.toLowerCase().includes(q));
  box.innerHTML = items.length ? items.slice(0, 12).map((i) => i.key ? row(i.ic, i.t, i.s, sw(i.key, i.t)) : `<button class="row tap" data-open="${i.open}" type="button">${icon(i.ic)}<div class="rt"><b>${i.t}</b><small>${i.s}</small></div>${icon('chevron', 'ic chev')}</button>`).join('')
    : `<p class="empty">Nothing called “${q.replace(/[<>&]/g, '')}”. Try a room or a light.</p>`;
  renderValues();
}

// ---------------------------------------------------------------- wiring
function wire() {
  document.addEventListener('click', (e) => {
    const t = e.target;
    const c = t.closest('[data-confirm]');
    if (c && HOME.garage === 'Open' && (c.dataset.confirm === 'garage' || (c.dataset.confirm === 'status' && HOME.level === 'warn'))) { closeNow(); return openSheet('garageclose'); }
    if (t.closest('[data-garage-close]')) { HOME.garage = 'Closed'; HOME.doors[2].open = false; toLevel(); closeSheet(); toast('Garage door closing'); return render(); }
    if (c) return confirmTap(c, () => {
      const [k, v] = c.dataset.confirm.split(':');
      if (k === 'arm') { HOME.alarm = v; toast(`Alarm: ${v.toLowerCase()}`); }
      if (k === 'unlock') toast('Front door unlocked for 30 seconds');
      if (k === 'garage') { HOME.garage = HOME.garage === 'Closed' ? 'Open' : 'Closed'; HOME.doors[2].open = HOME.garage === 'Open'; toast(HOME.garage === 'Open' ? 'Garage opening' : 'Garage closing'); toLevel(); }
      if (k === 'lock') { HOME.lock = HOME.lock === 'Locked' ? 'Unlocked' : 'Locked'; toast(`Front door ${HOME.lock.toLowerCase()}`); toLevel(); }
      if (k === 'bluey-lock') { const st = HOME.cars[1].stats.find((x) => x[3] === 'bluey-lock'); st[2] = st[2] === 'Locked' ? 'Unlocked' : 'Locked'; toast(`Bluey ${st[2].toLowerCase()}`); }
      if (k === 'goodnight') { HOME.lights.forEach((l) => { l.on = false; }); toast('Good night. Lights off, doors checked.'); }
      if (k === 'status') { toast(ALERTS[HOME.level].done); HOME.level = 'calm'; fromLevel(); }
      render();
    });
    const lt = t.closest('[data-light]');
    if (lt) { const l = light(lt.dataset.light); l.on = !l.on; return render(); }
    const s = t.closest('[data-sw]');
    if (s) { const [, id] = s.dataset.sw.split(':'); const l = light(id); l.on = !l.on; return render(); }
    const op = t.closest('[data-open]');
    if (op) { closeNow(); return openSheet(op.dataset.open, op.dataset.arg); }
    const act = t.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'kia-charger') { const st = HOME.cars[0].stats.find((x) => x[3] === 'kia-charger'); st[2] = st[2] === 'Off' ? 'On' : 'Off'; toast(`Sorento charger ${st[2].toLowerCase()}`); }
      if (a === 'evening') { ['kitchen', 'dining', 'lamp'].forEach((id) => { const l = light(id); l.on = true; l.b = 60; }); toast('Good evening. Kitchen, dining and lamp at 60%.'); }
      if (a === 'festive') { HOME.festive = !HOME.festive; toast(HOME.festive ? 'Festive lights on' : 'Festive lights off'); }
      if (a === 'robbie') { HOME.robbie = HOME.robbie === 'Docked' ? 'Cleaning' : 'Docked'; toast(HOME.robbie === 'Cleaning' ? 'Robbie is off to clean' : 'Robbie is heading home'); }
      return render();
    }
    if (t.closest('[data-play]')) { HOME.media.playing = !HOME.media.playing; $('[data-play] use').setAttribute('href', HOME.media.playing ? '#i-pause' : '#i-play'); return render(); }
    if (t.closest('[data-all-off]')) { HOME.lights.forEach((l) => { l.on = false; }); toast('All lights off'); return render(); }
    const ts = t.closest('[data-temp-step]');
    if (ts) { HOME.climate.set = Math.min(30, Math.max(16, HOME.climate.set + Number(ts.dataset.tempStep))); return setClimate(); }
    const md = t.closest('[data-mode]');
    if (md) { HOME.climate.mode = md.dataset.mode; return setClimate(); }
    const key = t.closest('[data-key]');
    if (key) { const k = key.dataset.key; pin = k === 'clear' ? '' : k === 'back' ? pin.slice(0, -1) : (pin + k).slice(0, code?.max || 8); $('[data-pinmsg]').textContent = ''; return renderPin(); }
    const cc = t.closest('[data-code-chip]');
    if (cc) { code.chip = cc.dataset.codeChip; return renderPin(); }
    if (t.closest('[data-code-ok]')) {
      const [ok, msg] = code.submit(pin, code.chip); pin = '';
      if (ok) { closeSheet(); toast(msg); return render(); }
      const m = $('[data-pinmsg]'); m.textContent = msg; const d = $('[data-pindots]'); d.classList.remove('bad'); void d.offsetWidth; d.classList.add('bad'); return renderPin();
    }
    const aa = t.closest('[data-alert-act]');
    if (aa) {
      if (aa.dataset.alertAct === 'keep-garage') { HOME.keepGarage = true; HOME.level = 'calm'; toast('Garage will stay open. No more reminders.'); }
      if (aa.dataset.alertAct === 'snooze') { HOME.level = 'calm'; toast('Alerts snoozed for 30 minutes'); }
      return render();
    }
    if (t.closest('[data-bins]')) return openSheet('calendar');
    if (t.closest('[data-bin-demo]')) { const order = [1, 2, 4]; HOME.bins.day = order[(order.indexOf(HOME.bins.day) + 1) % 3]; return render(); }
    const nv = t.closest('[data-nav]');
    if (nv) { e.preventDefault(); closeSheet(); return toast(`Would open the #${nv.dataset.nav} page`); }
    const tm = t.closest('[data-toast-msg]');
    if (tm) return toast(tm.dataset.toastMsg);
    if (t.closest('[data-speak]')) { toast(`Announcing: “${$('[data-say]').value}”`); return closeSheet(); }
    if (t.closest('[data-close]') || t.closest('[data-scrim]')) return closeSheet();
    if (t.closest('[data-theme-btn]')) return cycleTheme();
    if (t.closest('[data-demo]')) { const order = ['calm', 'warn', 'urgent']; HOME.level = order[(order.indexOf(HOME.level) + 1) % 3]; fromLevel(); return render(); }
  });
  document.addEventListener('input', (e) => {
    const d = e.target.closest('[data-dim]');
    if (d) { light(d.dataset.dim).b = Number(d.value); renderValues(); }
    if (e.target.matches('[data-say]')) $('[data-speak]').disabled = !e.target.value.trim();
    if (e.target.matches('[data-find]')) findInto(e.target.value);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
    if (e.target.matches('input')) return;
    if (e.key === 't' || e.key === 'T') cycleTheme();
    if (e.key === 'a' || e.key === 'A') $('[data-demo]')?.click();
    if (e.key === 'b' || e.key === 'B') $('[data-bin-demo]')?.click();
  });
}
function closeNow() { const sh = $('[data-sheet]'); if (!sh.hidden) { sh.hidden = true; $('[data-scrim]').hidden = true; sh.classList.remove('open'); $('[data-scrim]').classList.remove('open'); } }

// Shared chrome every option needs: the pop-up, scrim, toast and demo control.
function injectChrome() {
  const stage = $('.stage');
  stage.insertAdjacentHTML('beforeend', `
    <div class="scrim" data-scrim hidden></div>
    <section class="sheet" data-sheet role="dialog" aria-modal="true" aria-labelledby="sheet-title" hidden>
      <header><div><h2 id="sheet-title" data-sheet-title></h2><p data-sheet-sub></p></div>
      <button class="x" data-close type="button" aria-label="Close">${icon('x')}</button></header>
      <div class="sheet-body" data-sheet-body></div>
    </section>
    <div class="toast" data-toast role="status" aria-live="polite"></div>`);
  if (window.top !== window) return; // previews on the options page stay clean
  document.body.insertAdjacentHTML('beforeend', `
    <div class="demo-bar" aria-label="Mock-up controls">
      <button type="button" data-demo>Try an alert <kbd>A</kbd></button>
      <button type="button" data-bin-demo>Bin day <kbd>B</kbd></button>
      <button type="button" data-theme-btn>Theme: <span data-theme-label>Auto</span> <kbd>T</kbd></button>
      <a href="index.html">All options</a>
    </div>`);
}

injectIcons();
let saved = 'auto';
try { saved = localStorage.getItem('home-calm-theme') || 'auto'; } catch {}
injectChrome();
renderFavourites();
setTheme(saved);
fit(); window.addEventListener('resize', fit);
clocks(); setInterval(clocks, 10_000);
render();
wire();
