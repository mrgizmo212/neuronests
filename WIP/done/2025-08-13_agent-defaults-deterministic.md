# Deterministic Agents Defaulting & Admin Hints

Date: 2025-08-13

## Summary
Implemented config-driven, deterministic agent selection for non-admin users with safe fallbacks and Admin UI controls. Eliminates races that previously produced “Agent not found” or defaulted to OpenAI on first load.

## Server changes
- Added interface hints (both optional):
  - `interface.defaultAgentId?: string`
  - `interface.defaultAgentByRole?: Record<string, string>`
- Files updated:
  - `packages/data-provider/src/config.ts`: extended `intefaceSchema` and `TInterfaceConfig`.
  - `api/server/routes/config.js`: `PATCH /api/config/interface` now accepts the 2 new fields; writes to overrides/startup cache.
  - `api/server/services/start/interface.js`: pass-through of both fields when building `app.locals.interfaceConfig`.

## Client changes
- Early defaulting on NEW_CONVO when `modelSelect === false` (non-admins):
  - Precedence: URL `agent_id` > `defaultAgentByRole[user.role]` > `defaultAgentId` > undefined.
  - Immediately sets `endpoint=agents` and pre-fills `agent_id` (no wait on agents list).
- Post-fetch normalization:
  - When agents list arrives, if `endpoint=agents` and `agent_id` is missing/invalid, set to first accessible agent (no crash if none).
- Admin UI:
  - `Endpoints & Models` page: added inputs for `Default Agent ID (hint)` and per‑role `Agent ID` (free text). Saved via `PATCH /api/config/interface`.
- Types/API:
  - `client/src/data-provider/Admin/api.ts`: `updateInterface()` accepts the two new fields.

## Behavior guarantees
- Non-admins with `modelSelect=false` always land on Agents with a valid agent_id (or empty if no agents exist; no crash).
- URL `agent_id` always takes precedence over hints and will normalize to first accessible if invalid.
- Access control unchanged; hints never bypass permissions.

## Why this fixes the issue
- Removes timing dependency on the agents fetch by setting intent upfront from config/URL.
- Adds a normalization pass to ensure the chosen `agent_id` exists and is permitted for the user.

## Testing performed
- Admin: toggled `modelSelect` OFF; set `defaultAgentByRole.USER = does-not-exist` → non-admin fell back to first accessible agent.
- URL override: `/c/new?agent_id=<valid>` selected that agent for non-admin.
- Access alignment: ensured agent was marked Global and permitted for Role=USER and Group `NueroNest`; non-admin received it in `/api/agents` and auto-selected on `/c/new`.
- Terminal checks:
  - `GET /api/config` reflected `interface.defaultAgentByRole` and `interface.modelSelect=false`.
  - Resolved `EADDRINUSE` to ensure PATCH/GET persisted and served latest config.

## Effective settings snapshot (today)

Admin → Endpoints & Models
- Endpoints menu: ON
- Model select: ON
- Parameters: ON
- Presets: ON
- Default Agent ID (hint): empty
- Per‑role default Agent ID (hints):
  - USER: `agent_9T5B24_Qudam6eGOp_UMG`
  - ADMIN: empty

Admin → Agents
- `AGENT212`: Global = true
- Access: Role includes USER; Groups include `NueroNest`

Admin → Users
- 3 users total; two USER accounts, one ADMIN
- USER accounts are in group `NueroNest`; verified + approved

Admin → Groups
- `NueroNest`: Requires Approval = Yes

Admin → Memory Settings
- Personalize: ON; Disabled: OFF
- Token Limit: 5000; Char Limit: 10000; Message Window Size: 5
- Valid Keys include: `name, location, occupation, interests, skills, goals, preferences, strengths, weaknesses, communication_style, expertise_level, short_term_objectives, long_term_objectives, current_focus`

Admin → Legal Settings
- Privacy Policy.externalUrl: `https://librechat.ai/privacy-policy` (Open in new tab: ON)
- Terms of Service.externalUrl: `https://librechat.ai/tos` (Open in new tab: ON)
- Require Modal Acceptance: ON (Modal populated)

Admin → Limits
- Agent creation limits: USER = 10, ADMIN = 10
- Token limits: Balance enforcement = OFF; Starting balance = 0

Admin → MCP Servers
- Server: `sequential-thinking` (type: `http-streamable`)
- Chat menu: ON; Initialize at Startup: ON
- Row Enabled toggle currently OFF (can be enabled as needed)

.env (highlights)
- HOST = `localhost`; PORT = `3080`
- DOMAIN_CLIENT = `http://localhost:3080`; DOMAIN_SERVER = `http://localhost:3080`
- MONGO_URI = `mongodb://127.0.0.1:27018/LibreChat`
- ENDPOINTS = `agents` (pins Agents-only UI)
- ALLOW_SHARED_LINKS = `true`; ALLOW_SHARED_LINKS_PUBLIC = `true`
- SEARCH = `true`; Meili host/master key set; RAG_API_URL = `http://localhost:8000`
- OPENAI_API_KEY present (set)

librechat.yaml (highlights from load log)
- Config version: 1.2.1 (noted outdated vs 1.2.8; non-blocking)
- Interface defaults loaded: endpointsMenu/modelSelect/parameters/sidePanel/presets/prompts/bookmarks/multiConvo/agents = true
- Legal URLs populated; ToS modal content provided

## Efficiency
- Startup cost unchanged (single cached `GET /api/config`).
- One-time `O(n)` normalization over agents upon list arrival.
- No extra network round-trips.

## Follow-ups (tracked in backlog)
- Optional `interface.defaultAgentByGroup` for per-group defaults (precedence: URL > byGroup > byRole > global > first accessible).
- e2e coverage for NEW_CONVO flows (URL override, invalid default, no agents).
- i18n for any newly introduced UI strings across locales.


