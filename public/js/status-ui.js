'use strict';
const availability = LiveFeed.create(STATIONS);
const operatorSites = {
  ChargeZone: 'https://www.chargezone.co.in/charge-locator-copy',
  Statiq: 'https://www.statiq.in/ev-charging-station',
  'Tata Power': 'https://www.tatapower.com/ezcharge',
  Ather: 'https://www.atherenergy.com/blog/how-to-find-public-electric-scooter-charging-stations',
  'Bolt.Earth': 'https://bolt.earth/charging-app',
  VDYUT: 'https://charge.vdyut.in/',
};
const statusOf = (s) => availability.read(s.id, current?.minKW || 0);
const selection = (route, near, options) =>
  Planner.selection(route, near, { ...options, readStatus: availability.read });
const checkedTime = (at) =>
  new Date(at).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }) + ' IST';
function liveTag(s, full = false, reading = statusOf(s)) {
  return (
    '<span class="liveTag ' +
    reading.type +
    '">' +
    icon(reading.type === 'directory' ? 'help' : 'signal') +
    esc(reading.label) +
    (full && reading.time ? ' · ' + checkedTime(reading.time) : '') +
    '</span>'
  );
}
function gunList(reading) {
  return (reading.items || [])
    .map((gun, i) => {
      const label = LiveFeed.labels[gun.state] || 'Unknown';
      return (
        '<div class="gunRow">Plug ' +
        (i + 1) +
        ' · CCS2' +
        (gun.kw ? ' · ' + gun.kw + ' kW' : '') +
        '<span class="' +
        LiveFeed.summary([gun]).type +
        '">' +
        esc(label) +
        '</span></div>'
      );
    })
    .join('');
}
function statusDetail(s) {
  const reading = statusOf(s);
  const operator = operatorSites[s.operator];
  const online = reading.time;
  const more = online
    ? '<details><summary>Connector status</summary>' +
      gunList(reading) +
      '</details><small>Reported by VDYUT. Availability can change before arrival.</small>'
    : '<small>' +
      (reading.type === 'directory'
        ? 'This operator has no connected feed here.'
        : 'No recent confirmation from VDYUT.') +
      ' Check the operator’s app or call before leaving.</small>';
  return (
    '<div class="statusDetail" data-details="' +
    s.id +
    '">' +
    liveTag(s, true, reading) +
    more +
    ((!online || reading.type === 'unknown') && operator
      ? '<a href="' + operator + '"' + external + '>Check with ' + esc(s.operator) + '</a>'
      : '') +
    '</div>'
  );
}
function statusMarker(group) {
  const states = group.map(statusOf).filter((r) => r.type !== 'directory');
  if (!states.length) return '';
  const r = states.find((v) => v.type === 'free') || states[0];
  const title =
    states.length > 1
      ? 'Live status'
      : r.type === 'free'
        ? r.free + ' free'
        : r.type === 'busy'
          ? 'Busy'
          : r.type === 'down'
            ? 'Out of service'
            : 'Unknown';
  return '<span class="liveMarker ' + r.type + '">' + title + '</span>';
}
let lastAttempt = 0,
  inFlight = false,
  expiryTimer;
function openStatus() {
  dialog('Live charger status', '<div class="livePanel" id="livePanel"></div>');
  updatePanel();
}
function updatePanel() {
  const root = $('livePanel');
  if (!root || !$('dialog').open || !current) return;
  const covered = [...availability.catalog.values()];
  const count = current.visible.filter((s) => statusOf(s).time).length;
  const recent = availability.fresh();
  const heading = recent
    ? count
      ? count + ' of ' + current.visible.length + ' route stations reporting'
      : 'No live data for these route filters'
    : availability.health === 'loading'
      ? 'Checking the operator…'
      : 'Live feed unavailable';
  const note = recent
    ? 'VDYUT reports CCS2 connector status at ' +
      covered.filter((e) => e.guns.length).length +
      ' station' +
      (covered.filter((e) => e.guns.length).length === 1 ? '' : 's') +
      '. Other stations and scooter plugs are unconfirmed.'
    : 'There is no recent operator report. Check directly before travelling.';
  root.innerHTML =
    '<div class="row"><h3>' +
    heading +
    '</h3><button id="liveRefresh" ' +
    (inFlight ? 'disabled' : '') +
    '>' +
    icon('reset') +
    (inFlight ? 'Checking' : 'Refresh') +
    '</button></div><p>' +
    note +
    '</p>' +
    covered
      .map((entry) => {
        const match = current.visible.find((s) => s.id === entry.row);
        const reading = availability.read(entry.row);
        return (
          '<section class="panelCard"><h3>' +
          esc(entry.name) +
          '</h3><small>' +
          esc(entry.area) +
          ' · ' +
          (match ? niceKm(match.at) + ' into trip' : 'Outside route results') +
          '</small>' +
          liveTag(entry, true, reading) +
          gunList(reading) +
          '<div class="row">' +
          (match
            ? '<button class="textButton" data-station="' + entry.row + '">View on map</button>'
            : '<a href="' + mapsURL(entry, 'car') + '"' + external + '>Directions in Google Maps</a>') +
          '<a href="https://charge.vdyut.in/"' +
          external +
          '>VDYUT</a></div></section>'
        );
      })
      .join('') +
    (!current.visible.some((s) => availability.catalog.has(s.id))
      ? '<button id="showLiveRoute" class="primary">' + icon('route') + 'See Nashik to Pune by car</button>'
      : '') +
    '<small>Checks every minute while this page is visible. Free means unoccupied. Charging fees may apply. Status can change before arrival. <a href="https://vdyut.in/map-feed"' +
    external +
    '>Operator feed</a></small>';
  $('liveRefresh').onclick = () => refreshStatus(true);
  wireCards(root);
  if ($('showLiveRoute'))
    $('showLiveRoute').onclick = () => {
      closeDialog();
      loadConfig({
        ...defaults('car'),
        from: PLACES.find((p) => p[0] === 'Nashik' && p[1] === 'Maharashtra'),
        to: PLACES[1],
      });
      plan();
    };
}
function updateReadings(changedLocations = false) {
  if (!current) return;
  const count = [...availability.catalog.values()].filter((s) => availability.read(s.row).time).length;
  $('liveButton').title = count
    ? count + ' station' + (count === 1 ? '' : 's') + ' reporting across India'
    : 'Check live coverage';
  const was = current;
  const nearby = changedLocations ? Planner.matchStations(was.route, STATIONS) : was.near;
  const hasLive =
    nearby.some((s) => availability.catalog.has(s.id)) ||
    was.near.some((s) => availability.catalog.has(s.id));
  if (hasLive) {
    const oldStops = was.stops.map((s) => s.id).join(',');
    const active = activeId;
    const checkedUnsafe =
      was.checked && was.stops.some((s) => availability.catalog.has(s.id) && statusOf(s).type !== 'free');
    const base = checkedUnsafe ? was.baseRoute : was.route;
    const near = checkedUnsafe ? Planner.matchStations(base, STATIONS) : nearby;
    const next = selection(base, near, was);
    if (was.checked && !checkedUnsafe) {
      was.near = near;
      was.visible = next.visible;
      for (const stop of was.stops) if (!was.visible.some((s) => s.id === stop.id)) was.visible.push(stop);
    } else {
      Object.assign(was, next, { route: base, near });
      if (checkedUnsafe) {
        was.checked = null;
        was.baseRoute = null;
        was.baseNear = null;
      }
    }
    const change = oldStops !== was.stops.map((s) => s.id).join(',');
    const scroll = $('list').scrollTop;
    const previous = $('list').querySelectorAll('[data-station]').length;
    render(true);
    while ($('more') && $('list').querySelectorAll('[data-station]').length < previous) $('more').click();
    $('list').scrollTop = scroll;
    if (checkedUnsafe) {
      drawLine(was.route);
      fitRoute();
    }
    if (change) toast('Charging suggestions changed. Review the new stops.');
    if (active != null && popup) {
      const s = was.visible.find((v) => v.id === active);
      if (!s) map.closePopup();
      else if (availability.catalog.has(active)) {
        const detail = document.querySelector('[data-details="' + active + '"]');
        if (detail) {
          const expanded = detail.querySelector('details')?.open;
          detail.outerHTML = statusDetail(s);
          const d = document.querySelector('[data-details="' + active + '"] details');
          if (d && expanded) d.open = true;
          popup.update();
        }
      }
    }
    if ($('dialog').open && $('dialogTitle').textContent === 'Charging plan' && !$('verify')?.disabled)
      review();
    if ($('dialog').open && $('dialogTitle').textContent.endsWith(' stations here')) {
      const matches = [...$('dialogBody').querySelectorAll('[data-station]')]
        .map((el) => current.visible.find((v) => v.id === +el.dataset.station))
        .filter(Boolean);
      if (matches.length) {
        $('dialogBody').innerHTML = matches.map(card).join('');
        wireCards($('dialogBody'));
      } else closeDialog();
    }
  }
  const liveCount = current.visible.filter((s) => statusOf(s).time).length;
  $('liveButton').querySelector('b').textContent = liveCount || '';
  updatePanel();
}
function expireReadings() {
  if (availability.health === 'ok' && !availability.fresh()) {
    availability.discard();
    updateReadings();
  }
}
async function refreshStatus(manual = false) {
  expireReadings();
  if (inFlight || document.hidden) return;
  const wait = 60000 - (Date.now() - lastAttempt);
  if (!manual && wait > 0) return;
  if (manual && wait > 50000) {
    toast('Just checked. Please wait a moment.');
    return;
  }
  lastAttempt = Date.now();
  inFlight = true;
  updatePanel();
  const start = performance.now();
  const positions = () =>
    JSON.stringify(
      [...availability.catalog.values()].map((s) => [s.id, s.lat, s.lng, s.name, s.area, STATIONS[s.row][6]]),
    );
  const before = positions();
  try {
    const result = await fetch('/api/live', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (!result.ok) throw Error();
    availability.ingest(await result.json(), performance.now() - start);
  } catch {
    availability.discard();
  }
  inFlight = false;
  clearTimeout(expiryTimer);
  if (availability.fresh()) expiryTimer = setTimeout(expireReadings, availability.expires - Date.now() + 50);
  updateReadings(before !== positions());
  if (manual) toast(availability.fresh() ? 'Latest operator report loaded' : 'No recent operator report');
}
function startStatus() {
  $('liveButton').onclick = openStatus;
  refreshStatus();
  setInterval(() => refreshStatus(), 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshStatus();
  });
  window.addEventListener('pageshow', () => refreshStatus());
  window.addEventListener('offline', () => {
    availability.discard();
    updateReadings();
  });
  window.addEventListener('online', () => {
    lastAttempt = 0;
    refreshStatus();
  });
}
