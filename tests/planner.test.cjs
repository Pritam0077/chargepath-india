const assert = require('node:assert/strict');
const test = require('node:test');
const { matchStations, selection, decode, planStops, kw, plugs } = require('../public/js/planner');
require('../public/data/stations');
require('../public/data/samples');
require('../public/data/places');
test('Places, charger coordinates, and encoded sample routes are readable', () => {
  assert(PLACES.length > 9000 && STATIONS.length > 30000);
  for (const station of STATIONS) assert(station[0] > 6 && station[1] > 67);
  for (const sample of Object.values(SAMPLES)) {
    const pts = decode(sample.encoded);
    assert(Math.abs(pts[0][0] - 19.076) < 0.001 && Math.abs(pts.at(-1)[0] - 18.5204) < 0.001);
  }
});
test('Corridor follows the road, including segment interiors, and sorts by progress', () => {
  const route = {
    points: [
      [18, 74],
      [18, 75],
      [19, 75],
    ],
    km: 217,
  };
  const hits = matchStations(
    route,
    [
      [18.5, 75],
      [18.4, 74.4],
      [18.01, 74.45],
    ],
    2,
  );
  assert.deepEqual(
    hits.map((s) => s.id),
    [2, 0],
  );
  assert(hits[0].at > 46 && hits[0].at < 49);
  assert(Math.abs(hits[0].off - 1.112) < 0.01);
});
test('Reserve and detours matter on first, intermediate and final legs', () => {
  assert.equal(planStops(85, [], 100, 100).stops.length, 0);
  assert(planStops(85.01, [], 100, 100).gap);
  assert(planStops(100, [{ at: 84, off: 2 }], 100, 100).gap);
  assert(planStops(168, [{ at: 84, off: 1.1 }], 100, 100).gap);
  assert(
    planStops(
      220,
      [
        { at: 80, off: 4 },
        { at: 160, off: 4 },
      ],
      100,
      100,
    ).gap,
  );
  assert(
    !planStops(
      220,
      [
        { at: 80, off: 2 },
        { at: 160, off: 2 },
      ],
      100,
      100,
    ).gap,
  );
  assert(planStops(1, [], 100, 10).gap);
});
test('Power is matched on the selected connector and unknowns are not recommended', () => {
  const s = { at: 60, off: 1, network: 1, operator: 'Sample', plug: 'CCS2@60kW; Type2@7.4kW', power: 60 };
  assert.equal(kw(s, 'Type2'), 7.4);
  assert(!plugs(s).includes('Ather Grid'));
  const all = selection(
    { km: 110 },
    [
      { ...s, access: 'Restricted access' },
      { ...s, plug: '' },
    ],
    { range: 100, mode: 'car', battery: 100, radius: 5, plug: 'All', minKW: 0 },
  );
  assert.equal(all.visible.length, 2);
  assert(all.gap);
});
for (const mode of ['car', 'scooter']) {
  test('Mumbai to Pune sample works for ' + mode, () => {
    const r = SAMPLES[mode];
    r.points = decode(r.encoded);
    const near = matchStations(r, STATIONS);
    const config =
      mode === 'car'
        ? { battery: 70, range: 180, plug: 'CCS2' }
        : { battery: 90, range: 110, plug: '3-pin/15A' };
    const result = selection(r, near, { ...config, mode, radius: 2, minKW: 0 });
    assert(result.visible.length > 10);
    assert(!result.gap);
    assert(result.stops.length === (mode === 'car' ? 1 : 2));
    assert(result.stops.every((s) => plugs(s).includes(config.plug) && s.arrival >= 15));
    assert(result.arrival >= 15);
  });
}
