# ChargePath data and coverage

## Design limits

- The underlying station directory is a snapshot. Confirm the actual plug, pricing, hours, road access and working status with the operator. Ather Grid listings are matched using operator and source information, without a guarantee of plug compatibility. A 15A socket may require a portable charger.
- The car default is CCS2 and the scooter default is 15A. **All stations** includes unconfirmed connectors and restricted sites. Suggested stops in this view still use the default connector. Restricted sites are excluded from automatic suggestions.
- The planner keeps an estimated 15% reserve with a full recharge at each stop. It uses user-supplied range, with no modelling of elevation, weather, traffic, charging speed, payload or battery health. It searches a corridor around one road route and cannot establish that a trip is impossible by every other route. A route may be incomplete if the public routing service declines a long journey.
- Marker groups expand on zoom. The results list shows suggestions first, then stations with a connected feed, then other matches in route order. Distances to the route are perpendicular estimates. A median or interchange may make a nearby charger difficult to reach. The optional road check supports up to 18 intermediate stops. A drive-time estimate excludes charging. Check local road restrictions for scooters.
- Saved trips use local storage on the current browser. The app has no account database. A browser search only sends free text to Nominatim when the user selects the online search option. Route coordinates go to the FOSSGIS routing servers. Opening Google Maps passes the selected coordinates to Google.
- This private prototype uses community infrastructure for light interactive use. Arrange production routing, geocoding and map capacity, and confirm data terms and operator feeds before a public rollout.

## Data and credits

- [EV Charge India](https://github.com/reclaimchennai/india-ev-charging-dataset), Reclaim Chennai. The 1 December 2026 snapshot is adapted in `../public/data/stations.js` under ODbL 1.0. See [the license](../public/data/stations-LICENSE.txt) and [upstream credits](../public/data/SOURCES.md). Each array holds latitude, longitude, name, operator, address, connectors, reported station power, price, phone, Ather source flag and access note.
- Indian places from [GeoNames](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Names and aliases are normalised. The example cities use the routing sample's coordinates.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Maps use OSM standard tiles, with routes by Valhalla (auto and motor_scooter) and an OSRM car fallback, hosted by FOSSGIS. Mumbai to Pune examples are bundled road geometries. Searches use local suggestions and optional [Nominatim](https://nominatim.openstreetmap.org/).
- Leaflet 1.9.4 and DM Sans are bundled with licenses in `../public/vendor`.

## Refreshing the local snapshot

`scripts/prepare-data.mjs` reads the upstream CSV at `raw-data/raw.csv`, the GeoNames extracts at `raw-data/india/IN.txt` and `raw-data/admin.txt`, and two Valhalla route responses at `raw-data/car.json` and `raw-data/scooter.json`. The latter use the two default coordinates, directions_type none and encoded polyline6 geometry. After replacing those inputs, run `node scripts/prepare-data.mjs`, update the snapshot date and source credits, then rerun the checks. Only the processed data is shipped.
