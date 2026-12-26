const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('Page error', e.message);
    });
    page.on('console', (e) => {
      if (e.type() === 'error') console.log(e.text().slice(0, 200));
    });
    page.setDefaultTimeout(10000);
    const check = page.waitForResponse((r) => r.url().endsWith('/api/live'), { timeout: 16000 });
    await page.goto('http://127.0.0.1:5187/', { waitUntil: 'domcontentloaded' });
    const response = await check;
    console.log('Live response', response.status());
    assert.equal(response.status(), 200);
    await page.locator('#liveButton').click();
    await page.waitForSelector('.gunRow');
    console.log(await page.locator('.livePanel').innerText());
    await page.screenshot({ path: 'test-results/coverage.png' });
    await page.locator('#showLiveRoute').click();
    await page.waitForFunction(() => !document.querySelector('#plan').disabled, null, { timeout: 45000 });
    assert.equal(await page.locator('#error').textContent(), '');
    await page.waitForSelector('.liveMarker');
    const station = page.locator('#list .station').filter({ hasText: 'VDYUT' }).first();
    console.log('On route', await station.innerText());
    await page.waitForTimeout(950);
    await page.screenshot({ path: 'test-results/live-map.png' });
    await station.click();
    await page.locator('.statusDetail summary').click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'test-results/live-popup.png' });
    await page.locator('.leaflet-popup-close-button').click();
    await page.locator('#filters').click();
    await page.locator('#freeOnly').check();
    await page.locator('#filterForm button').click();
    const available = (await response.json()).stations.filter((s) =>
      s.guns.some((g) => g.state === 'AVAILABLE'),
    );
    if (available.length === 1) assert.equal(await page.locator('#count').innerText(), '1');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#liveButton').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'test-results/live-mobile.png' });
    await page.context().setOffline(true);
    await page.waitForFunction(() =>
      document.querySelector('.livePanel').textContent.includes('unavailable'),
    );
    assert.equal(await page.locator('.liveTag.free').count(), 0);
    assert.equal(await page.locator('.liveMarker.free').count(), 0);
    assert.equal(await page.locator('#count').innerText(), '0');
    assert.deepEqual(errors, []);
    console.log('Passed coverage panel, route display, filters and offline invalidation');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
