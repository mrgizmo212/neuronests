## LibreChat — Current State and Deployment Guide

This README reflects the current, working state of this codebase. It covers local development, production-like local deployment, and remote deployment on popular platforms. It also summarizes the Admin Dashboard features you can now control from the UI (no YAML edits required for most tasks).

If you are upgrading an existing instance, scan the Troubleshooting and Notes sections before changing anything.

### Contents
- Overview and Architecture
- Configuration model (YAML + DB overrides)
- Local development (npm + Docker Desktop)
- Local production-like deployment (docker compose)
- Remote deployment
  - Render.com (simple, single-node service, optional managed DBs)
  - DigitalOcean Droplet (docker compose)
  - Generic cloud VM (docker)
- Upgrade an existing server (older LibreChat → this repo)
- Admin Dashboard features (what you can configure now)
- MCP servers (how to add and manage)
- Health checks, troubleshooting, and security notes
 - See also: Admin Dashboard consolidated report

---

## Overview and Architecture
- Frontend: React + Vite built to `client/dist`. In production, the backend serves these static assets.
- Backend: Express (`api/server/index.js`). Serves the UI, exposes REST APIs, and hosts MCP orchestration and Agents.
- Datastores/services:
  - MongoDB (primary data store; users, sessions, settings)
  - Meilisearch (optional search index; can be disabled if not available)
  - Vector DB (Postgres + pgvector) for the optional RAG API
  - RAG API (separate container; connects to Vector DB)

Ports (defaults)
- Backend API: 3080
- Frontend Dev: 3090 (proxies `/api` to 3080)
- Meilisearch: 7700
- RAG API: 8000

---

## Configuration Model (YAML + DB overrides)
LibreChat loads configuration from a base YAML and merges it with dynamic, admin-managed overrides stored in MongoDB (`api/db/AppSettings.js`). This lets you change runtime settings without editing the YAML or restarting the app.

What is merged at startup and after admin writes:
- `interface` (UI toggles, legal links)
- `mcpOverrides.enabled` (per MCP server)
- `modelSpecsOverrides.enabled` (per endpoint::model)
- `mcpServers`, `endpoints`, `memory` (Admin CRUD mirrors YAML structure)
Admin config API (server)
- PATCH `/api/config/interface`
- PATCH `/api/config/mcp` (enable map)
- PATCH `/api/config/model-specs`
- PATCH `/api/config/endpoints`
- POST `/api/config/endpoints/custom`
- PATCH `/api/config/endpoints/custom/:name`
- DELETE `/api/config/endpoints/custom/:name`
- PATCH `/api/config/memory`
- POST `/api/config/mcp/reload`
- POST `/api/config/mcp/server`
- PATCH `/api/config/mcp/server/:name`
- DELETE `/api/config/mcp/server/:name`
- GET `/api/mcp/setup` (setup/state for MCP)
All admin routes require JWT + Admin.


MCP placeholders supported in headers/URLs:
- User context: `{{LIBRECHAT_USER_ID}}`, `{{LIBRECHAT_USER_EMAIL}}`, `{{LIBRECHAT_USER_USERNAME}}`, `{{LIBRECHAT_USER_ROLE}}`, etc.
- Environment variables: `${ENV_NAME}` (resolved server-side)
- customUserVars: `{{MY_VAR}}` (per-user values set in UI)

---

## Local Development (Frontend/Backend via npm, Datastores via Docker Desktop)

Follow these steps to run the web client and API with npm, while running databases/services in Docker Desktop.

### 0) Prerequisites (don’t skip)
- Node.js 18+ and npm
- Docker Desktop (Windows or macOS)
- Git (optional)

### 1) Clone and enter the project (or open existing)
```powershell
git clone https://github.com/danny-avila/LibreChat.git
cd LibreChat
```

### 2) Create and configure .env
- Copy `.env.example` to `.env` at the repo root if needed, then edit real values. No placeholders.
- Minimum: set JWT secret(s) and any provider keys you plan to use. If unsure, leave provider keys blank for now.

### 3) Start required services in Docker Desktop (single command)
- From the project root, ensure Docker Desktop is running, then bring up services:
```powershell
docker compose up -d mongodb meilisearch vectordb rag_api | cat
```
- Expected: containers `chat-mongodb`, `chat-meilisearch`, `vectordb`, and `rag_api` become healthy in Docker Desktop.

Notes:
- MongoDB is used at `mongodb://localhost:27017/LibreChat` from host if you map 27017. The included compose example exposes `27018:27017`; set `MONGO_URI` accordingly if you keep that mapping.
- Meilisearch runs on port 7700 in the compose file.
- Vector DB is Postgres with pgvector; the RAG API connects to it.

### 4) Install workspace dependencies (root)
```powershell
npm install
```
- Expected: workspace packages install successfully.

### 5) Build client and internal packages (one command)
```powershell
npm run frontend
```
- Expected: internal packages build and `client/dist` is generated.

### 6) Run the backend (API) in dev mode
```powershell
npm run backend:dev
```
- Expected: server starts on `http://localhost:3080` (uses ports from `.env`). Leave it running.

If you restart the backend, remember to re-apply any feature flags if your setup requires it.

### 7) Optional: Run the frontend in dev mode (hot reload)
Open a second terminal in the project root (backend stays running):
```powershell
npm run frontend:dev
```
- Expected: Vite dev server starts on `http://localhost:3090` and proxies `/api` to `http://localhost:3080`.

### 8) Verify connections (quick checks)
- Login screen loads in the browser.
- Admin dashboard endpoints show successful fetches (200).
- No 404s for MCP status unless MCP is intentionally disabled.

### 9) Stopping services (safe shutdown)
```powershell
docker compose down | cat
```
- Stops and removes the Docker containers (MongoDB, Meilisearch, Vector DB, RAG API).

### Troubleshooting (read this if anything fails)
- If Meilisearch or DB ports are busy, stop conflicting software or change compose ports.
- If frontend can’t reach API, confirm API url/port in `.env` and that `npm run backend:dev` is running.
- Clear old service worker caches by refreshing with hard reload if UI looks stale.
 - If Docker resources look stuck, try: `docker compose down` then `docker compose up -d mongodb meilisearch vectordb rag_api`.
 - Frontend dev runs on port 3090 (see `client/vite.config.ts`), API on 3080.

## Admin build highlights

- **Durable settings (MongoDB)**: Admin changes persist across restarts via `api/db/AppSettings.js` and the Config overrides service. Interface toggles, MCP enablement, and Model Spec enablement are stored and merged at startup.
- **Admin always sees all features**: Backend RBAC and client gates allow ADMIN full access regardless of user-facing toggles.
- **Model Specs controls**: Enable/disable specs (per endpoint::model) from the Admin UI; respected by startup processing and exposed to the client.
 - **MCP overrides respected at init**: Disabled servers are skipped at startup and filtered in connection-status responses. Enable/disable state is persisted in Mongo; supports global Reload and per‑server Reinitialize without a full restart.
- **Agents improvements**:
  - Admins can delete any agent; non-admins can delete only their own.
  - Admin lists and agent selection surfaces show all agents for ADMIN (via `?admin=true`).
  - `isGlobal` computed server-side and included in list responses.
- **Side-panel features now role-gated**:
  - Bookmarks and Attach Files visibility can be granted/denied per role.
  - Admins remain unaffected (always visible).
- **Admin UI additions**:
  - Endpoints & Models → “Features & Access” card to change per-role access for Bookmarks and Attach Files.
  - Role selector (USER/ADMIN), Save and Refresh.
- **Frontend resiliency**: Optional service-worker unregister-once logic to avoid stale caches after deploys.
- **Noise reduction**: MCP status endpoint returns success with empty status instead of 404 when config is absent.

## Admin Dashboard Guide
See also: docs/admin-dash-consolidated.md

### Interface settings
- **Endpoints menu**: Toggle the endpoints dropdown visibility.
- **Model select**: Toggle exposure of the model selector.
- **Parameters**: Toggle advanced parameters UI.
- **Presets**: Toggle presets UI.

### Features & Access (per role)
- Open: Admin → Endpoints & Models → Features & Access.
- **Role**: Choose USER (typical) or ADMIN.
- **Bookmarks → Allow use**: Controls PermissionTypes.BOOKMARKS for the role.
- **Attach Files → Allow use**: Controls PermissionTypes.FILE_SEARCH for the role.
- Click Save to persist; use Refresh to reload current role permissions.
- Effect: Users of that role see/hide the corresponding side-panel items; Admin is unaffected.

### Model specs
- Table shows processed specs; toggle Enabled to control exposure.
- Save model specs to persist; changes are enforced on the server and client.
 - Server filters model-specs at startup based on persisted overrides; disabled specs are not returned to the client.

### Agent management (highlights)
- Admin agent list shows all agents.
- Admin can delete any agent from the builder pane (and Agents page).
- “Create Agent” combobox for admins includes all agents.

## Persistence & Startup
- **Config overrides service** merges DB overrides onto cached startup values for:
  - `interface` (UI gates)
  - `mcpOverrides.enabled` (per-server)
  - `modelSpecsOverrides.enabled` (endpoint::model)
- **Initialize MCPs** respects disabled servers.
- **AppService** applies model spec overrides after processing.

## Known issues & troubleshooting
- **File deletion error**: `Error deleting file The "paths[1]" argument must be of type string. Received undefined`
  - Cause: a required path parameter was missing during deletion.
  - Try: re-select the file (ensure it has a valid id), retry deletion, then check server logs for the exact request.
- **MCP 404 noise**: Resolved. The endpoint now returns success with an empty status object when MCP isn’t configured.
- **Custom endpoints invalid URL errors**: Commented out misconfigured endpoints (e.g., Mistral, Portkey) in `librechat.yaml` to prevent runtime errors.

---

## Local “Production-like” (docker compose)
You can run the supporting services in Docker and the Node backend on the host (recommended for fast iteration), or you can containerize everything. The compose under `utils/docker/test-compose.yml` starts MongoDB, Meilisearch, Vector DB, and the RAG API. It also includes an NGINX target for serving the built client.

Typical flow
1) Build client (`client/dist`).
2) Run the backend on the host with `npm run backend` or `npm run backend:dev`.
3) Ensure `MONGO_URI` matches your mapping (27018 by default in sample compose).

If you want a containerized web server for the static bundle, point your reverse proxy to the backend (still serves `client/dist`) or use the NGINX target included in the compose.

---

## Remote Deployment

### Option A: Render.com
Single web service that serves both API and static UI.

1) Create a new Web Service from this repo.
2) Environment
   - Add required secrets (JWTs, provider keys, etc.).
   - Set `HOST=0.0.0.0` so the server binds correctly.
   - If you use a managed Mongo (e.g., MongoDB Atlas), set `MONGO_URI` to that connection string.
   - If you do not have Meili yet, omit `MEILI_HOST` (search disabled).
3) Build Command
```bash
npm install && npm run build:data-provider && npm run build:data-schemas && npm run build:api && npm run build:client-package && cd client && npm run build
```
4) Start Command
```bash
npm run backend
```
5) Health Check: `/health`

Optional services
- Meilisearch: deploy `getmeili/meilisearch` as its own service; set `MEILI_HOST` to that internal URL.
- RAG API: deploy `ghcr.io/danny-avila/librechat-rag-api-dev-lite:latest` and point it at your Postgres/pgvector instance.

### Option B: DigitalOcean Droplet (docker compose)
1) Create a Droplet (2 vCPU/4GB+ recommended).
2) Install Docker and docker compose.
3) Clone repo and create `.env` with real values.
4) Start services:
```bash
docker compose up -d mongodb meilisearch vectordb rag_api
```
5) On the host, build and run the backend serving the built client:
```bash
npm install
npm run build:data-provider && npm run build:data-schemas && npm run build:api && npm run build:client-package
cd client && npm run build && cd ..
HOST=0.0.0.0 npm run backend
```
6) Ensure `MONGO_URI` points to your mapped port (e.g., `mongodb://localhost:27018/LibreChat` if you kept 27018:27017).

### Option C: Generic VM (Docker)
Same as the Droplet guide. Put an NGINX/Traefik reverse proxy in front of the backend on port 3080, terminate TLS there, and forward to the app. The backend serves the SPA from `client/dist` with aggressive static caching.

---

## Upgrade an existing server (older LibreChat → this repo)
This path assumes:
- You have SSH access and Docker is already installed.
- You want to keep using Docker for databases/services, and run the Node backend on the host.
- You will replace the older LibreChat runtime with this repo while preserving Mongo data.

### 1) SSH and prepare a working directory
```bash
ssh <your-user>@<your-server>
sudo mkdir -p /opt/librechat && sudo chown -R $USER:$USER /opt/librechat
cd /opt/librechat
```

### 2) Stop any older API process to free port 3080
Check what’s bound to 3080 and stop it. Examples:
```bash
sudo lsof -i :3080 -sTCP:LISTEN || true
# If you see a container like LibreChat-API from a prior deploy-compose:
docker ps --format '{{.Names}}' | grep -i LibreChat-API && docker stop LibreChat-API || true
# If a systemd service or pm2 is running, stop it accordingly
```

### 3) Get the current repo
```bash
git clone https://github.com/danny-avila/LibreChat.git . || (git init && git remote add origin https://github.com/danny-avila/LibreChat.git && git fetch origin && git checkout -t origin/main)
git pull --ff-only
```

### 4) Create `.env` and set real values
```bash
cp .env.example .env
vi .env
```
Important:
- Set `HOST=0.0.0.0` so the API binds externally.
- Set `MONGO_URI` to the host port mapping used below, e.g. `mongodb://localhost:27018/LibreChat`.
- Leave Meili unset if you don’t have it yet; the server runs without search.

### 5) Start data services in Docker (Mongo, Meili, VectorDB, RAG API)
Use the provided compose that maps Mongo to port 27018 on the host:
```bash
docker compose -f utils/docker/test-compose.yml up -d mongodb meilisearch vectordb rag_api
```
Checks:
```bash
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```
Expected:
- `chat-mongodb` up, with `27018->27017/tcp` mapping
- `chat-meilisearch` up (optional), `7700->7700`
- `rag_api` up (optional) and `vectordb` up

### 6) Install and build the app (host)
```bash
npm install
npm run frontend
```

### 7) Start the backend on the host (development mode)
```bash
HOST=0.0.0.0 npm run backend:dev
```
Browse to `http://<server-ip>:3080`.

Notes
- Keep your old MongoDB data by reusing the same Docker volume. The sample compose uses `./data-node` for Mongo; if your older setup used a different path, point the volume to it or dump/restore.
- If you previously used a full containerized API (e.g., `deploy-compose.yml`), do not remove your Mongo volume. Only stop the old API container so port 3080 is free.
- For production, run `npm run backend` under a process manager (systemd/pm2) instead of `backend:dev`.

### Optional: Run backend with systemd (production)
Create a service unit that starts the backend on boot and restarts on failure.

1) Create the unit file (on the server):
```ini
[Unit]
Description=LibreChat Backend
After=network.target docker.service
Wants=docker.service

[Service]
Type=simple
WorkingDirectory=/opt/librechat
Environment=HOST=0.0.0.0
Environment=NODE_ENV=production
EnvironmentFile=/opt/librechat/.env
ExecStart=/usr/bin/npm run backend
Restart=always
RestartSec=5
User=librechat
Group=librechat

[Install]
WantedBy=multi-user.target
```

2) Save it as `/etc/systemd/system/librechat.service` (use sudo), and ensure the `librechat` user owns `/opt/librechat`.

3) Reload and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable librechat
sudo systemctl start librechat
sudo systemctl status librechat --no-pager
```

To view logs:
```bash
journalctl -u librechat -f --no-pager
```

### Optional: Run backend with PM2 (production)
PM2 is a Node.js process manager with CLI-based monitoring.

1) Install PM2 globally (on the server):
```bash
sudo npm install -g pm2
```

2) From `/opt/librechat`, start the backend in production:
```bash
cd /opt/librechat
HOST=0.0.0.0 NODE_ENV=production pm2 start npm --name "librechat" -- run backend
```

3) Save the PM2 process list and enable startup on reboot:
```bash
pm2 save
pm2 startup systemd -u $USER --hp $HOME
# Follow the printed command from pm2 to enable the service, then:
pm2 save
```

4) Common PM2 commands:
```bash
pm2 status
pm2 logs librechat --lines 200
pm2 restart librechat
pm2 stop librechat
pm2 delete librechat
```

## Admin Dashboard – What You Can Configure Now
All of the following are persisted in MongoDB as overrides and applied at runtime; the static YAML remains your baseline.

- Endpoints & Models: base URLs, write-only API keys for selected providers, disable/enable builder UI per endpoint where supported.
- MCP Servers: full CRUD for `stdio`, `websocket`, `sse`, and `streamable-http` types.
  - Headers editor with quick presets for common tokens
  - URL token presets
  - `startup` and `chatMenu` flags
  - `timeout`, `initTimeout`
  - `serverInstructions` (off / use server-provided / custom text)
  - OAuth pre-config (authorization_url, token_url, client_id/secret, scope, redirect_uri, token_exchange_method)
  - `customUserVars` definition (per-user credentials with UI)
  - Per-row Reinitialize (live) and global Reload
- Memory Settings: default memory behavior for the app
- Legal Settings: Privacy Policy / Terms of Service links
- Model Specs: enable/disable processed specs per endpoint::model
- Role-Gated UI: side-panel features (Bookmarks, Attach Files) per role; Admin always sees everything

Users and Policies
- Search users; view profile; ban/unban (duration or forever); delete account (cascades messages, files, balances, presets, sessions)
- Per-user policy overrides: `agentMaxCreate`, `monthlyTokenCap`

Groups (role-like)
- Create/edit/delete groups; set permissions/limits; manage memberships
- Optional registration defaults: require approval, defaultGroup

MCP notes
- “http-streamable” is shown as the friendly label; the canonical type is `streamable-http` (backend normalizes `http`).
- OAuth is per-user. The chat-side MCP panel prompts for authentication where needed. Tokens are stored securely and refreshed where supported.
- Reinitialize a server after setting customUserVars or completing OAuth.

---

## Health, Troubleshooting, and Security
- Health: `GET /health` → 200 OK when the backend is reachable.
- Search: if Meilisearch is missing or fails, the backend logs a warning and disables search; the app stays functional.
- Static assets: the backend serves `client/dist` with aggressive caching; index.html is served with no-cache headers by default.
- Trust proxy: set `TRUST_PROXY` appropriately if running behind a reverse proxy (default trusts first proxy).
- Compression: enabled by default; set `DISABLE_COMPRESSION=true` to disable.
- Mongo: use strong credentials and restrict exposure. If you map Mongo to a host port in compose, secure it (or keep it internal only).

If something fails
- Confirm ports and env in `.env`.
- Rebuild packages if TypeScript/paths change: `npm run build:data-provider && npm run build:data-schemas && npm run build:api && npm run build:client-package`.
- Clear browser cache when upgrading static assets.
- If Docker services seem wedged: `docker compose down` then `docker compose up -d mongodb meilisearch vectordb rag_api`.
