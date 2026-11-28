const { chromium } = require('playwright');
const BASE = 'http://localhost:8123';
const NAME = process.env.NAME || 'kiosk-home';
const PAGE = BASE + '/local/' + NAME + (process.env.SINGLE ? '.html' : '/index.html');
const log = async () => (await fetch(BASE + '/__log')).json();
const set = (id, state) => fetch(BASE + '/__state?' + new URLSearchParams({ id, s: state }));
const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) process.exitCode = 1;
};
const auth = () => localStorage.setItem('hassTokens', JSON.stringify({
  hassUrl: location.origin, clientId: location.origin + '/', access_token: 'mock',
  refresh_token: 'mock', expires: Date.now() + 3e6,
}));

(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(6500);
    const errors = [];
    p.on('pageerror', (error) => errors.push(error.message));
    await p.addInitScript(auth);
    await p.goto(PAGE);
    const trigger = p.getByRole('button', { name: 'Search entities', exact: true });
    const dialog = p.getByRole('dialog', { name: 'Entity search' });
    const query = dialog.getByRole('searchbox');
    const drawer = dialog.locator('details');
    const state = dialog.locator('[data-es-state]');
    const button = (name) => dialog.getByRole('button', { name, exact: true });
    await trigger.waitFor();
    await p.keyboard.press('Control+k');
    check('magnifying glass has an accessible name and no visible text or keyboard shortcut',
      !(await trigger.innerText()).trim() && !await dialog.isVisible() && !(await log()).searchSubscriptions);
    await trigger.press('Enter');
    await dialog.waitFor();
    check('opening search focuses input', await query.evaluate((input) => document.activeElement === input));

    async function select(phrase, id) {
      await query.fill(phrase);
      await dialog.locator(`[data-es-result="${id}"]`).waitFor();
      await query.press('Enter');
      await dialog.locator('[data-es-id]').filter({ hasText: id }).waitFor();
    }

    await select('demo flow', 'sensor.preview_flow');
    check('search discovers an entity outside the dashboard subscription',
      (await state.innerText()) === '12 L/min' && (await log()).searchSubscriptions === 1);
    check('attributes start collapsed and sensors have no action controls', !await drawer.evaluate((el) => el.open) &&
      !await dialog.locator('[data-es-controls] button').count());
    await drawer.locator('summary').click();
    const nested = drawer.getByText(/fixture/);
    await nested.waitFor();
    check('the disclosure reveals formatted attributes with sensitive values omitted',
      (await drawer.innerText()).includes('[Hidden]') && !(await drawer.innerText()).includes('mock-hidden'));
    check('Home Assistant hand-off is a same-origin native More Info link',
      await drawer.getByRole('link', { name: 'Open in Home Assistant' }).getAttribute('href') === '/?more-info-entity-id=sensor.preview_flow');
    await set('sensor.preview_flow', '16');
    await state.filter({ hasText: '16 L/min' }).waitFor();
    check('state updates while attributes stay expanded', await drawer.evaluate((el) => el.open));

    await select('switch.preview_pump', 'switch.preview_pump');
    check('a different entity starts with its attributes collapsed', !await drawer.evaluate((el) => el.open));
    await button('Turn on').click();
    await button('Turn off').waitFor();
    check('toggle sends an entity-scoped Home Assistant action', (await log()).data.some((x) =>
      x.svc === 'switch.turn_on' && x.data.entity_id === 'switch.preview_pump'));
    await select('light.kitchen_pendants', 'light.kitchen_pendants');
    await dialog.getByRole('slider').fill('73');
    await button('Apply').click();
    await dialog.getByText('Request sent.', { exact: true }).waitFor();
    check('dimmable light sends a brightness percentage', (await log()).data.some((x) =>
      x.svc === 'light.turn_on' && x.data.entity_id === 'light.kitchen_pendants' && x.data.brightness_pct === 73));
    await select('demo thermostat', 'climate.preview_thermostat');
    await dialog.getByLabel('Mode', { exact: true }).selectOption('heat');
    await dialog.getByLabel('Target temperature', { exact: true }).fill('22');
    await button('Apply').click();
    await state.filter({ hasText: 'Heat' }).waitFor();
    check('climate sends supported mode and target temperature changes', (await log()).data.some((x) =>
      x.svc === 'climate.set_temperature' && x.data.entity_id === 'climate.preview_thermostat' && x.data.temperature === 22));
    await select('demo target', 'number.preview_target');
    await dialog.getByLabel('Value', { exact: true }).fill('20');
    await button('Apply').click();
    await state.filter({ hasText: '20' }).waitFor();
    await select('demo mode', 'input_select.preview_mode');
    await dialog.getByLabel('Option', { exact: true }).selectOption('Night');
    await button('Apply').click();
    await state.filter({ hasText: 'Night' }).waitFor();
    check('number and select helpers apply through the matching domains',
      (await log()).data.some((x) => x.svc === 'number.set_value' && x.data.value === 20) &&
      (await log()).data.some((x) => x.svc === 'input_select.select_option' && x.data.option === 'Night'));
    await select('demo lock', 'lock.preview_lock');
    check('lock controls are left to Home Assistant', !await dialog.locator('[data-es-controls] button').count());
    await set('switch.preview_pump', 'unavailable');
    await select('demo pump', 'switch.preview_pump');
    await state.filter({ hasText: 'Unavailable' }).waitFor();
    check('offline entities show their status without controls', !await dialog.locator('[data-es-controls] button').count());
    await query.fill('no such entity exists');
    await dialog.getByText(/No matching entities/).waitFor();
    await p.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await p.waitForFunction(() => document.activeElement?.matches('.entity-search-button'));
    for (let i = 0; i < 20 && !(await log()).searchUnsubscribes; i++) await p.waitForTimeout(50);
    check('closing restores focus and releases the live all-entity subscription', (await log()).searchUnsubscribes === 1);

    await p.setViewportSize({ width: 390, height: 800 });
    await trigger.click();
    await select('demo flow', 'sensor.preview_flow');
    check('phone layout displays the selected entity and provides a way back to results', await button('Results').isVisible() &&
      await dialog.locator('.es-results').isHidden() && await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await button('Results').click();
    check('phone layout returns to the current results', await dialog.locator('.es-results').isVisible());
    check('no browser errors', !errors.length);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
