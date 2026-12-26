# ChargePath India

**[Open ChargePath India](https://chargepathindia.vercel.app/)** · Try the Mumbai to Pune trip in your browser.

Plan a road trip in India by electric car or scooter. Find chargers along the road, filter by connector and power, and check the driving distance through suggested stops. The planner uses your starting charge and full-charge range to estimate a 15% reserve.

## See ChargePath in action

**[▶ Watch the 32-second walkthrough](docs/media/chargepath-tour.mp4?raw=true)** · [Video file](docs/media/chargepath-tour.mp4) · MP4, 2.7 MB, captioned

For the Mumbai to Pune trip below, the car starts at 70% charge with a full range of 180 km. The planner suggests one stop, 65 km into the trip. Select **Charge stops** to see the estimated battery level on arrival.

![Mumbai to Pune by car with a 141.2 km route, 101 matching stations and a star marking the suggested stop](docs/media/mumbai-pune.png)

### On a phone

| Plan a scooter trip | Compare charging stops | Check plug availability |
| :---: | :---: | :---: |
| ![Scooter trip from Mumbai to Pune with 110 km of range and 90% starting charge](docs/media/scooter-plan.png) | ![Two suggested 15A socket stops at 49 km and 127.3 km into the scooter trip](docs/media/charging-stops.png) | ![Hotel SiyaRam on the Nashik to Pune route with three free CCS2 plugs and one in use at capture](docs/media/live-status.png) |

Switching to a scooter with 110 km of range changes the Mumbai to Pune route. The planner now suggests two stops with 15A sockets.

The **Live status** screenshot shows a separate car trip from Nashik to Pune. When we captured it, only one of the 66 matching stations reported availability. Three of its four plugs were free. Refresh before you arrive.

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
| [api/](api/) | Vercel Function for live charger availability |
| [worker/](worker/) | Worker request handler and VDYUT feed adapter |
| [scripts/](scripts/) | Local server, production build and data preparation |
| [tests/](tests/) | Offline tests and browser checks |
| [docs/](docs/) | Data sources, credits, coverage and [walkthrough media](docs/media/) |

## Automatic deployment

The [public app on Vercel](https://chargepathindia.vercel.app/) serves the frontend from `public/`. The `/api/live` function uses the same operator feed and freshness checks as the local server and private Site. Deploy from the repository root so Vercel can discover `api/live.mjs`.

### Private Site

Every push to `main` starts [ChargePath production](https://github.com/Pritam0077/chargepath-india/actions/workflows/production.yml). GitHub Actions builds and tests the app on Node 22. A passing build produces a single Worker containing the app, directory and live endpoint. Failed builds leave the live app unchanged.

The Windows task **ChargePath - Publish main** checks the latest commit every five minutes. It verifies the workflow, repository, commit and SHA-256 digest, then publishes the bundle to the existing owner-only ChatGPT Site. GitHub Actions success means the build passed. Check `/api/version` on the private Site for the commit actually serving traffic.

The publisher needs the configured PC awake and online, its Windows user logged in, and valid GitHub and Codex sessions. After downtime it checks the current tip of `main` and skips superseded commits. If the artifact has expired after 30 days, run the workflow again on `main`. To roll back, revert the change and push the revert to `main`.

### Operating the publisher

Run these in PowerShell on the publishing PC.

```powershell
Get-Content "$env:USERPROFILE\ChargePathPublisher\state.json"
Get-ScheduledTaskInfo -TaskName 'ChargePath - Publish main'
Start-ScheduledTask -TaskName 'ChargePath - Publish main'
```

The last command requests an immediate check. To pause or resume publication use `Disable-ScheduledTask` or `Enable-ScheduledTask` with the same task name. Check GitHub Actions for test failures and the Site's version history for hosting failures.

The trusted publisher lives outside the checkout and never runs downloaded Worker code on the PC. After reviewing changes to [ops/publisher](ops/publisher), run `.\ops\publisher\install.ps1` manually to update it. The first install needs `-ProjectId` and `-Origin` for an existing owner-only Site dedicated to this app. The publisher manages the hosting repository's root npm manifest and lockfile, release metadata and Worker entrypoint. Use one publisher per Site.

Installation requires Windows Task Scheduler, Windows Script Host with VBScript, Node 22, Git for Windows with Git Credential Manager signed into the repository owner account, and Codex desktop with the Sites plugin signed into the Site owner account. The local settings contain the destination identifiers. No GitHub or ChatGPT tokens belong in the settings, repository or workflow.
