(function (root) {
  const expiry = 120000;
  const seed = {
    id: 'stn_hr78n24c6mcmwp2jhg2',
    name: 'VDYUT · Hotel SiyaRam',
    area: 'Hotel SiyaRam, Nashik–Pune Highway, Gonde, Maharashtra',
    lat: 19.786388,
    lng: 74.070314,
    guns: [],
  };
  const labels = {
    AVAILABLE: 'Free',
    CHARGING: 'Charging',
    OUTOFORDER: 'Fault',
    INOPERATIVE: 'Out of service',
    UNKNOWN: 'Unknown',
    RESERVED: 'Reserved',
    BLOCKED: 'In use',
  };
  function summary(guns, min = 0) {
    if (!guns) return { type: 'unknown', label: 'Status unknown' };
    const items = guns.filter((g) => g.kw >= min);
    const n = items.length,
      free = items.filter((g) => g.state === 'AVAILABLE').length;
    const failed = items.filter((g) => ['OUTOFORDER', 'INOPERATIVE'].includes(g.state)).length;
    const busy = items.filter((g) => ['CHARGING', 'RESERVED', 'BLOCKED'].includes(g.state)).length;
    const unknown = n - free - failed - busy;
    let type = 'unknown',
      label = 'Status unknown';
    if (free) {
      type = 'free';
      label = free + ' of ' + n + ' free';
    } else if (n && !unknown) {
      type = busy ? 'busy' : 'down';
      label = failed === n ? 'Out of service' : busy === n ? 'All busy' : 'None free';
    } else if (unknown < n) label = 'No confirmed free plugs';
    return { type, label, n, free, busy, failed, unknown, items };
  }
  function create(rows) {
    const directorySize = rows.length;
    const catalog = new Map(),
      index = new Map();
    let expires = 0,
      time = 0,
      health = 'loading';
    function add(station) {
      let id = index.get(station.id);
      if (id === undefined) {
        id = rows.length;
        index.set(station.id, id);
      }
      const kw = Math.max(0, ...station.guns.map((g) => g.kw)) || (station.id === seed.id ? 160 : 0);
      rows[id] = [
        station.lat,
        station.lng,
        station.name,
        'VDYUT',
        station.area,
        'CCS2' + (kw ? '@' + kw + 'kW' : ''),
        kw,
        '',
        '',
        0,
        '',
      ];
      catalog.set(id, { ...station, row: id });
    }
    add(seed);
    function discard() {
      expires = 0;
      health = 'offline';
      for (const s of catalog.values()) s.guns = [];
    }
    function ingest(payload, elapsed = 0) {
      discard();
      if (
        payload?.provider !== 'VDYUT' ||
        !Number.isFinite(payload.observed) ||
        !Number.isFinite(payload.age) ||
        payload.age < 0 ||
        payload.age + elapsed >= expiry ||
        !Array.isArray(payload.stations) ||
        !payload.stations.length
      )
        return;
      for (const station of payload.stations) {
        if (
          !station?.id ||
          !station.name ||
          !Array.isArray(station.guns) ||
          !station.guns.length ||
          !Number.isFinite(station.lat) ||
          !Number.isFinite(station.lng)
        )
          return discard();
        add(station);
      }
      time = payload.observed;
      expires = Date.now() + expiry - payload.age - elapsed;
      health = 'ok';
    }
    const fresh = () => health === 'ok' && Date.now() < expires;
    function read(id, min = 0) {
      const entry = catalog.get(id);
      if (!entry) return { type: 'directory', label: 'No live data' };
      if (!fresh() || !entry.guns.length)
        return { type: 'unknown', label: health === 'loading' ? 'Checking status…' : 'Status unknown' };
      return { ...summary(entry.guns, min), time };
    }
    return {
      catalog,
      read,
      ingest,
      discard,
      fresh,
      directorySize,
      get health() {
        return health;
      },
      get expires() {
        return expires;
      },
    };
  }
  const api = { summary, create, labels };
  if (typeof module !== 'undefined') module.exports = api;
  else root.LiveFeed = api;
})(globalThis);
