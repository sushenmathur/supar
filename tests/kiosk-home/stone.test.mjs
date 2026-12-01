// The Soft Stone page (www/kiosk-home-stone/) shares its logic with kiosk-home-glass; these cover what it adds.
// Run with: node --test tests/kiosk-home
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../../homeassistant/www/kiosk-home-stone/home.js';

const world = (spec) => (id) => (id in spec ? { entity_id: id, state: spec[id], attributes: spec[`${id}#a`] ?? {}, last_changed: new Date().toISOString() } : undefined);
const PEOPLE = [{ id: 'person.sushenmathur' }, { id: 'person.paro' }];
const names = { 'person.sushenmathur#a': { friendly_name: 'Sushen Mathur' }, 'person.paro#a': { friendly_name: 'Paro' } };
const calm = { level: 'calm', title: 'All clear', sub: '', chips: [] };
const SOLAR = 'sensor.sh50rs_a21c2106894_mppt_total_power', IMPORT = 'sensor.sh50rs_a21c2106894_purchased_power';

test('stone: calm sentence names who is home and what powers the house', () => {
  const sun = world({ ...names, 'person.sushenmathur': 'home', 'person.paro': 'Paro - Work', [SOLAR]: '2900', [IMPORT]: '0' });
  assert.deepEqual(S.statusSentence(sun, calm, PEOPLE), { lead: 'All clear.', rest: "Sushen's home and Paro's at work, and the sun is running the house." });
  const grid = world({ ...names, 'person.sushenmathur': 'home', 'person.paro': 'home', [SOLAR]: '0', [IMPORT]: '800' });
  assert.equal(S.statusSentence(grid, calm, PEOPLE).rest, "Everyone's home, and the house is on the grid.");
  const part = world({ ...names, 'person.sushenmathur': 'not_home', 'person.paro': 'not_home', [SOLAR]: '500', [IMPORT]: '500' });
  assert.equal(S.statusSentence(part, calm, PEOPLE).rest, "Nobody's home: Sushen's out and Paro's out, and solar is covering 50% of the house.");
});

test('stone: an alert leads the sentence, lower priorities follow', () => {
  const b = { level: 'urgent', title: 'Side door open', sub: 'For 3 min', chips: [{ text: 'Hallway door' }] };
  assert.deepEqual(S.statusSentence(world({}), b, PEOPLE), { lead: 'Side door open.', rest: 'For 3 min · Hallway door.' });
});

test('stone: level words under the lamp', () => {
  assert.deepEqual(['calm', 'note', 'warn', 'urgent'].map(S.levelWord), ['All clear', 'Heads up', 'Needs a look', 'Act now']);
});

test('stone: bins pill only the day before collection and on the day', () => {
  const bins = [{ label: 'General', lid: 'r' }];
  assert.deepEqual(S.binPill({ when: 'Tomorrow', bins }), { due: true, title: 'Bins due tomorrow' });
  assert.deepEqual(S.binPill({ when: 'Today', bins }), { due: false, title: 'Keep bins out' });
  assert.equal(S.binPill({ when: 'Thu', bins }), null);
  assert.equal(S.binPill(null), null);
});

test('stone: every dark-mode colour rule has both the system and the sun-driven form', () => {
  const css = readFileSync(new URL('../../homeassistant/www/kiosk-home-stone/styles.css', import.meta.url), 'utf8');
  const system = (css.match(/:root:not\(\[data-theme="light"\]\)/g) ?? []).length;
  const sun = (css.match(/:root\[data-theme="dark"\]/g) ?? []).length;
  assert.equal(sun, system, `${system} system-dark selectors vs ${sun} data-theme copies`);
});

test('stone: page version is consistent and no token or HA address is in the folder', () => {
  const dir = new URL('../../homeassistant/www/kiosk-home-stone/', import.meta.url);
  const { VERSION } = { VERSION: /VERSION = '(\d+)'/.exec(readFileSync(new URL('config.js', dir), 'utf8'))[1] };
  for (const f of ['index.html', 'app.js', 'home.js', 'views.js']) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const [, v] of src.matchAll(/\?v=(\d+)/g)) assert.equal(v, VERSION, `${f} imports v${v}, config says v${VERSION}`);
    assert.doesNotMatch(src, /eyJ[A-Za-z0-9_-]{20,}\.|https?:\/\/(?!www\.w3\.org)[a-z0-9.-]+:8123/i, `${f} contains a token or HA URL`);
  }
});

test('stone: temperatures round to the nearest half degree', () => {
  assert.deepEqual([26.89, 25.14, 24.8, 26.3, 26.25, 25, 22.5].map(S.halfDeg), ['27', '25', '25', '26.5', '26.5', '25', '22.5']);
  assert.equal(S.halfDeg('unavailable'), '');
});

test('stone: laundry phases and progress', () => {
  const w = (s) => S.laundryPhase(s, 'washer'), d = (s) => S.laundryPhase(s, 'dryer');
  assert.deepEqual(['wash', 'rinse', 'spin', 'end', 'pause', 'power_off', 'running'].map(w), ['wash', 'rinse', 'spin', 'end', 'pause', 'off', 'wash']);
  assert.deepEqual(['dry', 'cooling', 'end', 'power_off', 'running'].map(d), ['dry', 'cooling', 'end', 'off', 'dry']);
  const now = Date.parse('2026-12-01T10:00:00Z');
  assert.equal(S.laundryProgress('2026-12-01T10:30:00Z', 60, now), 0.5);
  assert.equal(S.laundryProgress('unknown', 60, now), null);
  assert.equal(S.laundryProgress('2026-12-01T10:30:00Z', 0, now), null);
});
