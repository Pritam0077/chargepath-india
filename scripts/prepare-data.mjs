import { readFileSync as read, writeFileSync as write, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { decode } = require('../public/js/planner.js');

function csv(input) {
  const rows = [];
  let line = [],
    value = '',
    quote = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '"') {
      if (quote && input[i + 1] === '"') {
        value += '"';
        i++;
      } else quote = !quote;
    } else if (!quote && (c === ',' || c === '\n')) {
      line.push(value.trim().replace(/\s+/g, ' '));
      value = '';
      if (c === '\n') {
        if (line.length > 1) rows.push(line);
        line = [];
      }
    } else value += c;
  }
  return rows;
}
const [keys, ...rows] = csv(read('raw-data/raw.csv', 'utf8') + '\n');
const stations = [];
for (const row of rows) {
  if (row.length !== keys.length) throw Error('Invalid CSV row');
  const s = Object.fromEntries(keys.map((k, i) => [k, row[i]]));
  const access = s.access.replace(/\|/g, '');
  const title = s.name.replace(/^[A-Z]{2}\s*\|\s*/, '').replace(/\s*\|\s*/g, ' · ');
  const address = s.address || [s.city || s.district, s.state].filter(Boolean).join(', ');
  const name = title || s.operator || 'EV charging station';
  const ather = /Ather Grid/i.test(s.sources);
  const restricted =
    /privat|permit|^no$|^20|1020/i.test(access) ||
    /\bprivate\b|staff only|closed permanently|permanently closed/i.test(name);
  const accessLabel = restricted
    ? 'Restricted access'
    : /member/i.test(access)
      ? 'Membership required'
      : /pay at/i.test(access)
        ? 'Pay at location'
        : '';
  if (!(+s.lat > 6 && +s.lat < 38 && +s.lng > 67 && +s.lng < 98)) continue;
  stations.push([
    +s.lat,
    +s.lng,
    name,
    s.operator,
    address,
    s.connectors,
    +s.max_power_kw,
    s.pricing,
    s.phone,
    +ather,
    accessLabel,
  ]);
}
const emit = (file, key, items) =>
  write('public/data/' + file + '.js', 'globalThis.' + key + '=' + JSON.stringify(items) + ';\n');
emit('stations', 'STATIONS', stations);
console.log('Sites', stations.length);
const states = new Map(
  read('raw-data/admin.txt', 'utf8')
    .split('\n')
    .filter((s) => s.startsWith('IN.'))
    .map((s) => [s.slice(3, 5), s.split('\t')[2]]),
);
const aliases = {
  Bangalore: 'Bengaluru',
  Mysore: 'Mysuru',
  Bombay: 'Mumbai',
  Calcutta: 'Kolkata',
  Madras: 'Chennai',
  Allahabad: 'Prayagraj',
  Gurgaon: 'Gurugram',
  Pondicherry: 'Puducherry',
  Cochin: 'Kochi',
  Poona: 'Pune',
  Trivandrum: 'Thiruvananthapuram',
  Baroda: 'Vadodara',
  Mangalore: 'Mangaluru',
  Nasik: 'Nashik',
  Belgaum: 'Belagavi',
  Bhubaneshwar: 'Bhubaneswar',
  Ahmadabad: 'Ahmedabad',
  Benares: 'Varanasi',
  Panaji: 'Panaji',
  Simla: 'Shimla',
  Calicut: 'Kozhikode',
  Hubli: 'Hubballi',
};
const places = [
  ['Mumbai', 'Maharashtra', 19.076, 72.8777, 50000000],
  ['Pune', 'Maharashtra', 18.5204, 73.8567, 49999999],
];
for await (const line of createInterface({
  input: createReadStream('raw-data/india/IN.txt'),
  crlfDelay: Infinity,
})) {
  const fields = line.split('\t');
  let [, , name, , lat, lng, kind, code, , , state, , , , pop] = fields;
  if (!states.has(state) || kind !== 'P' || (+pop === 0 && !/PPLA|PPLC|PPLX/.test(code))) continue;
  name = aliases[name] || name;
  if (['Mumbai', 'Pune'].includes(name) && state === '16') continue;
  places.push([name, states.get(state), +lat, +lng, +pop]);
}
places.sort((a, b) => b[4] - a[4]);
console.log('Places', places.length);
emit(
  'places',
  'PLACES',
  places.map((p) => p.slice(0, 4)),
);
const samples = {};
for (const mode of ['car', 'scooter']) {
  const t = JSON.parse(read('raw-data/' + mode + '.json')).trip;
  samples[mode] = { km: t.summary.length, seconds: t.summary.time, encoded: t.legs[0].shape };
  const route = { ...samples[mode], points: decode(t.legs[0].shape) };
  console.log(mode, route.points.length, 'route points');
}
emit('samples', 'SAMPLES', samples);
