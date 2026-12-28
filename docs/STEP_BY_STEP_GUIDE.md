# Nordic Network Intelligence Platform Step-by-Step Guide

This guide is for Sushen. It explains how to run the project on Windows, test it, publish it to GitHub, and present it on LinkedIn and in a CV.

Everything in this guide is free. You do not need paid hosting, a paid domain, or a paid AI API.

## 1. What this project is

The Nordic Network Intelligence Platform is a network operations dashboard for three simulated Nordic sites:

- Helsinki, Finland
- Stockholm, Sweden
- Oslo, Norway

It shows:

- Site health
- Backbone topology
- Link throughput, latency, jitter, packet loss and interface errors
- Device inventory with CPU and memory
- Incidents with acknowledge and resolve actions
- Congestion and packet loss simulation scenarios
- REST API with OpenAPI JSON
- A gNMI adapter path using your published gnmi-ts package

Important honesty point: the default data is simulated. Say that clearly in interviews, LinkedIn and your CV. The project proves software engineering, API design, telemetry concepts and incident workflow. It does not prove production network experience.

## 2. Prerequisites

Install these free tools:

1. Node.js 20 or newer: https://nodejs.org
2. Git: https://git-scm.com
3. VS Code: https://code.visualstudio.com
4. Optional: Docker Desktop for the Docker option: https://www.docker.com/products/docker-desktop

Check Node.js and npm in Windows PowerShell:

```powershell
node --version
npm --version
git --version
```

Expected result:

- Node version starts with `v20`, `v22`, or newer
- npm prints a version number
- Git prints a version number

If PowerShell says a command is not recognized, close PowerShell, open it again, and try once more. If it still fails, reinstall that tool and restart Windows.

## 3. Unzip the project

Put `nordic-network-intelligence-platform.zip` on your Desktop.

Open PowerShell and run:

```powershell
cd $env:USERPROFILE\Desktop
Expand-Archive .\nordic-network-intelligence-platform.zip -DestinationPath . -Force
cd .\nordic-network-intelligence-platform
```

Check that you are in the correct folder:

```powershell
Get-ChildItem
```

You should see folders and files like:

- `apps`
- `packages`
- `docs`
- `db`
- `package.json`
- `README.md`
- `docker-compose.yml`

Open the project in VS Code:

```powershell
code .
```

If `code .` does not work, open VS Code manually and use File, then Open Folder, then select `nordic-network-intelligence-platform` on your Desktop.

## 4. Install dependencies

In PowerShell, inside the project folder, run:

```powershell
npm install
```

This installs the API, web app and shared package dependencies using npm workspaces.

Expected result:

- npm finishes without a red error
- A `node_modules` folder is created
- A `package-lock.json` file exists

Do not commit `node_modules` to GitHub. The `.gitignore` file already excludes it.

## 5. Run the project

Start both the API and web dashboard with one command:

```powershell
npm run dev
```

Keep this PowerShell window open while you use the dashboard.

Open these URLs in your browser:

- Dashboard: http://localhost:5173
- API health: http://localhost:4000/api/health
- API overview: http://localhost:4000/api/overview
- OpenAPI JSON: http://localhost:4000/api/openapi.json

To stop the project, click the PowerShell window and press:

```text
Ctrl + C
```

If PowerShell asks whether to terminate the batch job, type `Y` and press Enter.

## 6. Run API and web separately

Use this option if you want two PowerShell windows and clearer logs.

PowerShell window 1:

```powershell
cd $env:USERPROFILE\Desktop\nordic-network-intelligence-platform
npm run dev:api
```

PowerShell window 2:

```powershell
cd $env:USERPROFILE\Desktop\nordic-network-intelligence-platform
npm run dev:web
```

Open http://localhost:5173.

The web app runs on port 5173. The API runs on port 4000. In local development, Vite proxies `/api` requests from the web app to the API.

## 7. What you should see

On the dashboard you should see:

- Title: Nordic Network Intelligence Platform
- A live monitoring status in the header
- KPI cards for network health, total throughput, average latency and average packet loss
- A topology view with Oslo, Stockholm and Helsinki
- Link percentages on the topology lines
- A selected link section with throughput, latency and packet loss charts
- Simulation scenario buttons
- An active incidents panel
- A devices and interfaces table with nine devices

The numbers will change every few seconds because the simulator sends new telemetry and the dashboard auto refreshes.

## 8. Manual test checklist

Use this checklist after the dashboard opens.

### Test 1: API health

Open:

```text
http://localhost:4000/api/health
```

Expected result: JSON with `"status": "ok"` and `"simulated": true`.

### Test 2: Change selected link

Click `Stockholm to Oslo` in the topology or in the link buttons.

Expected result: the selected link title and charts change.

### Test 3: Start packet loss

Select `Helsinki to Stockholm`. Click `Start packet loss`.

Expected result:

- A success message appears
- Packet loss chart rises
- An incident appears in the active incidents panel
- The link health becomes degraded or critical

### Test 4: Acknowledge incident

Click `Acknowledge` on the incident.

Expected result: the incident status changes to acknowledged.

### Test 5: Resolve incident

Click `Resolve` on the incident.

Expected result: the incident moves out of active incidents and appears in recently resolved.

### Test 6: Recover link

Click `Recover link`.

Expected result: the simulation returns to normal operation. New samples should move back toward healthy values.

### Test 7: Pause refresh

Click `Pause refresh`.

Expected result: the button changes to `Resume refresh`, and the dashboard stops auto refreshing. Click `Resume refresh` to continue.

### Test 8: API endpoints

Open these URLs:

```text
http://localhost:4000/api/sites
http://localhost:4000/api/devices
http://localhost:4000/api/links
http://localhost:4000/api/topology
http://localhost:4000/api/metrics/history?linkId=hel-sto&limit=5
http://localhost:4000/api/incidents
```

Expected result: each URL returns JSON. The history endpoint should return five samples for the Helsinki to Stockholm link.

## 9. Automated tests

Stop the dev server first with `Ctrl + C`, or open a new PowerShell window in the project folder.

Run tests:

```powershell
npm test
```

Expected result:

- Shared helper tests pass
- Simulator tests pass
- Incident engine tests pass
- gNMI mapping tests pass
- API tests pass
- Vitest reports all test files passed

Run type checking:

```powershell
npm run typecheck
```

Expected result: the command finishes with no TypeScript errors.

Run production build:

```powershell
npm run build
```

Expected result:

- Shared package builds
- API builds into `apps/api/dist`
- Web app builds into `apps/web/dist`
- Vite reports a successful build

Do not commit `dist` folders. The `.gitignore` file excludes them.

## 10. Docker option

Docker is optional. Use it if you want to show the project can run in containers.

Start Docker Desktop first. Then run:

```powershell
cd $env:USERPROFILE\Desktop\nordic-network-intelligence-platform
docker compose up --build
```

Open:

- Dashboard: http://localhost:5173
- API health: http://localhost:4000/api/health

Stop Docker:

```powershell
docker compose down
```

Docker Compose starts:

- PostgreSQL on port 5432
- API on port 4000
- Web app on port 5173

Honest limitation: the current API uses in-memory storage by default. PostgreSQL schema is included and applied by Docker Compose, but the PostgreSQL repository adapter is future work. Do not claim database persistence is complete until that adapter is implemented and tested.

## 11. Environment settings

The project runs without a `.env` file.

If you want to change settings, copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Useful settings:

```text
PORT=4000
TELEMETRY_SOURCE=simulated
SIMULATOR_SEED=20261228
SIMULATOR_INTERVAL_MS=5000
SIMULATOR_CONTROL=true
```

Keep `TELEMETRY_SOURCE=simulated` for the normal demo.

The gNMI settings are for future device lab testing only. Do not set them unless you have a real gNMI device or vendor lab target.

Never commit `.env` to GitHub.

## 12. Troubleshooting

### Port 5173 is already in use

Another Vite app is probably running. Stop the old PowerShell window with `Ctrl + C`, then run:

```powershell
npm run dev
```

If you cannot find the old process, restart PowerShell and try again.

### Port 4000 is already in use

The API is probably already running. Open http://localhost:4000/api/health. If it returns JSON, the API is already working. Stop the old API window before starting a new one.

### Dashboard says API unavailable

Check that the API is running:

```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

Expected result: PowerShell prints status, service, version, dataSource, simulated and timestamp.

If it fails, start the API:

```powershell
npm run dev:api
```

Then start the web app in another PowerShell window:

```powershell
npm run dev:web
```

### npm install fails

Check Node version:

```powershell
node --version
npm --version
```

Use Node 20 or newer. Then delete `node_modules` and install again:

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

Do not delete `package-lock.json` unless you understand why. The lock file helps GitHub Actions install the same versions.

### PowerShell blocks scripts

If PowerShell blocks a script, use the normal npm commands from this guide first. Do not change system security settings unless you understand the change.

You can check the current policy:

```powershell
Get-ExecutionPolicy
```

### Git push asks for login

GitHub no longer accepts your account password for Git push over HTTPS. Use GitHub Desktop, VS Code Git sign in, or a personal access token. The safest beginner option is to sign in through VS Code or GitHub Desktop.

### GitHub Actions fails

Open the repository on GitHub. Click Actions. Click the failed CI run. Open the failed step and read the first red error. Common causes are missing `package-lock.json`, a TypeScript error, or a test failure. Run these locally before pushing again:

```powershell
npm test
npm run typecheck
npm run build
```

## 13. Publish to GitHub

Create a new public GitHub repository named:

```text
nordic-network-intelligence-platform
```

Important: when GitHub asks, do not add a README, licence or `.gitignore` during repository creation. This project already has those files.

Then run these commands in PowerShell inside the project folder:

```powershell
cd $env:USERPROFILE\Desktop\nordic-network-intelligence-platform
git init
git add .
git status
git commit -m "Add Nordic Network Intelligence Platform"
git branch -M main
git remote add origin https://github.com/sushensanthush/nordic-network-intelligence-platform.git
git push -u origin main
```

Before `git commit`, check `git status`. You should not see `node_modules`, `dist`, `.env` or coverage files staged.

After pushing, open:

```text
https://github.com/sushensanthush/nordic-network-intelligence-platform
```

Check:

- README renders correctly
- Folders `apps`, `packages`, `docs` and `db` are visible
- No `node_modules` folder is visible
- Actions tab shows CI running or passed

## 14. Check GitHub Actions CI

On GitHub:

1. Open the repository.
2. Click Actions.
3. Click the latest CI run.
4. Wait for Node 20 and Node 22 jobs.
5. Both jobs should show a green tick.

CI runs:

```powershell
npm ci
npm test
npm run typecheck
npm run build
```

If CI is red, fix the error locally, commit again and push again.

## 15. Repository About, topics and pin

On the GitHub repository page, click the gear icon near About.

Description:

```text
Network observability platform for simulated Nordic broadband sites with topology, telemetry, incidents and a gNMI adapter path.
```

Website: leave blank unless you later deploy a free demo.

Topics:

```text
typescript
react
nodejs
network-automation
network-observability
streaming-telemetry
gnmi
openconfig
telecom
broadband
nordic
```

Save changes.

Then go to your GitHub profile and pin this repository. Pin it near gnmi-ts so recruiters see the package and the platform together.

Recommended pinned order:

1. nordic-network-intelligence-platform
2. gnmi-ts
3. Secret Scanner
4. Vibe Check or Network Monitoring Tool
5. Sinhala Slugify
6. Sarasa POS if the repository is public and clean

## 16. Add screenshots

After the dashboard runs locally:

1. Open http://localhost:5173.
2. Take a screenshot of the full dashboard.
3. Click `Start packet loss` and take a screenshot with an incident visible.
4. Save screenshots in `docs/images`.
5. Update the README screenshots section with the image paths.
6. Commit and push.

Suggested commit message:

```powershell
git add README.md docs/images
git commit -m "Add dashboard screenshots"
git push
```

Screenshots matter. Recruiters often decide in seconds whether to open the code.

## 17. LinkedIn project text

Project name:

```text
Nordic Network Intelligence Platform
```

Description:

```text
Built a network observability platform for simulated broadband sites in Helsinki, Stockholm and Oslo. The system includes a TypeScript monorepo, Express REST API, React operations dashboard, SVG topology and charts, deterministic telemetry simulator, incident engine with acknowledgement and resolution audit events, OpenAPI documentation, Docker Compose, PostgreSQL schema and GitHub Actions CI. I also added a gNMI adapter path using my published gnmi-ts package for future device lab testing. Default telemetry is simulated and clearly labelled.
```

Skills to add if LinkedIn allows them:

```text
TypeScript, React, Node.js, REST APIs, Network Automation, Streaming Telemetry, gNMI, Docker, PostgreSQL, GitHub Actions
```

Project links:

```text
GitHub: https://github.com/sushensanthush/nordic-network-intelligence-platform
gnmi-ts npm: https://www.npmjs.com/package/gnmi-ts
```

## 18. LinkedIn post draft

```text
I built the Nordic Network Intelligence Platform, a network observability project for simulated broadband sites in Helsinki, Stockholm and Oslo.

It includes live link telemetry, topology, incident detection, acknowledgement and resolution workflows, a REST API with OpenAPI documentation, Docker Compose and CI. I also connected the architecture to my published gnmi-ts package so the simulator can later be replaced by real gNMI streaming telemetry from a device lab.

The default data is simulated and clearly labelled. Next step: test the gNMI adapter against a vendor lab device and add PostgreSQL persistence.

GitHub: https://github.com/sushensanthush/nordic-network-intelligence-platform
```

Do not claim production users, production traffic or real operator data.

## 19. CV bullet points

One-line version:

```text
Built a TypeScript network observability platform for simulated Nordic broadband sites with React dashboard, Express API, incident engine, Docker, CI and a gnmi-ts telemetry adapter path.
```

Detailed version:

```text
Nordic Network Intelligence Platform: Designed and built a TypeScript monorepo with React, Express, shared domain types, deterministic telemetry simulator, SVG topology and charts, threshold based incident detection, acknowledgement and resolution audit events, OpenAPI documented REST API, Docker Compose, PostgreSQL schema and GitHub Actions CI. Added a gNMI adapter using the published gnmi-ts package for future streaming telemetry from device labs. Default data is simulated and clearly labelled.
```

Short project section version:

```text
Network observability platform for Helsinki, Stockholm and Oslo simulated sites. Features topology, link telemetry, incident response, API documentation, tests, Docker and CI.
```

## 20. Interview talking points

Use these points when an interviewer asks about the project.

### Problem

Network operations data is often split across counters, dashboards and incident notes. I built one view for site health, link telemetry and incident response.

### Architecture

It is an npm workspaces monorepo. The shared package holds domain types. The API owns telemetry ingestion and incidents. The React dashboard consumes the REST API. The telemetry source is an interface, so the simulator can be replaced by the gNMI source later.

### Why simulated data

I do not have access to a production operator network, so I built a deterministic simulator with realistic variation, congestion and packet loss scenarios. The UI and README label the data as simulated.

### Incident engine

Rules check packet loss, latency, utilization and interface errors. The engine deduplicates active incidents, escalates warning to critical, supports acknowledgement and resolution, auto-resolves on recovery and records audit events.

### gnmi-ts connection

I published gnmi-ts on npm first. This platform includes an adapter that subscribes through gnmi-ts and maps OpenConfig style interface counters into telemetry samples. Real device lab testing is the next step.

### Testing

I tested shared helpers, simulator determinism, incident lifecycle, gNMI counter mapping and API endpoints. CI runs tests, typecheck and build on Node 20 and Node 22.

### Trade-offs

The demo uses in-memory storage so anyone can run it with only Node.js. PostgreSQL schema and Docker Compose are included, but the PostgreSQL repository adapter is future work. I kept charts as SVG to avoid a heavy dependency and to show the data clearly.

### What I would do next

Test against a vendor lab router, implement PostgreSQL persistence, add authentication, add Prometheus metrics, and add anomaly detection for early link degradation warnings.

## 21. Honest limitations

Say these clearly if asked:

- Default telemetry is simulated.
- Devices and sites are fictional demo topology, not a real operator network.
- The gNMI adapter is implemented as a path, but not yet validated against a real router.
- PostgreSQL schema exists, but the API currently uses in-memory storage by default.
- Authentication and role based access are not included yet.
- The health score is a simple weighted demo score, not an industry standard SLA model.

These limitations are normal for a portfolio project. Honesty makes the project stronger.

## 22. Next improvements

Good next steps, in order:

1. Add dashboard screenshots to the README.
2. Publish the GitHub repository and pin it.
3. Add the project to LinkedIn Projects and Featured.
4. Implement PostgreSQL repository adapter with tests.
5. Test gnmi-ts against a vendor lab image or physical device if available.
6. Add Prometheus metrics endpoint.
7. Add authentication and operator roles.
8. Add anomaly detection for latency and packet loss trends.
9. Add alert notifications through a free local webhook test service.
10. Write a short blog post or LinkedIn post about what you learned.

## 23. Final checklist

Before you share the project publicly:

- `npm install` works
- `npm run dev` opens the dashboard at http://localhost:5173
- `npm test` passes
- `npm run typecheck` passes
- `npm run build` passes
- GitHub repository is public
- GitHub Actions CI is green
- README screenshots are added
- Repository About description and topics are set
- Repository is pinned on your GitHub profile
- LinkedIn project is added
- CV bullet is added
- Simulated data is clearly stated everywhere
