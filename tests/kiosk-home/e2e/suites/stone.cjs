// Soft Stone page (www/kiosk-home-stone): the Home layout that differs from the other two pages.
// Rail, status card (sentence, lamp, alert buttons, bins pill, calendar strip), clock card, round lights,
// cars, quick actions, the alarm/garage/solar card, and the pop-ups added for this page.
const { chromium } = require('playwright');
const BASE = 'http://localhost:8123', PAGE = BASE + '/local/' + (process.env.NAME || 'kiosk-home-stone') + (process.env.SINGLE ? '.html' : '/index.html');
const R = []; const check = (n, c, x = '') => R.push(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' (' + x + ')' : ''}`);
const calls = async () => (await (await fetch(BASE + '/__log')).json()).calls;
const setState = (id, s) => fetch(`${BASE}/__state?id=${encodeURIComponent(id)}&s=${encodeURIComponent(s)}`);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const tokens = () => localStorage.setItem('hassTokens', JSON.stringify({ hassUrl: location.origin, clientId: location.origin + '/', access_token: 'x', refresh_token: 'r', expires: Date.now() + 3e6 }));

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(tokens); await p.goto(PAGE); await sleep(1500);
  const text = (sel) => p.locator(sel).first().textContent();
  const open = () => p.locator('#sheet').evaluate((d) => d.open);
  const close = async () => { await p.keyboard.press('Escape'); await sleep(250); };

  // Rail: the home icon first, no separate Home tab, search at the foot.
  check('rail starts with the home icon', await p.locator('#tabs > .homebtn[href="#home"]').count() === 1 && await p.locator('#tabs .tab .lbl', { hasText: /^Home$/ }).count() === 0);
  check('rail has Security and Search', await p.locator('#tabs a[href="#security"]').count() === 1 && await p.locator('#tabs [data-act="entity-search"]').count() === 1);

  // Status card: the mock starts with the garage and side door open → urgent, with the alert's buttons.
  check('status card is red for the side door', await p.locator('#statusplate').getAttribute('data-level') === 'urgent' && /Act now/.test(await p.locator('#lampbtn').getAttribute('aria-label')));
  check('no separate level word under the lamp', await p.locator('#lvl').count() === 0);
  check("no Who's home plate; faces under the lamp", await p.locator('.peopleplate').count() === 0 && await p.locator('#faces .face').count() === 2);
  check('sentence leads with the alert', /Garage and side doors open\./.test(await text('#banner .lead')), await text('#banner .status'));
  check('the alert is its own line, the details under it', await p.locator('#banner .status .lead').evaluate((e) => getComputedStyle(e).display === 'block'));
  check('durations never split', !/\d h \d| \d min/.test((await text('#banner .rest')).replace(/ /g, '~')), await text('#banner .rest'));
  check('alert buttons in the card', await p.locator('#banner [data-act="close-garage"]').count() === 1 && await p.locator('#banner [data-act="keep-side"]').count() === 1);

  // Calendar strip: two events, tap for the rest.
  check('next events in the status card tray', await p.locator('#cal .calitem').count() >= 2);
  await p.locator('#cal .calitem').first().click(); await sleep(300);
  check('calendar pop-up lists the events', await open() && /Family calendar/.test(await text('#sheet h2')) && await p.locator('#sheet .evlist .evd').count() >= 2);
  await close();

  // Press and hold the calendar: Kiosk Satellite's Week view.
  { const bx = await p.locator('#cal .calitem').first().boundingBox();
    await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await sleep(700); await p.mouse.up(); await sleep(300);
    const lg = await (await fetch(BASE + '/__log')).json();
    check('holding the calendar opens the kiosk Week view', JSON.stringify(lg.data.at(-1)) === JSON.stringify({ svc: 'select.select_option', data: { entity_id: 'select.kitchen_tab_calendar_view', option: 'Week' } }) && !(await open()), JSON.stringify(lg.data.at(-1))); }

  // Bins pill: the day before collection and collection day only.
  check('no bins pill two days out', (await p.locator('#bins').innerHTML()).trim() === '');
  await setState('sensor.general_waste', '1'); await setState('sensor.recycling', '1'); await sleep(500);
  check('day before: Bins due tomorrow, with both bins', /Bins due tomorrow/.test(await text('#bins')) && await p.locator('#bins .wbin').count() === 2 && await p.locator('#bins .binbar.due').count() === 1);
  await setState('sensor.general_waste', '0'); await setState('sensor.recycling', '0'); await sleep(500);
  check('collection day: Keep bins out', /Keep bins out/.test(await text('#bins')) && await p.locator('#bins .binbar.out').count() === 1);
  await setState('sensor.general_waste', '7'); await setState('sensor.recycling', '7'); await sleep(500);
  check('other days: hidden', (await p.locator('#bins').innerHTML()).trim() === '');

  // Clock card: date, India and Austin, weather.
  check('clock card has India, Austin and weather', /India/.test(await text('.clockplate')) && /Austin/.test(await text('.clockplate')) && (await text('#india')).length > 3 && /°/.test(await text('#wx')));
  check('clock card shows the date, not a greeting', !/Good (morning|afternoon|evening)/.test(await text('#hello')) && /\d/.test(await text('#hello')));

  // Lights: six round buttons; a tap toggles.
  check('six favourite lights', await p.locator('#lights .light').count() === 6);
  const off = p.locator('#lights .light:not(.on):not(.unavailable)').first();
  const lid = await off.getAttribute('data-arg'); await off.click(); await sleep(350);
  check('round light toggles', await p.locator(`#lights [data-arg="${lid}"]`).evaluate((e) => e.classList.contains('on')) && (await calls()).at(-1) === 'homeassistant.toggle', lid);
  check('All lights goes to the Lights view', await p.locator('#lights a.pillbtn[href="#lights"]').count() === 1);

  // Quick actions: Good night (two taps), Good evening, Announce, More.
  check('six quick actions in order', (await p.locator('#actions .act .name').allTextContents()).join('|') === 'Good night|Good evening|Announce|Robbie|Media|More');
  check('More subheading', /Lost phone, WiFi/.test(await text('#actions [data-act="more-actions"] .sub')));
  await p.locator('#actions [data-act="call"]').click(); await sleep(300);
  check('Good evening runs scene.good_evening', (await calls()).at(-1) === 'scene.turn_on');
  let n = (await calls()).length;
  await p.locator('#actions [data-act="good-night"]').click(); await sleep(200);
  check('Good night asks for a second tap', (await calls()).length === n && /Tap again/.test(await text('#actions [data-act="good-night"]')));
  await p.locator('#actions [data-act="good-night"]').click(); await sleep(300);
  check('Good night runs on the second tap', (await calls()).at(-1) === 'scene.turn_on' && (await calls()).length === n + 1);
  await p.locator('#actions [data-act="more-actions"]').click(); await sleep(300);
  const more = await text('#sheet');
  check('More: aircon, front door, Good morning, Festive, WiFi, Lost Phone', ['Living aircon', 'Front door', 'Good morning', 'Festive', 'Guest WiFi', 'Lost Phone'].every((w) => more.includes(w))
    && (await p.locator('#sheet .acts .tile').first().getAttribute('data-act')) === 'aircon' && (await p.locator('#sheet .acts .tile').nth(1).getAttribute('data-act')) === 'front-toggle', more.replace(/\s+/g, ' ').slice(0, 160));
  n = (await calls()).length;
  await p.locator('#sheet [data-act="front-toggle"]').click(); await sleep(200);
  const fdArmed = (await calls()).length === n;
  await p.locator('#sheet [data-act="front-toggle"]').click(); await sleep(300);
  check('More: front door unlock asks twice, then toggles', fdArmed && (await calls()).at(-1) === 'input_boolean.toggle');
  await p.locator('#sheet [data-arg="scene.turn_on|scene.good_morning"]').click(); await sleep(300);
  check('More: Good morning runs its scene', (await calls()).at(-1) === 'scene.turn_on');
  await p.locator('#sheet [data-act="lost-phone"]').click(); await sleep(300);
  check('Lost Phone asks for the passcode', await p.locator('#sheet #lpdial').count() === 1);
  await close();

  // Alarm, garage, solar.
  await p.locator('#alarm [data-act="alarm-arm-home"]').click(); await sleep(300);
  check('Arm opens the alarm code dial', await p.locator('#sheet #lpdial').count() === 1 && await p.locator('#sheet [data-chip]').count() === 2);
  await close();
  check('garage row is red while open', await p.locator('#gdoor').evaluate((e) => e.classList.contains('alert')));
  n = (await calls()).length;
  await p.locator('#gdoor [data-act="garage-toggle"]').click(); await sleep(400);
  check('closing the garage shows its camera first', await open() && /Close the garage door\?/.test(await text('#sheet h2')) && await p.locator('#sheet #live').count() === 1 && (await calls()).length === n);
  await close();
  await p.locator('#solar [data-act="energy"]').click(); await sleep(300);
  check('solar opens the energy pop-up', await open() && /Energy/.test(await text('#sheet h2')) && await p.locator('#sheet .eflow .enode').count() === 3);
  await p.locator('#sheet [data-arg="#energy-dashboard"]').click(); await sleep(500);
  check('energy pop-up opens the full dashboard', (await p.evaluate(() => location.hash)) === '#energy-dashboard' && !(await open()));
  await p.locator('#tabs .homebtn').click(); await sleep(400);
  check('home icon returns to Home', (await p.evaluate(() => location.hash)) === '#home' && await p.locator('#home-body').isVisible());

  // Cars: a tap opens the car pop-up.
  check('two car cards', await p.locator('#cars .carbtn').count() === 2);
  await p.locator('#cars .carbtn').nth(1).click(); await sleep(300);
  check('car card opens its pop-up', await open() && /Bluey/.test(await text('#sheet')));
  await close();

  // Scenes show as on: run within the last 8 hours, the most recent one lights up (Home and the Lights view).
  await setState('scene.good_evening', new Date(Date.now() - 600000).toISOString()); await sleep(500);
  check('Good evening shows as on', await p.locator('#actions [data-act="call"]').evaluate((e) => e.classList.contains('on') && e.getAttribute('aria-pressed') === 'true') && /On/.test(await text('#actions [data-act="call"] .sub')));
  check('Good night is not on at the same time', !(await p.locator('#actions [data-act="good-night"]').evaluate((e) => e.classList.contains('on'))));

  // Calendar pop-up shows the whole location, not cut off.
  await p.locator('#cal .calitem').first().click(); await sleep(300);
  check('calendar pop-up shows each location in full', await p.locator('#sheet .evd .where').count() >= 1 && await p.locator('#sheet .evd .where').first().evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && getComputedStyle(e).whiteSpace !== 'nowrap'));
  await close();

  // Aircon: a slider sets the target temperature on release.
  await p.locator('#actions [data-act="more-actions"]').click(); await sleep(300);
  await p.locator('#sheet [data-act="aircon"]').click(); await sleep(300);
  check('aircon has a temperature slider', await p.locator('#sheet #acTemp').count() === 1);
  n = (await calls()).length;
  await p.locator('#sheet #acTemp').evaluate((r) => { r.value = '22'; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }); await sleep(300);
  check('slider sets the temperature once', (await calls()).at(-1) === 'climate.set_temperature' && (await calls()).length === n + 1 && /22°/.test(await text('#sheet #acTempLabel')));
  // + taps add up on screen straight away and send a single command once they stop.
  const before = Number(await p.locator('#sheet #acTemp').inputValue());
  const step = Number(await p.locator('#sheet .tbtn').last().getAttribute('data-temp'));
  n = (await calls()).length;
  for (let i = 0; i < 3; i++) await p.locator('#sheet .tbtn').last().click();
  const shown = Number(await p.locator('#sheet #acTemp').inputValue());
  check('+ taps add up at once', Math.abs(shown - (before + 3 * step)) < 1e-6 && (await text('#sheet #acTempLabel')).startsWith(String(shown)), `${before} → ${shown}`);
  await sleep(1000);
  check('one set_temperature after the taps', (await calls()).length === n + 1 && (await calls()).at(-1) === 'climate.set_temperature');
  await p.locator('#sheet .tbtn').first().click(); await sleep(1000);
  check('− steps down', Math.abs(Number(await p.locator('#sheet #acTemp').inputValue()) - (shown - step)) < 1e-6);
  await close();

  // Robbie and Media on Home open their pop-ups.
  for (const a of ['robbie', 'media']) { await p.locator(`#actions [data-act="${a}"]`).click(); await sleep(400); check(`${a} opens from quick actions`, await open()); await close(); }

  // Home status pop-up: everyone's card, kids, and every alert (snoozed ones under Snoozed).
  await setState('input_boolean.alert_banner_snooze', 'on'); await setState('sun.sun', 'below_horizon'); await setState('binary_sensor.patio_door_contact', 'on'); await sleep(500);
  await p.locator('#lampbtn').click(); await sleep(400);
  const st8 = await text('#sheet');
  check('Home status: person cards', await p.locator('#sheet .pcard').count() === 2 && /Home status/.test(st8));
  check('Home status: snoozed alert listed', /Snoozed/.test(st8) && /Patio door open/.test(st8), st8.replace(/\s+/g, ' ').slice(0, 200));
  await p.locator('#sheet [data-act="resume-alerts"]').click(); await sleep(300);
  check('Show on Home again turns snooze off', (await calls()).at(-1) === 'input_boolean.turn_off');
  await close();
  await setState('input_boolean.alert_banner_snooze', 'off'); await setState('binary_sensor.patio_door_contact', 'off'); await setState('sun.sun', 'above_horizon');

  // Kids in the status sentence (calm) is checked at the end; the calendar tray scrolls sideways.
  check('calendar tray scrolls when there are more than two events', await p.locator('#cal .calitem').count() > 2 && await p.locator('#cal').evaluate((e) => e.scrollWidth > e.clientWidth + 10));

  // AC off timer: presets and custom start the room's timer; Cancel stops it.
  await p.evaluate(() => { location.hash = '#homeclimate'; }); await sleep(500);
  await p.locator('#subview [data-act="ac-timer"]').click(); await sleep(300);
  await p.locator('#sheet [data-act="act-room"][data-arg="Bedroom AC"]').click(); await sleep(200);
  await p.locator('#sheet [data-act="act-dur"][data-arg="30 minutes"]').click(); await sleep(200);
  await p.locator('#sheet [data-act="act-start"]').click(); await sleep(300);
  let lg = await (await fetch(BASE + '/__log')).json();
  check('timer preset starts the room timer', JSON.stringify(lg.data.at(-1)) === JSON.stringify({ svc: 'timer.start', data: { entity_id: 'timer.ac_off_bedroom', duration: '00:30:00' } }), JSON.stringify(lg.data.at(-1)));
  await p.locator('#sheet [data-act="act-dur"][data-arg="Custom"]').click(); await sleep(200);
  for (let i = 0; i < 2; i++) await p.locator('#sheet [data-act="act-custom"][data-arg="15"]').click();
  await p.locator('#sheet [data-act="act-start"]').click(); await sleep(300);
  lg = await (await fetch(BASE + '/__log')).json();
  check('custom duration starts the room timer', lg.data.at(-1).svc === 'timer.start' && /^0[0-9]:[0-5][05]:00$/.test(lg.data.at(-1).data.duration) && lg.data.at(-1).data.duration !== '00:30:00', JSON.stringify(lg.data.at(-1)));
  await p.locator('#sheet [data-act="act-cancel"]').first().click(); await sleep(300);
  check('Cancel stops a running timer', (await calls()).at(-1) === 'timer.cancel');
  await close();
  await p.evaluate(() => { location.hash = '#kidsroom'; }); await sleep(500);
  check('Kids Rooms chips show whole labels', await p.locator('#subview .panel.kid .chip > span').evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1)));
  await p.locator('#tabs .homebtn').click(); await sleep(400);

  // Laundry: an animated washer and dryer whose phase follows the status sensors.
  await setState('sensor.washer_current_status', 'spin'); await setState('sensor.dryer_current_status', 'dry');
  await p.evaluate(() => { location.hash = '#laundry'; }); await sleep(600);
  check('laundry: washer spins, dryer dries', (await p.locator('.lmach').evaluateAll((e) => e.map((x) => x.dataset.phase))).join(',') === 'spin,dry');
  check('laundry: drum is animated', await p.locator('.lmach.washer .laundry').evaluate((e) => getComputedStyle(e).animationName) === 'lspin');
  await setState('sensor.washer_current_status', 'end'); await sleep(400);
  check('laundry: finished shows End', (await p.locator('.lmach.washer').getAttribute('data-phase')) === 'end' && /End/.test(await text('.lmach.washer .lcd')) && /Finished/.test(await text('.lpanel .lstate')));
  await setState('sensor.washer_current_status', 'power_off'); await setState('sensor.dryer_current_status', 'power_off');
  await p.locator('#tabs .homebtn').click(); await sleep(400);

  // Every sub-view opens from the rail or a route and shows its content, then the home icon comes back.
  for (const r of ['rooms', 'lights', 'homeclimate', 'security', 'music', 'energy-dashboard', 'living-room', 'kidsroom', 'garage', 'outdoor', 'laundry']) {
    if (r === 'rooms') { await p.locator('#tabs [data-act="rooms"]').click(); await sleep(300); check('Rooms lists the rooms', await open() && await p.locator('#sheet [data-arg="#garage"]').count() === 1); await close(); continue; }
    await p.evaluate((h) => { location.hash = h; }, `#${r}`); await sleep(500);
    const shown = await p.locator('#subview').isVisible() && (await p.locator('#subview').innerHTML()).length > 200;
    check(`view ${r} renders`, shown && !(await p.locator('#home-body').isVisible()));
  }
  await p.locator('#tabs .homebtn').click(); await sleep(400);

  // When everything is put right, the card goes calm with a sentence about the house.
  for (const [id, s] of [['binary_sensor.side_door_contact', 'off'], ['binary_sensor.garage_door_sensor_contact', 'off'], ['cover.garage_door_v2', 'closed']]) await setState(id, s);
  await sleep(600);
  const calm = await text('#banner .status');
  check('calm: All clear plus who is home', await p.locator('#statusplate').getAttribute('data-level') === 'calm' && /^All clear\./.test(calm) && /Sushen's home/.test(calm), calm);
  check('calm: kids in the sentence', /Samar in room/.test(calm), calm);
  await setState('binary_sensor.shanaya_presence_sensor_presence', 'on'); await sleep(400);
  check('calm: both kids in their rooms', /both kids in their rooms/.test(await text('#banner .status')));

  check('no page errors', !errs.length, errs.join(' | '));
  await b.close();
  console.log(R.join('\n'));
})();
