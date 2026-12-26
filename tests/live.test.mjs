import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchLive, normalize } from '../worker/feed.mjs';
import { GET as vercelLive } from '../api/live.mjs';
import live from '../public/js/live.js';
import p from '../public/js/planner.js';

test('The built Worker identifies the deployed GitHub commit without caching', async () => {
  const { default: worker } = await import('../dist/server/index.js');
  const response = await worker.fetch(new Request('https://example.org/api/version'));
  const expected = /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA) ? process.env.GITHUB_SHA : null;
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { commit: expected });
});

const gun = (uid, status = 'AVAILABLE', kw = 160) => ({
  uid,
  status,
  connectors: [{ standard: 'IEC_62196_T2_COMBO', power_type: 'DC', max_electric_power: kw * 1000 }],
});
const station = {
  country_code: 'IN',
  party_id: 'VDY',
  publish: true,
  id: 'test',
  coordinates: { latitude: 19, longitude: 74 },
  name: 'Test location',
  evses: [gun('A'), gun('B', 'CHARGING'), gun('C', 'OUTOFORDER')],
};
const fake = (opts) => async () =>
  Response.json({ data: [station], status_code: 1000, timestamp: new Date().toISOString(), ...opts });
test('Vercel live status rejects stale reports and returns current connector states', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', fake({ timestamp: '2000-01-01T00:00:00Z' }));
  const stale = await vercelLive();
  assert.equal(stale.status, 503);
  assert.equal((await stale.json()).stations, undefined);
  upstream.mock.mockImplementation(fake());
  const response = await vercelLive();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const result = await response.json();
  assert.equal(result.provider, 'VDYUT');
  assert.deepEqual(result.stations[0].guns.map((g) => g.state), ['AVAILABLE', 'CHARGING', 'OUTOFORDER']);
});
test('Only public operator locations and matching CCS2 guns are displayed', () => {
  assert.equal(
    normalize([
      station,
      { ...station, publish: false, id: 'private' },
      { ...station, country_code: 'GB', id: 'abroad' },
    ]).length,
    1,
  );
  assert.equal(normalize([{ ...station, evses: [{ ...gun('A'), connectors: [] }] }]).length, 0);
  const duplicate = normalize([{ ...station, evses: [gun('A'), gun('A', 'OUTOFORDER')] }])[0];
  assert.equal(duplicate.guns.length, 1);
  assert.equal(duplicate.guns[0].state, 'UNKNOWN');
});
test('Reject upstream errors, stale timestamps and empty feeds', async () => {
  for (const options of [
    { status_code: 2001 },
    { timestamp: 'bad' },
    { timestamp: new Date(Date.now() - 125000).toISOString() },
    { data: [] },
  ]) {
    await assert.rejects(fetchLive(fake(options)));
  }
  await assert.rejects(fetchLive(async () => new Response('failure', { status: 502 })));
});
test('Counts separate charging, faults, unknown, reserved and power thresholds', async () => {
  const { stations } = await fetchLive(fake({}));
  const report = live.summary(stations[0].guns);
  assert.equal(report.free, 1);
  assert.equal(report.failed, 1);
  assert.equal(report.busy, 1);
  assert.equal(
    live.summary(
      [
        { state: 'AVAILABLE', kw: 25 },
        { state: 'CHARGING', kw: 160 },
      ],
      100,
    ).type,
    'busy',
  );
  assert.equal(
    live.summary([{ state: 'CHARGING' }, { state: 'UNKNOWN' }].map((g) => ({ ...g, kw: 120 }))).type,
    'unknown',
  );
  assert.equal(live.summary([{ state: 'OUTOFORDER', kw: 60 }]).type, 'down');
  assert.equal(live.summary([{ state: 'RESERVED', kw: 60 }]).type, 'busy');
});
test('A failed or expired report never stays free and cannot become a stop', async () => {
  const rows = [],
    store = live.create(rows),
    data = await fetchLive(fake({}));
  const payload = { ...data, age: 0 };
  store.ingest(payload);
  const options = {
    mode: 'car',
    plug: 'CCS2',
    minKW: 0,
    battery: 100,
    range: 100,
    radius: 2,
    freeOnly: true,
    readStatus: store.read,
  };
  const s = { id: 1, at: 60, off: 0, plug: 'CCS2@160kW' };
  const route = () => p.selection({ km: 120 }, [s], options);
  assert.equal(route().stops.length, 1);
  assert.equal(store.read(123).type, 'directory');
  store.discard();
  assert.equal(route().visible.length, 0);
  store.ingest({ ...payload, age: 120001 });
  assert.equal(route().visible.length, 0);
  for (const status of ['RESERVED', 'CHARGING', 'BLOCKED', 'OUTOFORDER', 'UNKNOWN', 'INOPERATIVE']) {
    payload.stations[0].guns = [{ state: status, kw: 160 }];
    store.ingest(payload);
    assert.equal(route().visible.length, 0);
    options.freeOnly = false;
    assert.equal(route().visible.length, 1);
    assert(route().gap);
    options.freeOnly = true;
  }
});
test('Compiled worker serves the entire app and rejects stray paths', async () => {
  const { default: site } = await import('../dist/server/index.js');
  const get = (path) => site.fetch(new Request('https://example.com' + path));
  const home = await get('/');
  assert.equal(home.status, 200);
  const html = await home.text();
  const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  assert(assets.includes('js/app.js') && assets.includes('css/styles.css'));
  for (const url of assets) assert.equal((await get('/' + url)).status, 200, url);
  assert.equal((await get('/vendor/dm-sans.woff2')).status, 200);
  for (const url of ['/raw-data/raw.csv', '/.env', '/server/index.js', '/worker/feed.mjs']) {
    assert.equal((await get(url)).status, 404, url);
  }
});
