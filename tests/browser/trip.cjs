// End-to-end check of the locally served app. Use an isolated, headless browser.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1410, height: 880 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('Page error', e.message);
    });
    page.on('console', (e) => {
      if (e.type() === 'error') console.log('Console', e.text().slice(0, 240));
    });
    page.on('response', (r) => {
      if (r.url().includes('/route')) console.log('Router HTTP', r.status());
    });
    page.setDefaultTimeout(7000);
    await page.goto('http://127.0.0.1:5187/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#review');
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => null);
    console.log('Car summary', await page.locator('#summary').innerText());
    await page.screenshot({ path: 'test-results/desktop.png' });
    await page.locator('#list .suggested').first().click();
    await page.waitForSelector('.leaflet-popup-content');
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'test-results/stop.png' });
    await page.locator('.leaflet-popup-close-button').click();
    await page.locator('#review').click();
    await page.locator('#verify').click();
    await page.waitForFunction(() => document.querySelector('#verify')?.disabled !== true, null, {
      timeout: 46000,
    });
    console.log('Stop check', await page.locator('#dialogBody').innerText());
    await page.locator('#close').click();
    await page.locator('#save').click();
    await page.locator('#saved').click();
    assert.match(await page.locator('#dialogBody').innerText(), /Mumbai to Pune/);
    await page.locator('#close').click();
    await page.locator('#scooter').click();
    console.log('Scooter summary', await page.locator('#summary').innerText());
    await page.locator('#filters').click();
    await page.locator('#connector').selectOption('Type6');
    await page.locator('#filterForm button').click();
    assert.match(await page.locator('#summary').innerText(), /Range gap/);
    await page.locator('#reset').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'test-results/mobile.png' });
    await page.locator('#mapTab').click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'test-results/mobilemap.png' });
    await page.locator('#editTab').click();
    await page.locator('#from').fill('Bangalore');
    await page.locator('#from-options button').filter({ hasText: 'Bengaluru, Karnataka' }).first().click();
    await page.locator('#to').fill('Mysore');
    await page.locator('#to-options button').filter({ hasText: 'Mysuru, Karnataka' }).first().click();
    await page.locator('#plan').click();
    await page.waitForFunction(() => !document.querySelector('#plan').disabled, null, { timeout: 46000 });
    console.log(
      'New trip',
      await page.locator('#error').textContent(),
      await page.locator('#summary').innerText(),
      await page.locator('#count').textContent(),
    );
    assert.equal(await page.locator('#error').textContent(), '');
    assert.equal(await page.locator('body').getAttribute('data-tab'), 'map');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'test-results/second.png' });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
