import { applyEntityDiff, cap, isUnavailable } from './state.js?v=43';

const POWER = new Set(['light', 'switch', 'input_boolean']);
const OPTIONS = new Set(['select', 'input_select']);
const NUMBERS = new Set(['number', 'input_number']);
const RESULT_LIMIT = 80;
const domainOf = (id) => id.split('.')[0];
const nameOf = (state) => state.attributes.friendly_name || cap(state.entity_id.replace(/^[^.]+\./, ''));
const normalise = (value) => String(value).toLowerCase().replace(/[._-]+/g, ' ').trim();

export const entitySearchMarkup = (ic) => `<div class="entity-search">
  <header class="es-head"><div><h2 id="entity-search-title">Entity search</h2>
    <button type="button" class="tile b es-icon" data-act="sheet-close" aria-label="Close search">${ic('close')}</button></div>
    <label class="es-query">${ic('search')}<input type="search" data-es-query aria-label="Search by name, entity ID or domain"
      placeholder="Search by name, entity ID or domain" autocomplete="off"></label></header>
  <div class="es-columns"><section class="es-results" aria-label="Matching entities">
    <p data-es-count role="status">Loading entities…</p><div data-es-results></div>
  </section><section class="es-detail" aria-label="Entity details" data-es-detail></section></div>
</div>`;

function stateLabel(entity) {
  const { state, attributes } = entity;
  if (isUnavailable(entity)) return 'Unavailable';
  if (attributes.mode === 'password' || guardAttribute('', state) === '[Hidden]') return 'Hidden';
  const unit = attributes.unit_of_measurement;
  return unit && state !== '' && Number.isFinite(Number(state)) ? `${Number(state).toLocaleString('en-AU')} ${unit}` : cap(state);
}

function guardAttribute(key, value) {
  const name = key.replace(/([a-z\d])([A-Z])/g, '$1_$2').replace(/[^a-z\d]+/gi, '_');
  if (/(?:^|_)(?:tokens?|passwords?|secrets?|credentials?|api_key|access_key|key|authorization|passcode|pin|code)(?:_|$)/i.test(name) ||
      typeof value === 'string' && /(?:[?&#](?:[^=&]*token|password|api[_-]?key)=|https?:\/\/[^/@\s]+:[^/@\s]+@)/i.test(value)) return '[Hidden]';
  return value;
}

function attributeText(key, value) {
  const safe = guardAttribute(key, value);
  if (safe == null) return '—';
  const text = typeof safe === 'object' ? JSON.stringify(safe, guardAttribute, 2) : String(safe);
  return text.length > 4000 ? `${text.slice(0, 4000)}…` : text;
}

function dimmable(entity) {
  const modes = entity.attributes.supported_color_modes;
  return domainOf(entity.entity_id) === 'light' && (Array.isArray(modes)
    ? modes.some((mode) => !['onoff', 'unknown'].includes(mode)) : typeof entity.attributes.brightness === 'number');
}

function controlMarkup(entity, esc) {
  if (isUnavailable(entity)) return '<p>Controls are unavailable while this entity is offline.</p>';
  const family = domainOf(entity.entity_id);
  const a = entity.attributes;
  const button = (action, label, kind = '') => `<button type="button" class="tile b ${kind}" data-es-action="${action}"><span>${label}</span></button>`;
  const submit = (action, fields) => `<form class="es-fields" data-es-form="${action}">${fields}<button type="submit" class="tile b on"><span>Apply</span></button></form>`;
  const options = (values, current) => values.map((value) =>
    `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(cap(value))}</option>`).join('');
  if (POWER.has(family)) {
    const toggle = button('power', entity.state === 'on' ? 'Turn off' : 'Turn on', 'on');
    if (!dimmable(entity)) return toggle;
    const brightness = Math.max(1, Math.min(100, Math.round((Number(a.brightness) || 255) / 2.55)));
    return toggle + submit('brightness', `<label>Brightness <output data-es-brightness>${brightness}%</output>
      <input type="range" name="brightness" min="1" max="100" step="1" value="${brightness}"></label>`);
  }
  if (family === 'climate') {
    const modes = Array.isArray(a.hvac_modes) ? a.hvac_modes.filter((mode) => typeof mode === 'string') : [];
    const temperature = typeof a.temperature === 'number' && Number.isFinite(a.min_temp) && Number.isFinite(a.max_temp)
      ? `<label>Target temperature<input type="number" name="temperature" aria-label="Target temperature" min="${a.min_temp}" max="${a.max_temp}" step="${a.target_temp_step || 'any'}" value="${a.temperature}" required></label>` : '';
    const selection = modes.length ? `<label>Mode<select name="mode" aria-label="Mode">${options(modes, entity.state)}</select></label>` : '';
    if (selection || temperature) return submit('climate', selection + temperature);
  }
  if (OPTIONS.has(family) && Array.isArray(a.options) && a.options.length) {
    return submit('option', `<label>Option<select name="option" aria-label="Option">${options(a.options, entity.state)}</select></label>`);
  }
  if (NUMBERS.has(family) && Number.isFinite(a.min) && Number.isFinite(a.max)) {
    return submit('number', `<label>Value${a.unit_of_measurement ? ` (${esc(a.unit_of_measurement)})` : ''}
      <input type="number" name="number" aria-label="Value" min="${a.min}" max="${a.max}" step="${Number(a.step) || 'any'}" value="${esc(entity.state)}" required></label>`);
  }
  if (family === 'scene') return button('scene', 'Run scene', 'on');
  return `<p>${['lock', 'cover', 'alarm_control_panel'].includes(family)
    ? 'Open this entity in Home Assistant to use its controls.' : 'This entity has no controls in the kiosk.'}</p>`;
}

export function mountEntitySearch(root, { conn, call, ic, esc }) {
  const sheet = root.closest('dialog');
  const query = root.querySelector('[data-es-query]');
  const count = root.querySelector('[data-es-count]');
  const results = root.querySelector('[data-es-results]');
  const detail = root.querySelector('[data-es-detail]');
  const states = new Map();
  const glyphs = { light: 'bulb', switch: 'power', input_boolean: 'power', climate: 'thermo', lock: 'lock',
    sensor: 'gauge', binary_sensor: 'eye', scene: 'sparkle', vacuum: 'robot', media_player: 'music' };
  const glyph = (entity) => ic(glyphs[domainOf(entity.entity_id)] ?? 'rooms');
  let shown = [], selected, rendered, pending, unsubscribe;
  let loaded = false, replace = true, disposed = false, failed = false, subscribing = false, editing = false;
  let lastResults = '', lastControls = '';
  const active = () => !disposed && sheet.open && root.isConnected;
  const refresh = () => { if (active() && !pending) pending = requestAnimationFrame(render); };
  const showResults = () => { root.dataset.esPane = 'results'; };
  const liveMessage = (text) => { const status = detail.querySelector('[data-es-message]'); if (status) status.textContent = text; };

  function updateAttributes(entity) {
    const drawer = detail.querySelector('details');
    if (!drawer?.open) return;
    const attributes = { ...entity.attributes };
    const content = Object.entries(attributes).map(([key, value]) =>
      `<div><dt>${esc(key)}</dt><dd><pre>${esc(attributeText(key, value))}</pre></dd></div>`).join('');
    const list = drawer.querySelector('dl');
    if (list.dataset.last !== content) {
      list.innerHTML = content;
      list.dataset.last = content;
    }
  }

  function drawDetail(entity) {
    if (!entity) {
      detail.innerHTML = '<p>Select an entity to see its controls.</p>';
      rendered = undefined;
      return;
    }
    if (rendered !== entity.entity_id) {
      rendered = entity.entity_id;
      lastControls = '';
      detail.innerHTML = `<button type="button" class="tile b es-back" data-es-action="back">${ic('left')}<span>Results</span></button>
        <div class="es-entity"><span class="well">${glyph(entity)}</span><div><h3 tabindex="-1"></h3>
          <code data-es-id>${esc(entity.entity_id)}</code></div><span data-es-state></span></div>
        <section class="es-detail-section" aria-label="Controls"><div data-es-controls></div><p data-es-message role="status"></p></section>
        <details class="es-detail-section"><summary>Attributes</summary><dl></dl>
          <div class="es-fields"><button type="button" class="tile b" data-es-action="copy"><span>Copy entity ID</span></button>
            <a class="tile b es-ha" href="/?more-info-entity-id=${encodeURIComponent(entity.entity_id)}">Open in Home Assistant</a></div>
        </details>`;
      detail.querySelector('details').addEventListener('toggle', () => {
        const state = states.get(selected);
        if (state) updateAttributes(state);
      });
    }
    detail.querySelector('h3').textContent = nameOf(entity);
    detail.querySelector('[data-es-state]').textContent = stateLabel(entity);
    const controls = detail.querySelector('[data-es-controls]');
    const html = controlMarkup(entity, esc);
    if ((!editing || isUnavailable(entity)) && lastControls !== html) {
      const target = document.activeElement;
      const control = controls.contains(target) && (target.dataset.esAction || target.closest('form')?.dataset.esForm);
      controls.innerHTML = html;
      lastControls = html;
      if (control) controls.querySelector(`[data-es-action="${control}"], [data-es-form="${control}"] button`)?.focus({ preventScroll: true });
    }
    updateAttributes(entity);
  }

  function render() {
    pending = undefined;
    if (!active()) return;
    const tokens = normalise(query.value).split(/\s+/).filter(Boolean);
    const matches = [...states.values()].filter((entity) =>
      tokens.every((token) => normalise(`${nameOf(entity)} ${entity.entity_id}`).includes(token)));
    matches.sort((a, b) => String(nameOf(a)).localeCompare(String(nameOf(b)), 'en-AU') || a.entity_id.localeCompare(b.entity_id));
    shown = matches.slice(0, RESULT_LIMIT);
    if (!matches.some((entity) => entity.entity_id === selected)) {
      selected = shown[0]?.entity_id;
      editing = false;
    }
    count.textContent = failed ? 'Couldn’t load entities.' : !loaded ? 'Loading entities…' :
      matches.length > RESULT_LIMIT ? `Showing ${RESULT_LIMIT} of ${matches.length} entities. Refine your search for more.` :
        `${matches.length} ${matches.length === 1 ? 'entity' : 'entities'}`;
    const html = failed ? '<button type="button" class="tile b" data-es-retry><span>Try again</span></button>' :
      shown.length ? shown.map((item) => `<button type="button" class="tile b es-result${item.entity_id === selected ? ' on' : ''}" data-es-result="${esc(item.entity_id)}" aria-pressed="${item.entity_id === selected}">
        <span class="well">${glyph(item)}</span><span><b>${esc(nameOf(item))}</b><small>${esc(item.entity_id)}</small></span>
        <span>${esc(stateLabel(item))}</span></button>`).join('') :
        loaded ? '<p>No matching entities. Try a name, entity ID or domain.</p>' : '';
    if (lastResults !== html) {
      const focus = document.activeElement?.dataset.esResult;
      results.innerHTML = html;
      lastResults = html;
      if (focus) results.querySelector(`[data-es-result="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
    }
    drawDetail(states.get(selected));
  }

  function select(id) {
    if (!id) return;
    if (selected !== id) editing = false;
    selected = id;
    root.dataset.esPane = 'detail';
    render();
    detail.querySelector('h3')?.focus({ preventScroll: true });
  }

  async function subscribe() {
    if (subscribing || unsubscribe || !active()) return;
    subscribing = true;
    failed = false;
    refresh();
    try {
      const stop = await conn.subscribeMessage((msg) => {
        if (!active()) return;
        applyEntityDiff(states, msg, replace);
        replace = false;
        loaded = true;
        refresh();
      }, { type: 'subscribe_entities' });
      if (!active()) await stop();
      else unsubscribe = stop;
    } catch {
      if (active()) { failed = true; refresh(); }
    } finally {
      subscribing = false;
    }
  }
  function onReady() { replace = true; }
  conn.addEventListener('ready', onReady);

  const inFlight = new Set();
  async function runAction(action, form) {
    const entity = states.get(selected);
    if (isUnavailable(entity) || inFlight.has(entity.entity_id)) return;
    const id = entity.entity_id;
    const family = domainOf(id);
    const a = entity.attributes;
    const data = (extra = {}) => ({ entity_id: id, ...extra });
    const send = (service, extra) => call(family, service, data(extra));
    const values = form ? new FormData(form) : null;
    const current = (key) => values?.get(key);
    const number = (key) => Number(current(key));
    const validNumber = (key, min, max) => current(key) != null && current(key) !== '' &&
      Number.isFinite(number(key)) && number(key) >= min && number(key) <= max;
    inFlight.add(id);
    liveMessage('Sending…');
    try {
      if (action === 'power' && POWER.has(family)) await send(entity.state === 'on' ? 'turn_off' : 'turn_on');
      if (action === 'brightness' && dimmable(entity) && validNumber('brightness', 1, 100)) {
        await send('turn_on', { brightness_pct: number('brightness') });
      }
      if (action === 'climate' && family === 'climate') {
        const mode = current('mode');
        if (a.hvac_modes?.includes(mode) && mode !== entity.state) await send('set_hvac_mode', { hvac_mode: mode });
        if (validNumber('temperature', a.min_temp, a.max_temp) && number('temperature') !== a.temperature) {
          await send('set_temperature', { temperature: number('temperature') });
        }
      }
      if (action === 'option' && OPTIONS.has(family) && a.options?.includes(current('option'))) {
        await send('select_option', { option: current('option') });
      }
      if (action === 'number' && NUMBERS.has(family) && validNumber('number', a.min, a.max)) {
        await send('set_value', { value: number('number') });
      }
      if (action === 'scene' && family === 'scene') await send('turn_on');
      if (active() && selected === id) {
        editing = false;
        liveMessage('Request sent.');
        refresh();
      }
    } catch {
      if (active() && selected === id) liveMessage('Home Assistant couldn’t complete the request.');
    } finally {
      inFlight.delete(id);
    }
  }

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    sheet.close();
  });
  query.addEventListener('input', () => { showResults(); editing = false; render(); });
  query.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && shown.length) { event.preventDefault(); select(shown[0].entity_id); }
    if (event.key === 'ArrowDown' && shown.length) { event.preventDefault(); results.querySelector('button')?.focus(); }
  });
  results.addEventListener('click', (event) => {
    if (event.target.closest('[data-es-retry]')) { void subscribe(); return; }
    select(event.target.closest('[data-es-result]')?.dataset.esResult);
  });
  results.addEventListener('keydown', (event) => {
    const row = event.target.closest('[data-es-result]');
    if (!row || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') row.nextElementSibling?.focus();
    else (row.previousElementSibling ?? query).focus();
  });
  detail.addEventListener('input', (event) => {
    if (!event.target.closest('[data-es-form]')) return;
    editing = true;
    if (event.target.name === 'brightness') detail.querySelector('output').value = `${event.target.value}%`;
  });
  detail.addEventListener('submit', (event) => {
    event.preventDefault();
    void runAction(event.target.dataset.esForm, event.target);
  });
  detail.addEventListener('click', async (event) => {
    const action = event.target.closest('[data-es-action]')?.dataset.esAction;
    if (action === 'back') { showResults(); (results.querySelector('[aria-pressed="true"]') ?? query).focus(); return; }
    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(selected);
        liveMessage('Entity ID copied.');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(detail.querySelector('[data-es-id]'));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        liveMessage('Entity ID selected. Use Copy on your device.');
      }
      return;
    }
    if (action) void runAction(action);
  });

  showResults();
  render();
  query.focus();
  void subscribe();
  return { dispose() {
    disposed = true;
    if (pending) cancelAnimationFrame(pending);
    conn.removeEventListener('ready', onReady);
    unsubscribe?.().catch(() => {});
  } };
}
