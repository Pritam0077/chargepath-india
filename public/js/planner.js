/* All coordinates within the planner are [latitude, longitude]. */
(function (root) {
  'use strict';
  const latKm = 111.195;
  const lonKm = (lat) => latKm * Math.cos((lat * Math.PI) / 180);
  const distance = (a, b) => Math.hypot((a[0] - b[0]) * latKm, (a[1] - b[1]) * lonKm((a[0] + b[0]) / 2));
  // Index short route segments in a geographic grid so long trips don't require
  // comparing every station against every vertex. Use exact projected distances
  // within the search corridor, including points along a segment between bends.
  function matchStations(route, stations, radius = 10) {
    const grid = new Map(),
      path = route.points;
    const key = (x, y) => 10000 * x + y;
    const scale = 10;
    let sum = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        width = lonKm((a[0] + b[0]) / 2);
      const x = (b[1] - a[1]) * width,
        y = (b[0] - a[0]) * latKm,
        length = Math.hypot(x, y);
      if (!length) continue;
      const segment = { a, x, y, length, width, offset: sum };
      sum += length;
      const north = Math.floor((Math.max(a[0], b[0]) + radius / latKm) * scale);
      const east = Math.floor((Math.max(a[1], b[1]) + radius / width) * scale);
      for (let j = Math.floor((Math.min(a[0], b[0]) - radius / latKm) * scale); j <= north; j++)
        for (let k = Math.floor((Math.min(a[1], b[1]) - radius / width) * scale); k <= east; k++) {
          const id = key(j, k);
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id).push(segment);
        }
    }
    if (!sum || !Number.isFinite(route.km) || route.km <= 0)
      throw new Error('No usable road route found. Try different places.');
    const matches = [];
    for (let id = 0; id < stations.length; id++) {
      const [lat, lng, name, operator, area, plug, power, price, phone, network, access] = stations[id];
      const nearby = grid.get(key(Math.floor(lat * scale), Math.floor(lng * scale)));
      if (!nearby) continue;
      let off = Infinity,
        at = 0;
      for (const s of nearby) {
        const x = (lng - s.a[1]) * s.width,
          y = (lat - s.a[0]) * latKm;
        const t = Math.max(0, Math.min(1, (x * s.x + y * s.y) / (s.length * s.length)));
        const d = (x - t * s.x) ** 2 + (y - t * s.y) ** 2;
        if (d < off) {
          off = d;
          at = s.offset + t * s.length;
        }
      }
      if (off <= radius * radius)
        matches.push({
          id,
          lat,
          lng,
          name,
          operator,
          area,
          plug,
          power,
          price,
          phone,
          network,
          access,
          off: Math.sqrt(off),
          at: (at * route.km) / sum,
        });
    }
    return matches.sort((a, b) => a.at - b.at || a.off - b.off);
  }
  const reserve = 15;
  // A leg includes a straight-line offset at each end. Road access, turnarounds
  // and terrain can add distance. Return an explicit gap instead of assuming
  // that an unknown or incompatible connector will work.
  function planStops(km, candidates, range, battery) {
    const stops = [];
    const available = ((battery - reserve) * range) / 100,
      refill = ((100 - reserve) * range) / 100;
    let reach = available,
      last = 0;
    while (reach < km) {
      let best = null,
        comfortable = null,
        score = Infinity;
      const ideal = last + (reach - last) * 0.77;
      for (const s of candidates) {
        if (s.at > reach) break;
        if (s.at <= last || s.at + s.off > reach || s.at + s.off >= km) continue;
        if (!best || s.at - s.off > best.at - best.off) best = s;
        // On the final charging leg, leave extra margin and prefer short
        // detours when the destination is reachable after a full charge.
        if (s.at - s.off + refill >= km) {
          const cost = Math.abs(s.at - ideal) + s.off * 14 + Math.max(0, s.at + s.off - ideal) * 0.45;
          if (cost < score) {
            score = cost;
            comfortable = s;
          }
        }
      }
      if (comfortable) best = comfortable;
      if (!best || best.at - best.off + refill <= reach) {
        const next = candidates.find((s) => s.at > last && s.at + s.off > reach);
        return {
          stops,
          gap: { from: last, until: Math.max(0, reach), next: next ? Math.min(km, next.at + next.off) : km },
        };
      }
      const arrival = reserve + ((reach - best.at - best.off) * 100) / range;
      stops.push({ ...best, arrival, number: stops.length + 1 });
      reach = best.at - best.off + refill;
      last = best.at;
    }
    return { stops, gap: null, arrival: reserve + ((reach - km) * 100) / range };
  }
  function decode(shape) {
    let i = 0,
      lat = 0,
      lng = 0;
    const points = [];
    function delta() {
      let n = 0,
        bits = 0,
        c;
      do {
        if (i >= shape.length || bits > 30) throw Error('Invalid route geometry.');
        c = shape.charCodeAt(i++) - 63;
        n |= (c & 31) << bits;
        bits += 5;
      } while (c >= 32);
      return n & 1 ? ~(n >> 1) : n >> 1;
    }
    while (i < shape.length) {
      lat += delta();
      lng += delta();
      points.push([lat / 1e6, lng / 1e6]);
    }
    return points;
  }
  const connectors = {
    car: ['CCS2', 'Type2', '3-pin/15A', 'Bharat AC-001', 'Bharat DC-001', 'CHAdeMO', 'GB/T', 'Type1'],
    scooter: ['3-pin/15A', 'Ather Grid', 'Type6', 'Bharat AC-001', 'Type M'],
  };
  function plugs(s) {
    const labels = s.plug
      .split(';')
      .map((x) => x.trim().split('@')[0].replace(/x\d+$/, ''))
      .filter(Boolean);
    if (s.network && /^(ather|ather grid|ather energy)$/i.test(s.operator)) labels.push('Ather Grid');
    return [...new Set(labels)];
  }
  function kw(s, plug) {
    const powers = s.plug.split(';').flatMap((str) => {
      const [kind, kw] = str.trim().split('@');
      if (plug !== 'All' && kind !== plug) return [];
      const val = parseFloat(kw);
      return val > 0 && val <= 400 ? [val] : [];
    });
    return powers.length
      ? Math.max(...powers)
      : plug === 'All' || (plugs(s).length === 1 && plugs(s)[0] === plug)
        ? s.power
        : 0;
  }
  function selection(route, near, settings) {
    const { mode, range, battery, plug, radius, minKW } = settings;
    const status = (s) => settings.readStatus?.(s.id, minKW).type || 'directory';
    const visible = near.filter(
      (s) =>
        s.off <= radius &&
        (plug === 'All' || plugs(s).includes(plug)) &&
        kw(s, plug) >= minKW &&
        (!settings.freeOnly || status(s) === 'free'),
    );
    // Browsing every plug must not mix incompatible plug types in a stop plan.
    const used = plug === 'All' ? connectors[mode][0] : plug;
    const eligible = visible.filter(
      (s) =>
        s.access !== 'Restricted access' &&
        plugs(s).includes(used) &&
        kw(s, used) >= minKW &&
        ['directory', 'free'].includes(status(s)),
    );
    return { visible, used, ...planStops(route.km, eligible, range, battery) };
  }
  const api = { matchStations, planStops, distance, reserve, decode, plugs, kw, selection, connectors };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Planner = api;
})(globalThis);
