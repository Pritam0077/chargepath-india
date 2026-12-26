// The VDYUT Locations endpoint reads each connector's live connection at request time.
// EVSE.last_updated is the last transition, not the last successful observation.
const endpoint = 'https://api.vdyut.in/ocpi/2.2.1/locations';
const states = new Set([
  'AVAILABLE',
  'CHARGING',
  'RESERVED',
  'BLOCKED',
  'OUTOFORDER',
  'INOPERATIVE',
  'UNKNOWN',
]);
const clean = (s) => (typeof s === 'string' ? s.trim().slice(0, 200) : '');
const safeTime = (value, now) => {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp < now - 120000 || timestamp > now + 20000)
    throw Error('Old or missing operator timestamp');
  return Math.min(timestamp, now);
};
export function normalize(data) {
  const result = new Map();
  for (const item of data) {
    if (item?.publish !== true || item.country_code !== 'IN' || item.party_id !== 'VDY') continue;
    const lat = Number(item.coordinates?.latitude),
      lng = Number(item.coordinates?.longitude),
      id = clean(item.id);
    if (!id || !clean(item.name) || !(6 < lat && lat < 38 && 67 < lng && lng < 98)) continue;
    const guns = new Map();
    for (const evse of item.evses || []) {
      const uid = clean(evse?.uid);
      if (!uid || evse.status === 'REMOVED') continue;
      const connector = evse.connectors?.find(
        (c) => c?.standard === 'IEC_62196_T2_COMBO' && c.power_type === 'DC',
      );
      if (!connector) continue;
      const watts = Number(connector.max_electric_power);
      const kw = watts > 0 && watts <= 1000000 ? watts / 1000 : 0;
      const state = states.has(evse.status) ? evse.status : 'UNKNOWN';
      const previous = guns.get(uid);
      guns.set(uid, { uid, kw, state: previous && previous.state !== state ? 'UNKNOWN' : state });
    }
    const address = clean(item.address),
      city = clean(item.city);
    if (guns.size)
      result.set(id, {
        id,
        name: clean(item.name),
        lat,
        lng,
        area: [address, address.endsWith(city) ? '' : city].filter(Boolean).join(', '),
        guns: [...guns.values()],
      });
  }
  return [...result.values()];
}
export async function fetchLive(request = fetch, clock = Date.now) {
  const list = [];
  let observed = Infinity;
  for (let offset = 0; offset < 2000; offset += 100) {
    const response = await request(endpoint + '?offset=' + offset + '&limit=100', {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw Error('Unavailable');
    const page = await response.json();
    if (page.status_code !== 1000 || !Array.isArray(page.data)) throw Error('Invalid operator response');
    observed = Math.min(observed, safeTime(page.timestamp, clock()));
    list.push(...page.data);
    if (
      page.data.length < 100 ||
      (response.headers.has('x-total-count') && list.length >= Number(response.headers.get('x-total-count')))
    )
      break;
  }
  const stations = normalize(list);
  if (!stations.length) throw Error('No current listings');
  return { provider: 'VDYUT', observed, stations };
}
let previous = null;
export async function liveResponse() {
  const headers = { 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' };
  try {
    const now = Date.now();
    if (!previous || now - previous.observed >= 55000 || previous.observed > now)
      previous = await fetchLive();
    const age = Math.max(0, Date.now() - previous.observed);
    if (age >= 120000) throw Error('Expired');
    return Response.json({ ...previous, age }, { headers });
  } catch {
    previous = null;
    return Response.json({ error: 'The operator feed is unavailable.' }, { status: 503, headers });
  }
}
