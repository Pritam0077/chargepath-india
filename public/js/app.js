'use strict';
const $ = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  signal:
    '<circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.7 7.5a6.2 6.2 0 0 0 0 9m8.6-9a6.2 6.2 0 0 1 0 9M4.6 4.7a10.4 10.4 0 0 0 0 14.6m14.8 0a10.4 10.4 0 0 0 0-14.6"/>',
  route:
    '<circle cx="5" cy="6" r="3"/><circle cx="19" cy="18" r="3"/><path d="M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>',
  help: '<circle cx="12" cy="12" r="9.4"/><path d="M9.5 9a2.6 2.6 0 1 1 4 2c-1 .6-1.5 1-1.5 2.4M12 16.8v.1"/>',
  reset: '<path d="M3 4v6h6m-6 0a9 9 0 1 1 2 8"/>',
  car: '<path d="M3 11 5.3 6.3A2.1 2.1 0 0 1 7.4 5h9.2a2.1 2.1 0 0 1 2.1 1.3L21 11M2 10l2 1h16l2-1M3 12l-1 2v4h20v-4l-1-2M4 18v2h3v-2m10 0v2h3v-2M5.5 14.5h2m9 0h2"/>',
  scooter:
    '<circle cx="5.5" cy="17.8" r="2.5"/><circle cx="19" cy="17.8" r="2.5"/><path d="M2 16c1-4 3-5 6.5-5h1l1.5 4h3l2.8-5-1.2-5h-3M4.5 9h5M16 6h3l.6 2.6h-3M8 18h7l2-6.4c2.4 0 4 1.4 4.8 3.4"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  swap: '<path d="M8 19V5L4 9m4-4 4 4m4-4v14l4-4m-4 4-4-4"/>',
  gauge:
    '<path d="M3 18a10 10 0 1 1 18 0ZM12 15l5-6M6 12h.2M8 8h.3m3.7-1.2v.1"/><circle cx="12" cy="15" r="1"/>',
  battery: '<rect x="1.5" y="6" width="18" height="12" rx="2.5"/><path d="M22 10.5v3M5 9.5v5m3-5v5m3-5v5"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16.5 16.5 5 5"/>',
  filter:
    '<path d="M3 7h3m4 0h11M3 17h10m4 0h4"/><circle cx="8" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  fit: '<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  star: '<path fill="currentColor" d="m12 2 3.1 6.6 7.2 1-5.2 5.2 1.2 7.2-6.3-3.4L5.6 22l1.2-7.2-5.1-5.2 7.1-1Z"/>',
  bolt: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  map: '<path d="M2 6 9 3l6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  plug: '<path d="M5.5 9h13v2.5a6.5 6.5 0 0 1-13 0ZM9 9V3m6 6V3m-3 15v4"/>',
  charger:
    '<rect x="3" y="2.5" width="12" height="18.5" rx="2" fill="white"/><path d="m10 6-3.5 5H11l-3 5m7-7h1.5a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3M2 21h15"/>',
  trash: '<path d="M3 6h18M6 6l1 15h10l1-15M10 6V3h4v3M10 10v7m4-7v7"/>',
  target:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3M12 22v-3M2 12h3"/>',
  check: '<path d="M4 13l5 5L20 6"/>',
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
  paths[k] +
  '</svg>';
document.querySelectorAll('[data-i]').forEach((e) => (e.outerHTML = icon(e.dataset.i)));
let toastTimer;
function toast(msg) {
  clearTimeout(toastTimer);
  $('toast').textContent = msg;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3500);
}
function dialog(title, body) {
  $('dialogTitle').textContent = title;
  $('dialogBody').innerHTML = body;
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
}
const closeDialog = () => $('dialog').close();
$('close').onclick = closeDialog;
$('dialog').onclick = (e) => {
  if (e.target === $('dialog')) {
    const b = e.target.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) closeDialog();
  }
};
const mobile = matchMedia('(max-width:760px)');
const defaults = (mode) => ({
  mode,
  range: mode === 'car' ? 180 : 110,
  battery: mode === 'car' ? 70 : 90,
  plug: Planner.connectors[mode][0],
  radius: 2,
  minKW: 0,
});
let current,
  mode = 'car',
  fields = { from: PLACES[0], to: PLACES[1] },
  criteria = defaults('car'),
  tab = 'edit',
  version = 0;
const label = (p) => p[0] + (p[1] && p[1] !== p[0] ? ', ' + p[1] : '');
const coords = (p) => p.slice(2, 4);
const formatPlug = (v) =>
  ({ Type2: 'Type 2', Type6: 'Type 6', '3-pin/15A': '15A socket', All: 'All stations' })[v] || v;
const niceKm = (n) =>
  n > 0 && n < 1 ? Math.max(1, Math.round(n * 1000)) + ' m' : Number(n.toFixed(1)) + ' km';
const time = (seconds) => {
  const m = Math.max(1, Math.round(seconds / 60));
  return (m >= 60 ? Math.floor(m / 60) + ' hr ' : '') + (m % 60 ? (m % 60) + ' min' : '');
};
const short = (s) => s.name.split(/,|\s+\(|\s+[-–]\s+Expressway/i)[0].trim() || s.name;
const modeName = (m) => (m === 'car' ? 'EV car' : 'Scooter');
const mapsURL = (s, mode) =>
  'https://www.google.com/maps/dir/?api=1&destination=' +
  s.lat +
  ',' +
  s.lng +
  '&travelmode=' +
  (mode === 'car' ? 'driving' : 'two-wheeler');
const external = ' target="_blank" rel="noopener noreferrer"';
function setPlace(id, p) {
  fields[id] = p;
  $(id).value = label(p);
  hideOptions(id);
}
const norm = (t) =>
  t
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
const aliases = {
  bengaluru: 'bangalore bengalooru',
  mumbai: 'bombay',
  chennai: 'madras',
  mysuru: 'mysore',
  gurugram: 'gurgaon',
  kolkata: 'calcutta',
  bhubaneswar: 'bhubaneshwar bhubaneswar',
  puducherry: 'pondicherry',
  kochi: 'cochin',
  thiruvananthapuram: 'trivandrum',
  visakhapatnam: 'vizag vishakhapatnam',
  prayagraj: 'allahabad',
  mangaluru: 'mangalore',
  kozhikode: 'calicut',
  vadodara: 'baroda',
  varanasi: 'banaras kashi',
  belagavi: 'belgaum',
  panaji: 'goa panjim',
  chhatrapati: 'aurangabad',
};
const searchIndex = PLACES.map((p) => ({
  p,
  name: norm(p[0]),
  full: norm(label(p)),
  alt: (aliases[norm(p[0])] || '').split(' '),
}));
const matched = (q) => {
  q = norm(q);
  if (!q) return PLACES.slice(0, 5);
  const xy = q.split(/\s*,\s*/).map(Number);
  if (xy.length === 2 && xy[0] > 6 && xy[0] < 38 && xy[1] > 67 && xy[1] < 98) return [[q, '', ...xy]];
  const exact = [],
    prefix = [],
    partial = [];
  for (const r of searchIndex) {
    if (r.name === q || r.full === q || r.alt.includes(q)) exact.push(r.p);
    else if (r.full.startsWith(q) || r.alt.some((a) => a.startsWith(q))) prefix.push(r.p);
    else if (r.name.includes(q)) partial.push(r.p);
  }
  return [...exact, ...prefix, ...partial].slice(0, 6);
};
const options = {};
function hideOptions(id) {
  $(id + '-options').hidden = true;
  $(id).setAttribute('aria-expanded', 'false');
  $(id).removeAttribute('aria-activedescendant');
}
function validInput(p) {
  return p && p.length === 4 && Number.isFinite(p[2]) && Number.isFinite(p[3]);
}
function showOptions(id, entries) {
  const input = $(id),
    box = $(id + '-options'),
    q = input.value.trim();
  const results = entries || matched(q);
  const items = results.map((p) => ({ title: label(p), icon: 'pin', action: () => setPlace(id, p) }));
  if (!entries && q && !fields[id])
    items.push({ title: 'Search India for “' + q + '”', icon: 'search', action: () => searchIndia(id, q) });
  if (id === 'from')
    items.unshift({ title: 'Use my current location', icon: 'target', action: () => locate(id) });
  if (!items.length) return hideOptions(id);
  options[id] = { items, index: -1 };
  box.innerHTML = items
    .map(
      (it, i) =>
        '<button type="button" id="' +
        id +
        'opt' +
        i +
        '" role="option" aria-selected="false" tabindex="-1">' +
        icon(it.icon) +
        '<span>' +
        esc(it.title) +
        '</span></button>',
    )
    .join('');
  [...box.children].forEach((button, i) => {
    button.onmousedown = (e) => e.preventDefault();
    button.onclick = () => {
      hideOptions(id);
      items[i].action();
    };
  });
  box.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}
for (const id of ['from', 'to']) {
  const input = $(id),
    box = $(id + '-options');
  input.onfocus = () => {
    input.select();
    showOptions(id);
  };
  input.oninput = () => {
    fields[id] = null;
    showOptions(id);
  };
  input.onkeydown = (e) => {
    if (e.key === 'Escape') return hideOptions(id);
    if (box.hidden) return;
    const opts = options[id];
    if (e.key === 'Enter' && opts.index >= 0) {
      e.preventDefault();
      hideOptions(id);
      opts.items[opts.index].action();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      opts.index = (opts.index + (e.key === 'ArrowDown' ? 1 : -1) + opts.items.length) % opts.items.length;
      [...box.children].forEach((el, i) => el.setAttribute('aria-selected', i === opts.index));
      input.setAttribute('aria-activedescendant', box.children[opts.index].id);
      box.children[opts.index].scrollIntoView({ block: 'nearest' });
    }
  };
  input.onblur = () =>
    setTimeout(() => {
      if (document.activeElement !== input) hideOptions(id);
    }, 170);
}
function locate(id) {
  if (!navigator.geolocation) return toast('Location is unavailable. Enter a town or coordinates.');
  toast('Getting your location…');
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => {
      if (c.latitude < 6 || c.latitude > 38 || c.longitude < 67 || c.longitude > 98)
        return toast('Choose a starting point in India.');
      setPlace(id, ['Current location', '', c.latitude, c.longitude]);
      toast('Starting location set');
    },
    () => toast('Location unavailable. Enter a starting point.'),
    { timeout: 12000 },
  );
}
const memo = new Map();
let queue = Promise.resolve(),
  lastRequest = 0;
function getJSON(url, headers = {}) {
  if (memo.has(url)) return Promise.resolve(memo.get(url));
  const req = queue.then(async () => {
    if (memo.has(url)) return memo.get(url);
    await new Promise((r) => setTimeout(r, Math.max(0, lastRequest + 1150 - Date.now())));
    lastRequest = Date.now();
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(19000) });
    if (!response.ok) throw Error('Service unavailable');
    const data = await response.json();
    memo.set(url, data);
    if (memo.size > 32) memo.delete(memo.keys().next().value);
    return data;
  });
  queue = req.catch(() => {});
  return req;
}
function error(msg) {
  $('error').textContent = msg;
  $('error').hidden = !msg;
}
async function searchIndia(id, q) {
  hideOptions(id);
  error('Looking up this place…');
  try {
    const locations = await getJSON(
      'https://nominatim.openstreetmap.org/search?countrycodes=in&format=jsonv2&limit=5&accept-language=en&q=' +
        encodeURIComponent(q),
    );
    if ($(id).value.trim() !== q) {
      error('');
      return;
    }
    if (!locations.length) throw Error();
    const results = locations.map((p) => [
      p.name || p.display_name.split(',')[0],
      p.display_name.split(', ').slice(1, -1).join(', '),
      +p.lat,
      +p.lon,
    ]);
    error('');
    $(id).focus();
    showOptions(id, results);
  } catch {
    error('Could not find that place. Choose an Indian city or enter latitude, longitude.');
  }
}
async function road(points, mode) {
  const req = {
    locations: points.map(([lat, lon]) => ({ lat, lon })),
    costing: mode === 'car' ? 'auto' : 'motor_scooter',
    directions_type: 'none',
    units: 'kilometers',
  };
  try {
    const { trip } = await getJSON(
      'https://valhalla1.openstreetmap.de/route?json=' + encodeURIComponent(JSON.stringify(req)),
      { 'X-Client-Id': 'chargepath-india-trip-planner' },
    );
    if (!trip?.legs?.length || trip.legs.length !== points.length - 1) throw Error();
    return {
      points: trip.legs.flatMap((l) => Planner.decode(l.shape)),
      km: trip.summary.length,
      seconds: trip.summary.time,
      legs: trip.legs.map((l) => l.summary.length),
    };
  } catch {
    if (mode === 'car') {
      try {
        const url =
          'https://routing.openstreetmap.de/routed-car/route/v1/driving/' +
          points.map(([lat, lon]) => lon + ',' + lat).join(';') +
          '?geometries=geojson&overview=full&steps=false';
        const data = await getJSON(url);
        const r = data.routes[0];
        return {
          points: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          km: r.distance / 1000,
          seconds: r.duration,
          legs: r.legs.map((l) => l.distance / 1000),
        };
      } catch {}
    }
    throw Error(
      'No ' +
        (mode === 'car' ? 'driving' : 'scooter') +
        ' route returned. Check your connection or try closer places.',
    );
  }
}

const map = L.map('map', {
  zoomControl: false,
  zoomSnap: 0.1,
  zoomDelta: 1,
  minZoom: 4,
  maxZoom: 18,
  preferCanvas: true,
  scrollWheelZoom: true,
  attributionControl: false,
}).setView([18.78, 73.35], 9);
L.control.attribution({ prefix: false }).addTo(map);
const base = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://ev.reclaim.city" target="_blank" rel="noopener">EV Charge India</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Fix map</a>',
  maxZoom: 18,
});
let loaded = 0,
  failed = 0;
base.on('loading', () => {
  loaded = failed = 0;
});
base.on('tileload', () => loaded++);
base.on('tileerror', () => failed++);
base.on('load', () => {
  $('notice').hidden = !!loaded || !failed;
  $('notice').textContent = 'Street map unavailable. Route and station positions are still shown.';
});
base.addTo(map);
const lines = L.layerGroup().addTo(map),
  pins = L.layerGroup().addTo(map),
  ends = L.layerGroup().addTo(map);
let activeId = null,
  popup = null;
const ll = (s) => [s.lat, s.lng];
function marker(layer, point, size, html, title, z = 0, onClick) {
  const obj = L.marker(point, {
    icon: L.divIcon({
      className: 'customPin',
      html,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    }),
    title,
    alt: title,
    zIndexOffset: z,
    keyboard: !!onClick,
    interactive: !!onClick,
    riseOnHover: !!onClick,
  });
  if (onClick) obj.on('click', onClick);
  obj.addTo(layer);
  if (onClick) obj.getElement().setAttribute('aria-label', title);
  return obj;
}
function drawLine(route) {
  lines.clearLayers();
  for (const [color, weight, opacity] of [
    ['#1d33a7', 11, 0.14],
    ['white', 9, 0.98],
    ['#394cd4', 6.5, 1],
    ['#5067ff', 4.2, 1],
  ]) {
    L.polyline(route.points, { color, weight, opacity, interactive: false, smoothFactor: 0.45 }).addTo(lines);
  }
}
function drawRoute() {
  activeId = null;
  map.closePopup();
  drawLine(current.route);
  ends.clearLayers();
  const { from, to, route } = current;
  [from, to].forEach((p, i) => {
    const text = p[0] === 'Current location' ? 'You' : p[0];
    const below = i ? to[2] <= from[2] : to[2] > from[2];
    marker(
      ends,
      route.points.at(i ? -1 : 0),
      24,
      '<div class="edge ' +
        (i ? 'end' : '') +
        '"></div><span class="edgeLabel ' +
        (below ? 'bottom' : '') +
        '">' +
        esc(text) +
        '</span>',
      text,
      1200,
    );
  });
  fitRoute();
}
function fitRoute() {
  if (!current || !$('map').clientWidth) return;
  map.closePopup();
  map.invalidateSize(false);
  const small = mobile.matches,
    compact = small && tab === 'edit';
  const x = small ? 50 : Math.min(118, Math.round(map.getSize().x * 0.13));
  const top = compact ? 122 : small ? 138 : Math.min(175, Math.max(126, map.getSize().y * 0.21));
  const bottom = compact ? 79 : small ? 120 : Math.min(146, Math.max(94, map.getSize().y * 0.16));
  map.fitBounds(L.latLngBounds(current.route.points), {
    paddingTopLeft: [x, top],
    paddingBottomRight: [x + (compact ? 0 : small ? 10 : 22), bottom],
    animate: false,
    maxZoom: 15,
  });
  paintStations();
}
function paintStations() {
  if (!current || !$('map').clientWidth) return;
  pins.clearLayers();
  const { visible, stops, route } = current;
  const p = (xy) => map.latLngToContainerPoint(xy);
  const bounds = map.getBounds().pad(0.1),
    zoom = map.getZoom(),
    size = map.getSize();
  const reporting = visible.filter(
    (s) => availability.catalog.has(s.id) && !stops.some((stop) => stop.id === s.id),
  );
  const important = new Set([...stops, ...reporting].map((s) => s.id));
  for (const s of reporting) {
    const pos = ll(s),
      reading = statusOf(s);
    const side = p(pos).x < size.x - 120 ? 'right' : 'left';
    marker(
      pins,
      pos,
      31,
      '<div class="marker reporting ' +
        reading.type +
        '">' +
        icon('signal') +
        '</div><div class="pinStatus ' +
        side +
        '">' +
        statusMarker([s]) +
        '</div>',
      s.name + ' · ' + reading.label,
      1500,
      () => openStation(s),
    );
  }
  const groups = [];
  const edges = [p(route.points[0]), p(route.points.at(-1))];
  const call = stops.length === 1 && !reporting.length && !popup && size.y > 400 && size.x > 610;
  for (const s of visible) {
    if (important.has(s.id) || !bounds.contains(ll(s))) continue;
    const point = p(ll(s));
    let group = groups.find((g) => g.point.distanceTo(point) < (mobile.matches ? 38 : 43));
    if (!group) {
      group = { point, items: [] };
      groups.push(group);
    }
    group.items.push(s);
  }
  const marked = [...stops, ...reporting].filter((s) => bounds.contains(ll(s))).map((s) => p(ll(s)));
  for (const g of groups) {
    const target = g.items[0],
      count = g.items.length;
    const nearEdge = edges.find((e) => e.distanceTo(g.point) < 35);
    const nearPick = marked.find((e) => e.distanceTo(g.point) < 39);
    let pos = g.point.clone();
    if (nearEdge || nearPick) {
      const anchor = nearPick || nearEdge;
      const sign = anchor.x > size.x * 0.5 ? -1 : 1;
      pos = L.point(anchor.x + sign * 13, anchor.y + (anchor.y > size.y * 0.5 ? -42 : 42));
      if (nearPick || groups.some((other) => other !== g && other.point.distanceTo(pos) < 30)) {
        const free = (
          nearPick
            ? [
                [0, 45],
                [-44, 12],
                [44, 12],
                [-40, 39],
                [40, 39],
                [0, -45],
              ]
            : [
                [-46, 0],
                [46, 0],
                [-47, -29],
                [47, -29],
                [-50, 33],
                [50, 33],
                [0, 42],
                [0, -42],
              ]
        )
          .map(([dx, dy]) => L.point(anchor.x + dx, anchor.y + dy))
          .find(
            (q) =>
              q.x > 18 &&
              q.x < size.x - 18 &&
              q.y > 70 &&
              q.y < size.y - 28 &&
              !groups.some((other) => other !== g && other.point.distanceTo(q) < 37) &&
              !edges.some(
                (e) => e.distanceTo(q) < 33 || (Math.abs(e.x - q.x) < 46 && Math.abs(e.y - q.y) < 65),
              ),
          );
        if (free) pos = free;
      }
      L.polyline([ll(target), map.containerPointToLatLng(pos)], {
        weight: 1.5,
        color: '#288460',
        dashArray: '3 3',
        interactive: false,
      }).addTo(pins);
    }
    const clustered = count > 1;
    const html =
      '<div class="marker ' +
      (clustered ? 'cluster' : '') +
      (g.items.some((s) => s.id === activeId) ? ' focus' : '') +
      '">' +
      (clustered ? count : icon('bolt')) +
      '</div>' +
      statusMarker(g.items);
    marker(
      pins,
      map.containerPointToLatLng(pos),
      clustered ? 35 : 31,
      html,
      clustered ? count + ' stations' : target.name,
      0,
      () => {
        if (!clustered) return openStation(target);
        const groupBounds = L.latLngBounds(g.items.map(ll));
        if (
          zoom >= 17 ||
          map.getBoundsZoom(groupBounds) <= zoom + 0.25 ||
          groupBounds.getNorthEast().equals(groupBounds.getSouthWest())
        ) {
          dialog(count + ' stations here', g.items.map(card).join(''));
          wireCards($('dialogBody'));
        } else map.fitBounds(groupBounds, { padding: [55, 90], maxZoom: 18 });
      },
    );
  }
  for (const s of stops) {
    let bubble = '';
    const point = p(ll(s));
    if (call && point.y > 193 && point.x > 82 && point.x < size.x - 230) {
      bubble =
        '<div class="callout"><span>' +
        esc(short(s)) +
        '</span><small>' +
        (Planner.kw(s, current.used) ? Planner.kw(s, current.used) + ' kW' : esc(formatPlug(current.used))) +
        ' · ' +
        niceKm(s.at) +
        ' into trip</small></div>';
    }
    marker(
      pins,
      ll(s),
      39,
      '<div class="marker pick">' + icon('star') + '</div>' + bubble + statusMarker([s]),
      'Suggested stop ' + s.number + ' · ' + s.name,
      1000,
      () => openStation(s),
    );
  }
}
map.on('moveend', paintStations);
map.on('popupclose', () => {
  activeId = null;
  popup = null;
  paintStations();
  document.querySelectorAll('.chosen').forEach((el) => el.classList.remove('chosen'));
});
$('fit').onclick = fitRoute;
$('plus').onclick = () => map.zoomIn();
$('minus').onclick = () => map.zoomOut();
function showTab(name, fit = true) {
  tab = name;
  document.body.dataset.tab = tab;
  for (const el of ['edit', 'map', 'list']) $(el + 'Tab').classList.toggle('selected', el === tab);
  if (mobile.matches) document.querySelector('main').scrollTop = 0;
  if (!$('map').clientWidth) return;
  map.invalidateSize(false);
  if (fit) fitRoute();
}
for (const el of ['edit', 'map', 'list']) $(el + 'Tab').onclick = () => showTab(el);
$('home').onclick = () => {
  showTab('edit');
  document.querySelector('aside').scrollTop = 0;
};
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!popup && !['INPUT', 'SELECT'].includes(document.activeElement?.tagName)) fitRoute();
  }, 170);
});
function tags(s, all = false) {
  const specific = current.plug === 'All' ? null : current.plug;
  const plugs = Planner.plugs(s);
  const power = Planner.kw(s, specific || 'All');
  const connector = all
    ? s.plug
        .replaceAll('@', ' · ')
        .replace(/kWx(\d+)/g, ' kW × $1')
        .replaceAll('; ', ' / ') || plugs.join(', ')
    : specific
      ? formatPlug(specific)
      : plugs.map(formatPlug).slice(0, 3).join(' · ');
  return (
    '<div class="tags">' +
    (power && !all ? '<span>' + icon('bolt') + power + ' kW</span>' : '') +
    '<span>' +
    icon('plug') +
    esc(connector || 'Plug unlisted') +
    '</span>' +
    (s.price ? '<span>' + esc(s.price) + '</span>' : '') +
    '</div>'
  );
}
function openStation(s) {
  if ($('dialog').open) closeDialog();
  if (mobile.matches && tab !== 'map') showTab('map', false);
  map.closePopup();
  activeId = s.id;
  const suggested = current.stops.find((x) => x.id === s.id);
  const badge = suggested
    ? '<span class="recommend">' + icon('star') + 'Suggested stop ' + suggested.number + '</span>'
    : '';
  const phone =
    s.phone && /^\+?[\d \-()]{8,20}$/.test(s.phone)
      ? ' · <a href="tel:' + s.phone.replace(/[^\d+]/g, '') + '">Call</a>'
      : '';
  const content =
    badge +
    '<strong>' +
    esc(s.name) +
    '</strong><p>' +
    esc(s.operator || 'Charging station') +
    phone +
    '</p>' +
    tags(s, true) +
    '<p>' +
    esc(s.area) +
    '</p><b>' +
    niceKm(s.at) +
    ' into trip</b> · ' +
    niceKm(s.off) +
    ' off route' +
    (s.access ? '<div class="warning">' + esc(s.access) + '</div>' : '') +
    statusDetail(s) +
    '<a class="button primary" href="' +
    mapsURL(s, current.mode) +
    '"' +
    external +
    '>' +
    icon('map') +
    'Directions in Google Maps</a>';
  const pos = ll(s);
  const center = map.latLngToContainerPoint(pos);
  if (!map.getBounds().contains(pos) || center.y < 125 || center.x < 80 || center.x > map.getSize().x - 80)
    map.setView(pos, map.getZoom(), { animate: false });
  popup = L.popup({
    maxWidth: 305,
    offset: [0, -15],
    autoPanPaddingTopLeft: [12, mobile.matches ? 78 : 112],
    autoPanPaddingBottomRight: [12, 50],
    className: 'stationPopup',
  });
  const body = document.createElement('div');
  body.innerHTML = content;
  body.addEventListener(
    'toggle',
    () => {
      if (popup?.getContent() === body) popup.update();
    },
    true,
  );
  popup.setLatLng(pos).setContent(body).openOn(map);
  paintStations();
  document.querySelectorAll('[data-station="' + s.id + '"]').forEach((el) => el.classList.add('chosen'));
}
function card(s) {
  const stop = current.stops.find((x) => x.id === s.id);
  return (
    '<button type="button" class="station ' +
    (stop ? 'suggested' : '') +
    '" data-station="' +
    s.id +
    '"><div class="row">' +
    (stop
      ? '<span class="recommend">' +
        icon('star') +
        'Suggested stop' +
        (current.stops.length > 1 ? ' ' + stop.number : '') +
        '</span>'
      : '<span class="muted">' + niceKm(s.off) + ' off route</span>') +
    '<span class="muted">' +
    niceKm(s.at) +
    ' into trip</span></div><div class="line"><span class="pedestal">' +
    icon('charger') +
    '</span><div><strong>' +
    esc(s.name) +
    '</strong><small>' +
    esc(s.operator || s.area.split(',')[0] || 'Charging station') +
    (s.access ? ' · ' + esc(s.access) : '') +
    '</small></div></div>' +
    tags(s) +
    liveTag(s, true) +
    '</button>'
  );
}
function wireCards(el) {
  el.querySelectorAll('[data-station]').forEach(
    (node) => (node.onclick = () => openStation(current.visible.find((s) => s.id === +node.dataset.station))),
  );
}
function render(statusOnly = false) {
  const c = current,
    n = c.stops.length;
  $('loading').hidden = true;
  $('summary').innerHTML =
    '<div class="stat">' +
    icon('route') +
    '<div><small>Distance</small><b>' +
    niceKm(c.route.km) +
    '</b></div></div><div class="stat">' +
    icon('clock') +
    '<div><small>' +
    (c.mode === 'car' ? 'Drive time' : 'Ride time') +
    '</small><b>' +
    time(c.route.seconds) +
    '</b></div></div><button title="Review charging plan" class="stat action ' +
    (c.gap ? 'warn' : '') +
    '" id="review">' +
    icon('bolt') +
    '<div><small>Charge stops</small><b>' +
    (c.gap ? 'Range gap' : n + ' stop' + (n === 1 ? '' : 's')) +
    '</b></div></button>';
  $('review').onclick = review;
  $('count').textContent = c.visible.length.toLocaleString('en-IN');
  $('liveButton').querySelector('b').textContent = c.visible.filter((s) => statusOf(s).time).length || '';
  $('filtersText').textContent =
    (c.freeOnly ? 'Free now · ' : '') +
    formatPlug(c.plug) +
    ' · Within ' +
    c.radius +
    ' km of route' +
    (c.minKW ? ' · ' + c.minKW + '+ kW' : '');
  let head = '';
  if (c.gap)
    head = '<div class="warning">' + gapText(c) + ' <button onclick="review()">Review gap</button></div>';
  if (!c.visible.length && c.freeOnly)
    head +=
      '<p class="listInfo">No matching plugs are confirmed free. Other stations may have no live data. <button class="textButton" id="resetLiveFilter">Show all statuses</button></p>';
  else if (!c.visible.length)
    head += '<p class="listInfo">No matching stations here. Try a wider search or another connector.</p>';
  else if (!n && !c.gap)
    head +=
      '<p class="listInfo">No stop needed at this range. Estimated arrival charge is ' +
      Math.floor(c.arrival) +
      '%.</p>';
  if (c.plug === 'All')
    head += '<p class="listInfo">Showing all plugs. Stop estimates use ' + formatPlug(c.used) + ' only.</p>';
  const list = $('list'),
    stopIds = new Set(c.stops.map((s) => s.id));
  const others = c.visible.filter((s) => !stopIds.has(s.id));
  const ordered = [
    ...c.stops,
    ...others.filter((s) => availability.catalog.has(s.id)),
    ...others.filter((s) => !availability.catalog.has(s.id)),
  ];
  list.innerHTML = head;
  list.scrollTop = 0;
  if ($('resetLiveFilter'))
    $('resetLiveFilter').onclick = () => {
      if (criteria.mode === current.mode) criteria.freeOnly = false;
      const route = c.baseRoute || c.route,
        near = c.baseNear || c.near;
      current = {
        ...config(c),
        freeOnly: false,
        route,
        near,
        ...selection(route, near, { ...c, freeOnly: false }),
      };
      render();
    };
  let offset = 0;
  function more() {
    $('more')?.remove();
    list.insertAdjacentHTML(
      'beforeend',
      ordered
        .slice(offset, offset + 35)
        .map(card)
        .join(''),
    );
    offset += 35;
    if (offset < ordered.length) {
      list.insertAdjacentHTML(
        'beforeend',
        '<button class="textButton" id="more">Show more stations (' +
          (ordered.length - offset) +
          ')</button>',
      );
      $('more').onclick = more;
    }
    wireCards(list);
  }
  more();
  list.insertAdjacentHTML(
    'beforeend',
    '<p class="listInfo">Only timestamped operator reports show current status. Check access and plug compatibility before travel.</p>',
  );
  updateSave();
  if (statusOnly) paintStations();
  else drawRoute();
}
function gapText(c) {
  if (c.gap.road)
    return (
      'A road leg of ' +
      niceKm(c.gap.next - c.gap.from) +
      ' would drop below the 15% reserve. Adjust the plan before travel.'
    );
  return c.battery <= Planner.reserve
    ? 'Starting charge is at or below the 15% reserve. Charge before departure.'
    : 'No matching stop within range after ' +
        niceKm(c.gap.from) +
        '. The next stop or destination needs about ' +
        niceKm(c.gap.next - c.gap.from) +
        ' of range.';
}

function setMode(next, values = defaults(next)) {
  mode = next;
  for (const m of ['car', 'scooter']) $(m).setAttribute('aria-pressed', m === next);
  $('range').value = values.range;
  $('battery').value = values.battery;
  criteria = { ...values };
}
const config = (c) => ({
  mode: c.mode,
  range: c.range,
  battery: c.battery,
  plug: c.plug,
  radius: c.radius,
  minKW: c.minKW,
  freeOnly: !!c.freeOnly,
  from: c.from,
  to: c.to,
});
const keyOf = (c) => JSON.stringify(config(c));
function saved() {
  try {
    return JSON.parse(localStorage.getItem('cp.trips.v1') || '[]').filter(
      (s) => validInput(s.from) && validInput(s.to),
    );
  } catch {
    return [];
  }
}
function updateSave() {
  const on = saved().some((c) => keyOf(c) === keyOf(current));
  $('save').classList.toggle('on', on);
  $('save').title = on ? 'View saved trips' : 'Save trip';
  $('save').setAttribute('aria-label', $('save').title);
  $('save').innerHTML = icon(on ? 'check' : 'bookmark') + '<span>' + (on ? 'Saved' : 'Save trip') + '</span>';
}
function persist(items) {
  try {
    localStorage.setItem('cp.trips.v1', JSON.stringify(items));
    updateSave();
    return true;
  } catch {
    toast('This browser has blocked storage.');
    return false;
  }
}
$('save').onclick = () => {
  if (!current) return;
  if ($('save').classList.contains('on')) return openSaved();
  if (persist([config(current), ...saved()])) toast('Trip saved on this device');
};
function openSaved() {
  const all = saved();
  dialog(
    'Saved trips',
    all.length
      ? '<p>Saved in this browser. Open a trip to recalculate its stops.</p>' +
          all
            .map(
              (s, i) =>
                '<div class="row"><button data-open="' +
                i +
                '" class="entry"><strong>' +
                esc(s.from[0]) +
                ' to ' +
                esc(s.to[0]) +
                '</strong><small>' +
                modeName(s.mode) +
                ' · ' +
                s.range +
                ' km · ' +
                s.battery +
                '% · ' +
                esc(formatPlug(s.plug)) +
                '</small></button><button class="iconButton" aria-label="Remove saved trip" data-remove="' +
                i +
                '">' +
                icon('trash') +
                '</button></div>',
            )
            .join('')
      : '<p>Save a route on the map to find it here. Your saved trips stay in this browser.</p>',
  );
  document.querySelectorAll('[data-open]').forEach(
    (el) =>
      (el.onclick = () => {
        closeDialog();
        loadConfig(all[el.dataset.open]);
        plan();
      }),
  );
  document.querySelectorAll('[data-remove]').forEach(
    (el) =>
      (el.onclick = () => {
        const before = all.slice();
        all.splice(+el.dataset.remove, 1);
        if (persist(all)) {
          openSaved();
          $('dialogBody').insertAdjacentHTML(
            'beforeend',
            '<button class="textButton" id="undo">Undo removal</button>',
          );
          $('undo').onclick = () => {
            persist(before);
            openSaved();
          };
        }
      }),
  );
}
$('saved').onclick = openSaved;
function loadConfig(c) {
  setMode(c.mode, c);
  setPlace('from', c.from);
  setPlace('to', c.to);
}
function filters() {
  const c = current;
  const select = (id, title, items, value) =>
    '<label>' +
    title +
    '<select id="' +
    id +
    '">' +
    items
      .map(
        ([v, t]) =>
          '<option value="' + esc(v) + '" ' + (value === v ? 'selected' : '') + '>' + esc(t) + '</option>',
      )
      .join('') +
    '</select></label>';
  dialog(
    'Station filters',
    '<form id="filterForm">' +
      select(
        'connector',
        'Connector or network',
        [...Planner.connectors[c.mode], 'All'].map((x) => [x, formatPlug(x)]),
        c.plug,
      ) +
      select(
        'radius',
        'Distance from route',
        [0.5, 1, 2, 5, 10].map((k) => [k, 'Within ' + niceKm(k)]),
        c.radius,
      ) +
      select(
        'minKW',
        'Charging power',
        [0, 3, 7, 15, 25, 30, 50, 60, 100, 150].map((k) => [k, k ? k + ' kW and above' : 'Any power']),
        c.minKW,
      ) +
      '<label class="liveFilter"><input type="checkbox" id="freeOnly" ' +
      (c.freeOnly ? 'checked' : '') +
      '>Free now · live reports only</label><p><small>This hides all unconfirmed stations. Live reporting is limited to VDYUT CCS2 chargers.</small></p><p><small>Distance is measured in a straight line from the road. Driving to the station can take longer. All stations includes unlisted connectors.</small></p><button class="primary">Apply filters</button></form>',
  );
  $('filterForm').onsubmit = (e) => {
    e.preventDefault();
    const patch = {
      freeOnly: $('freeOnly').checked,
      plug: $('connector').value,
      radius: +$('radius').value,
      minKW: +$('minKW').value,
    };
    if (mode === c.mode) Object.assign(criteria, patch);
    const route = c.baseRoute || c.route,
      near = c.baseNear || c.near;
    current = { ...config(c), ...patch, route, near, ...selection(route, near, { ...c, ...patch }) };
    closeDialog();
    render();
    if (mobile.matches) showTab('list');
  };
}
$('filters').onclick = filters;
$('filtersText').onclick = filters;
function review() {
  const c = current,
    checked = c.checked;
  const tripLink =
    'https://www.google.com/maps/dir/?api=1&origin=' +
    coords(c.from).join(',') +
    '&destination=' +
    coords(c.to).join(',') +
    '&travelmode=' +
    (c.mode === 'car' ? 'driving' : 'two-wheeler') +
    (c.stops.length ? '&waypoints=' + c.stops.map((s) => ll(s).join(',')).join('%7C') : '');
  const leg = (i, estimate) => (checked ? checked.legs[i] : estimate);
  const rows = c.stops
    .map((s, i) => {
      const prev = c.stops[i - 1],
        km = leg(i, s.at - (prev?.at || 0) + s.off + (prev?.off || 0));
      const arrival = (i ? 100 : c.battery) - (km / c.range) * 100;
      return (
        '<div class="tripline"><div class="entry"><strong>' +
        s.number +
        '. ' +
        esc(s.name) +
        '</strong><small>' +
        niceKm(km) +
        ' leg · ' +
        (arrival < 0 ? 'Out of range' : Math.floor(arrival) + '% on arrival') +
        '</small>' +
        liveTag(s, true) +
        '</div><button class="textButton" data-station="' +
        s.id +
        '">View station</button></div>'
      );
    })
    .join('');
  const last = c.stops.at(-1);
  const finalKm = leg(c.stops.length, c.route.km - (last?.at || 0) + (last?.off || 0));
  const arrive = (last ? 100 : c.battery) - (finalKm / c.range) * 100;
  const problem = checked?.legs.some(
    (km, i) => km > (((i ? 100 : c.battery) - Planner.reserve) * c.range) / 100,
  );
  const notice = c.gap
    ? gapText(c)
    : problem
      ? 'Road access puts a leg below the 15% reserve. Change the filters or starting charge before travel.'
      : '';
  const summary = checked
    ? niceKm(checked.km) + ' by road via stops · ' + time(checked.seconds) + ' excluding charging.'
    : niceKm(c.route.km) +
      ' on the main route · ' +
      time(c.route.seconds) +
      ' excluding detours and charging.';
  const action =
    c.stops.length && !c.gap && !checked
      ? '<button id="verify" class="primary">' + icon('route') + 'Check road distances via stops</button>'
      : !notice && c.stops.length <= 3
        ? '<a class="button primary" href="' +
          tripLink +
          '"' +
          external +
          '>' +
          icon('map') +
          'Open trip in Google Maps</a><p><small>Make sure all stops appear in Maps. Its directions may differ.</small></p>'
        : '';
  const end =
    '<div class="tripline last"><div class="entry"><strong>' +
    esc(c.to[0]) +
    '</strong><small>' +
    (c.gap
      ? 'Route has a range gap'
      : niceKm(finalKm) + ' leg · ' + (arrive < 0 ? 'Out of range' : Math.floor(arrive) + '% on arrival')) +
    '</small></div></div>';
  dialog(
    'Charging plan',
    '<p>' +
      summary +
      '</p>' +
      (notice ? '<div class="warning">' + esc(notice) + '</div>' : '') +
      '<div class="tripline"><div class="entry"><strong>' +
      esc(c.from[0]) +
      '</strong><small>' +
      modeName(c.mode) +
      ' · ' +
      c.battery +
      '% charge · ' +
      esc(formatPlug(c.used)) +
      '</small></div></div>' +
      rows +
      end +
      '<p><small>Assumes a full recharge at every stop and a 15% reserve. ' +
      (checked
        ? 'Uses road distances through the station coordinates.'
        : 'Off-route distances are straight-line estimates.') +
      ' Check access, connector and availability with each operator.</small></p>' +
      action +
      '<div id="verifyNote"></div>',
  );
  wireCards($('dialogBody'));
  if ($('verify'))
    $('verify').onclick = async (e) => {
      const btn = e.currentTarget;
      if (c.stops.length > 18) {
        $('verifyNote').textContent = 'Split this trip into shorter sections to check road distance.';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Checking road distances…';
      try {
        const stopIds = c.stops.map((s) => s.id).join(',');
        const checked = await road([coords(c.from), ...c.stops.map(ll), coords(c.to)], c.mode);
        if (current !== c) return;
        if (stopIds !== c.stops.map((s) => s.id).join(',')) {
          if (btn.isConnected && $('dialog').open) review();
          return;
        }
        const near = Planner.matchStations(checked, STATIONS);
        const { visible } = selection(checked, near, c);
        let progress = 0;
        const stops = c.stops.map((s, i) => {
          progress += checked.legs[i];
          const hit = near.find((x) => x.id === s.id);
          return {
            ...s,
            at: progress,
            off: hit?.off ?? s.off,
            arrival: (i ? 100 : c.battery) - (100 * checked.legs[i]) / c.range,
          };
        });
        const gapAt = checked.legs.findIndex(
          (km, i) => km > (((i ? 100 : c.battery) - Planner.reserve) * c.range) / 100,
        );
        const gap =
          gapAt < 0
            ? null
            : {
                road: true,
                from: stops[gapAt - 1]?.at || 0,
                next: checked.legs.slice(0, gapAt + 1).reduce((a, b) => a + b, 0),
              };
        for (const s of stops) if (!visible.some((v) => v.id === s.id)) visible.push(s);
        current = {
          ...c,
          baseRoute: c.route,
          baseNear: c.near,
          near,
          route: checked,
          stops,
          checked,
          visible,
          gap,
        };
        render();
        if (btn.isConnected && $('dialog').open) review();
      } catch {
        if (!btn.isConnected) return;
        btn.disabled = false;
        btn.textContent = 'Retry road check';
        $('verifyNote').innerHTML =
          '<p class="warning">The routing service could not check these stops. The distances are still estimates.</p>';
      }
    };
}
$('help').onclick = () =>
  dialog(
    'How it works',
    '<h3>1. Set your trip</h3><p>Pick an EV car or scooter and two places in India. Enter your real-world range on a full charge and the percentage you have now. Choose a suggestion or use latitude, longitude.</p>' +
      '<h3>2. Match your charger</h3><p>Open Filters to change the connector, search width and power. Cars start with CCS2 and scooters with a 15A socket. Choose All stations to see other plugs and unconfirmed sites.</p>' +
      '<h3>3. Check the stops</h3><p>Tap a numbered group to zoom in. Stars mark suggested stops. Select Charge stops to review the legs and check road distances. Each full recharge assumes a 15% reserve on arrival. Real range varies with speed, load, traffic, weather and terrain.</p>' +
      '<h3>Before you set out</h3><p>Confirm the connector, access direction, price, hours and working status in the operator’s app. For scooters, verify road restrictions and whether you need your own portable charger.</p>' +
      '<h3>Data and privacy</h3><p><small>Station snapshot from 1 December 2026, with ' +
      availability.directorySize.toLocaleString('en-IN') +
      ' listings. Live CCS2 status comes from <a href="https://vdyut.in/map-feed"' +
      external +
      '>VDYUT</a> and expires after two minutes. Directory records have no live status. The Free now filter hides these records. <a href="https://github.com/reclaimchennai/india-ev-charging-dataset"' +
      external +
      '>EV Charge India</a> by Reclaim Chennai, <a href="data/stations-LICENSE.txt"' +
      external +
      '>ODbL 1.0</a>. <a href="data/SOURCES.md"' +
      external +
      '>Sources and credits</a> · <a href="data/stations.js" download>Adapted directory</a>.</small></p>' +
      '<p><small>Places adapted from <a href="https://www.geonames.org/"' +
      external +
      '>GeoNames</a> (CC BY 4.0). Maps and routes © <a href="https://www.openstreetmap.org/copyright"' +
      external +
      '>OpenStreetMap contributors</a>. Online searches use Nominatim. Route coordinates go to Valhalla or OSRM, hosted by FOSSGIS. Saved trips stay on this device. Opening directions sends the selected station or trip coordinates to Google Maps.</small></p>',
  );
function getPlace(id) {
  if (fields[id]) return fields[id];
  const q = $(id).value.trim(),
    first = matched(q)[0];
  if (
    q &&
    first &&
    (norm(first[0]) === norm(q) ||
      norm(label(first)) === norm(q) ||
      aliases[norm(first[0])]?.split(' ').includes(norm(q)) ||
      (q.includes(',') && first[0] === norm(q)))
  ) {
    setPlace(id, first);
    return first;
  }
  return null;
}
async function plan(auto = false) {
  if (!$('trip').reportValidity()) {
    if (mobile.matches) showTab('edit');
    return;
  }
  const request = ++version;
  $('plan').disabled = false;
  $('plan').querySelector('span').textContent = 'Find charging stations';
  error('');
  for (const id of ['from', 'to']) {
    hideOptions(id);
    if (!getPlace(id)) {
      if (mobile.matches) showTab('edit');
      $(id).focus();
      showOptions(id);
      error('Choose a place from the list or select Search India.');
      return;
    }
  }
  const input = {
    ...criteria,
    from: fields.from,
    to: fields.to,
    mode,
    range: +$('range').value,
    battery: +$('battery').value,
  };
  const points = [coords(input.from), coords(input.to)];
  if (Planner.distance(...points) < 0.15) {
    error('Choose two different places.');
    return;
  }
  const btn = $('plan');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'Finding your route…';
  try {
    let route;
    const same =
      current &&
      mode === current.mode &&
      points.every((p, i) => Planner.distance(p, coords(i ? current.to : current.from)) < 0.001);
    if (same) route = current.baseRoute || current.route;
    else if (points.every((p, i) => Planner.distance(p, coords(PLACES[i])) < 0.001)) {
      const ex = SAMPLES[mode];
      route = { points: Planner.decode(ex.encoded), km: ex.km, seconds: ex.seconds };
    } else route = await road(points, mode);
    if (request !== version) return;
    const near = same ? current.baseNear || current.near : Planner.matchStations(route, STATIONS);
    current = { ...config(input), route, near, ...selection(route, near, input) };
    render();
    if (mobile.matches && !auto) showTab('map');
  } catch (e) {
    if (request !== version) return;
    if (mobile.matches) showTab('edit');
    error(e.message + (current ? ' The previous route is still shown.' : ''));
  } finally {
    if (request === version) {
      btn.disabled = false;
      btn.querySelector('span').textContent = 'Find charging stations';
    }
  }
}
$('trip').oninput = () => {
  if ($('plan').disabled) {
    ++version;
    $('plan').disabled = false;
    $('plan').querySelector('span').textContent = 'Find charging stations';
  }
};
$('trip').onsubmit = (e) => {
  e.preventDefault();
  plan();
};
$('swap').onclick = () => {
  $('trip').oninput();
  const a = $('from').value;
  $('from').value = $('to').value;
  $('to').value = a;
  [fields.from, fields.to] = [fields.to, fields.from];
  hideOptions('from');
  hideOptions('to');
  error('');
};
for (const m of ['car', 'scooter'])
  $(m).onclick = () => {
    if (m === mode) return;
    setMode(m);
    error('');
    if (fields.from && fields.to) plan(true);
    if (mobile.matches) showTab('edit');
  };
$('reset').onclick = () => {
  loadConfig({ ...defaults('car'), from: PLACES[0], to: PLACES[1] });
  plan();
  showTab('edit');
};
showTab('edit');
plan();
if (mobile.matches) showTab('edit');
startStatus();
