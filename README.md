# ChargePath India

Plan a road trip in India by electric car or scooter. Find chargers along the road, filter by connector and power, and check the driving distance through suggested stops. The planner uses your starting charge and full-charge range to estimate a 15% reserve.

## Run locally

Use Node.js 22.13 or later with npm. The app needs an internet connection for map tiles, routing and operator status.

```sh
npm ci
npm start
```

Open [the local planner](http://127.0.0.1:5187/). The Mumbai to Pune example includes both car and scooter routes. Select **Charge stops** to review each leg. Choose **Check road distances via stops** to account for road access and detours.

## Live status and data coverage

Open **Live status** to try the Nashik to Pune route. At integration the [VDYUT feed](https://vdyut.in/map-feed) covered four CCS2 plugs at Hotel SiyaRam. The separate directory has 30,601 stations across India. Most listings, including scooter chargers, have no live feed.

**Free now** shows only connectors that the operator reports as unoccupied. Charging fees may apply. The app checks every minute while visible and discards reports older than two minutes. Availability can change while you travel.

See [data, attribution and limitations](docs/data.md) for the directory licence, sources, route assumptions and instructions to refresh the data.

## Development

| Command | Purpose |
| --- | --- |
| `npm start` | Serve the app and the live endpoint on loopback |
| `npm test` | Build the Worker and run the offline planner, feed and asset checks |
| `npm run test:browser` | Exercise routes and live updates in Chrome with the local server running |
| `npm run build` | Bundle the Worker and browser assets into `dist/server/index.js` |
| `npm run data:prepare` | Regenerate the snapshots from separately downloaded inputs |

The optional browser tests require Chrome, a working network and the operator feed. They write screenshots to `test-results/`. The app runs without API keys. Saved trips stay in the browser. Route coordinates go to routing providers and the live feed request contains no trip coordinates.

## Repository layout

| Directory | Contents |
| --- | --- |
| [public/](public/) | HTML, browser scripts, styles, processed data, fonts and Leaflet |
| [worker/](worker/) | Worker request handler and VDYUT feed adapter |
| [scripts/](scripts/) | Local server, production build and data preparation |
| [tests/](tests/) | Offline tests and browser checks |
| [docs/](docs/) | Data sources, credits and coverage |

The production build is a Worker ES module. Hosting credentials and environment-specific settings are maintained separately. Publishing a commit to this repository does not update the existing private deployment.
