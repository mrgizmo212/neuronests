## Admin Dashboard — Consolidated Implementation Report (Verified Against Code)

This report consolidates the admin dashboard plans into a single, verified source. It lists what is implemented, what is pending, what went beyond the plan, and why changes are additive and non‑breaking. All claims are verified against the current codebase with inline references.

### Executive summary

- **Completed (server)**
  - Durable admin overrides persisted to Mongo via `AppSettings` and used at startup/runtime
  - GET `/api/config` merges DB overrides; multiple admin PATCH routes exist (interface, balance, MCP enables, model-specs, endpoints, memory, custom endpoints; MCP reload)
  - MCP initialization respects admin enable/disable overrides; status/setup endpoints implemented and override-aware
  - Agents API includes `isGlobal`; admin list via `?admin=true`; agent creation quota enforcement
  - Admin route group mounted at `/api/admin` with users, conversations, groups, reporting

- **Completed (client)**
  - Endpoints & Models page is data‑driven; per‑spec enable/disable persists
  - Limits page wired to balance backend; role `MAX_CREATE` edits via roles API
  - Admin UI gating: Admin always sees Model Select, Presets, Parameters regardless of toggles
  - Date formatting hardened; optional SW unregister-once gate

- **Better than plan (enhancements)**
  - Added full Admin Config CRUD: endpoints, custom endpoints (create/update/delete), memory, MCP server CRUD and reload, legal settings
  - Admin user/group management endpoints and client pages present

- **Pending**
  - Tests referenced in plans are not present yet (server/client specs).

---

### Verified details and references

#### 1) Durable admin overrides (DB + merge)

- What/How
  - New singleton model `AppSettings` stores interface, MCP enables, model-specs enables, plus extended overlays (mcpServers, endpoints, memory).
  - Overrides service provides `loadOverrides`, `saveOverrides`, `getMergedStartup`, and `mergeConfigWithOverrides`.
  - GET `/api/config` builds startup payload and overlays DB overrides, caching under `STARTUP_CONFIG`.
  - Startup service applies interface overrides before RBAC; model-specs overrides are applied before exposing.

- References

```1:21:api/db/AppSettings.js
const AppSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'app_settings' },
    interface: { type: mongoose.Schema.Types.Mixed, default: {} },
    mcpOverrides: {
      enabled: { type: Map, of: Boolean, default: {} },
    },
    modelSpecsOverrides: {
      enabled: { type: Map, of: Boolean, default: {} },
    },
    registration: { ... },
    mcpServers: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    endpoints: { type: mongoose.Schema.Types.Mixed, default: {} },
    memory: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
);
```

```1:19:api/server/services/Config/overrides.js
async function loadOverrides() { ... }
async function saveOverrides(patch) { ... }
function getMergedStartup(startup, overrides) { ... }
```

```169:172:api/server/routes/config.js
const dbOverrides = await loadOverrides();
const merged = getMergedStartup(payload, dbOverrides);
await cache.set(CacheKeys.STARTUP_CONFIG, merged);
```

```83:99:api/server/services/AppService.js
// Merge persisted interface overrides before loading defaults so RBAC aligns on startup
try {
  const cached = stores && (await stores.get(CacheKeys.STARTUP_CONFIG));
  const interfaceOverrides = cached?.interface || (await loadOverrides())?.interface || {};
  const mergedConfig = { ...config, interface: { ...(config.interface || {}), ...interfaceOverrides } };
  interfaceConfig = await loadDefaultInterface(mergedConfig, configDefaults);
} catch (_err) { ... }
```

- Why non‑breaking
  - Adds data overlays; default behavior when DB empty remains unchanged.
  - GET `/api/config` remains compatible; fields are additive.

#### 2) MCP overrides and status/setup

- What/How
  - `initializeMCPs` filters servers with `startup:false` or admin `enabled[server] === false` before init.
  - GET `/api/mcp/connection/status` omits disabled servers and returns empty status if MCP not configured, avoiding noisy errors.
  - GET `/api/mcp/setup` returns merged config and connections for the admin UI.

- References

```18:41:api/server/services/initializeMCPs.js
let enabledOverrides = ... // from STARTUP_CONFIG or DB
for (const [name, config] of Object.entries(mcpServers)) {
  const explicitlyDisabled = enabledOverrides[name] === false;
  if (config.startup === false || explicitlyDisabled) { continue; }
  filteredServers[name] = config;
}
```

```456:501:api/server/routes/mcp.js
router.get('/connection/status', requireJwtAuth, async (req, res) => {
  const { mcpConfig, appConnections, userConnections, oauthServers } = await getMCPSetupData(user.id);
  // Respect overrides from cached startup config
  let enabledOverrides = ...
  for (const [serverName] of Object.entries(mcpConfig)) {
    if (enabledOverrides[serverName] === false) { continue; }
    connectionStatus[serverName] = await getServerConnectionStatus(...);
  }
  res.json({ success: true, connectionStatus });
});
```

```613:626:api/server/routes/mcp.js
router.get('/setup', requireJwtAuth, async (req, res) => {
  const setupData = await getMCPSetupData(user.id);
  res.json({ success: true, ...setupData });
});
```

- Why non‑breaking
  - Only filters disabled servers; enabled servers behave the same.
  - Status fallback to empty object avoids 404s when MCP not configured.

#### 3) Editable, persisted Model Specs

- What/How
  - Admin PATCH route persists per‑spec `enabled` map to DB and startup cache.
  - Startup service filters the processed list with overrides.
  - Client page renders specs from startup payload and saves the map back to server.

- References

```651:674:api/server/routes/config.js
router.patch('/model-specs', requireJwtAuth, checkAdmin, async (req, res) => {
  const patch = schema.parse(req.body); // { enabled: record<boolean> }
  const nextStartup = { ...cachedStartupConfig, modelSpecs: { ... , overrides: { enabled: patch.enabled } } };
  await stores.set(CacheKeys.STARTUP_CONFIG, nextStartup);
  await saveOverrides({ modelSpecsOverrides: { enabled: patch.enabled } });
  return res.json({ overrides: nextStartup.modelSpecs.overrides });
});
```

```179:200:api/server/services/AppService.js
let processed = processModelSpecs(...);
const overrides = cached?.modelSpecs?.overrides?.enabled || (await loadOverrides())?.modelSpecsOverrides?.enabled || {};
const filtered = processed.list.filter((spec) => overrides[key] === false ? false : true);
processed = { ...processed, list: filtered };
```

```68:91:client/src/components/Admin/EndpointsModelsPage.tsx
const specs = useMemo(() => startupConfig?.modelSpecs?.list || [], ...);
const initialEnabledMap = ... (startupConfig.modelSpecs.overrides.enabled)
const handleSaveSpecs = async () => { await adminApi.updateModelSpecs({ enabled: enabledMap }); };
```

- Why non‑breaking
  - Only affects exposure via startup payload; core endpoint logic unchanged.

#### 4) Balance settings wiring

- What/How
  - Admin PATCH `/api/config/balance` validates and persists; client Limits page reads and updates.

- References

```179:183:api/server/routes/config.js
// Admin: PATCH /api/config/balance
router.patch('/balance', requireJwtAuth, checkAdmin, async (req, res) => { ... });
```

```29:47:client/src/components/Admin/LimitsPage.tsx
const [balanceEnabled, setBalanceEnabled] = useState(startupConfig?.balance?.enabled ?? false);
const [startBalance, setStartBalance] = useState(startupConfig?.balance?.startBalance ?? 0);
await adminApi.updateBalance({ enabled: balanceEnabled, startBalance: Number(startBalance) });
```

- Why non‑breaking
  - Reuses existing config shape; additive admin patch.

#### 5) Agents API: `isGlobal` + admin listing

- What/How
  - Model list methods compute and attach `isGlobal` by comparing `projectIds` with instance/global project id.
  - Controller supports admin listing all agents via `?admin=true`.

- References

```503:513:api/models/Agent.js
// compute isGlobal flag based on global project id
const instance = await getProjectByName(GLOBAL_PROJECT_NAME, '_id');
const instanceProjectId = instance?._id?.toString();
agent.isGlobal = Array.isArray(agent.projectIds) ? agent.projectIds.map(String).includes(instanceProjectId) : false;
```

```430:439:api/server/controllers/agents/v1.js
if (admin === 'true' && isAdmin) {
  const { getListAllAgents } = require('~/models/Agent');
  const data = await getListAllAgents({});
  return res.json(data);
}
```

- Why non‑breaking
  - Adds a field; existing consumers remain compatible.

#### 6) Agent creation quotas (`MAX_CREATE`)

- What/How
  - Permission schemas include `MAX_CREATE` (zod + mongoose); controllers enforce per‑role quotas on create and duplicate.

- References

```86:89:packages/data-provider/src/permissions.ts
[Permissions.MAX_CREATE]: z.number().min(0).default(10),
```

```29:31:packages/data-schemas/src/schema/role.ts
[Permissions.MAX_CREATE]: { type: Number, default: 10 },
```

```49:82:api/server/controllers/agents/v1.js
const checkAgentCreationQuota = async (userId, userRole) => {
  if (userRole === SystemRoles.ADMIN) return true;
  const role = await getRoleByName(userRole);
  const agentPermissions = role?.permissions?.[PermissionTypes.AGENTS] || {};
  const maxCreate = agentPermissions[Permissions.MAX_CREATE];
  const currentCount = await AgentModel.countDocuments({ author: userId });
  return currentCount < maxCreate;
};
```

```97:106:api/server/controllers/agents/v1.js
const canCreate = await checkAgentCreationQuota(userId, userRole);
if (!canCreate) return res.status(403).json({ error: 'Agent creation quota exceeded...' });
```

- Why non‑breaking
  - Enforcement only applies when a cap is set; ADMIN bypass; returns proper 403 on limit.

#### 7) Admin route group and moderation APIs

- What/How
  - `/api/admin` router is mounted and globally guarded by `requireJwtAuth` + `checkAdmin`.
  - Users list/get/ban/unban/delete; per‑user balance and policy; bulk approvals.
  - User conversations list/delete.

- References

```120:123:api/server/index.js
app.use('/api/mcp', routes.mcp);
app.use('/api/admin', routes.admin);
```

```6:13:api/server/routes/admin/index.js
router.use(requireJwtAuth);
router.use(checkAdmin);
router.use('/users', require('./users'));
router.use('/users', require('./userConvos'));
router.use('/reporting', require('./reporting'));
router.use('/groups', require('./groups'));
```

```38:88:api/server/routes/admin/users.js
router.get('/', async (req, res) => { /* query + cursor paging + banned flag */ });
...
router.post('/:userId/ban', async (req, res) => { /* TTL store + session revoke */ });
...
router.delete('/:userId', async (req, res) => { /* cascade deletions */ });
```

```6:13:api/server/routes/admin/userConvos.js
router.get('/:userId/convos', async (req, res) => { const result = await getConvosByCursor(userId, { cursor, limit }); res.json(result); });
router.delete('/:userId/convos', async (req, res) => { const result = await deleteConvos(userId, { conversationId: { $in: conversationIds } }); res.json(result); });
```

- Why non‑breaking
  - Admin-only surfaces; reuse existing model methods; no change to user routes.

#### 8) Admin gating in client (always-on for Admin)

- What/How
  - Side panel Parameters shown if Admin even when interface toggle off; Presets menu visible for Admin; Admin bypasses Model Select.

- References

```130:143:client/src/hooks/Nav/useSideNavLinks.ts
if ((isAdmin || interfaceConfig.parameters === true) && isParamEndpoint(...) && keyProvided) {
  links.push({ id: 'parameters', Component: Parameters, ... });
}
```

```61:64:client/src/components/Chat/Header.tsx
{(isAdmin || (interfaceConfig.presets === true && interfaceConfig.modelSelect)) && (
  <PresetsMenu />
)}
```

```75:80:client/src/hooks/Endpoint/useEndpoints.ts
// Admins always see endpoints regardless of interface toggles
if (!isAdmin && !interfaceConfig.modelSelect) { return []; }
```

- Why non‑breaking
  - Only expands Admin visibility; user gating unchanged.

#### 9) UX hardening

- Date formatting avoids invalid strings

```123:131:client/src/utils/files.ts
export function formatDate(dateString: string, isSmallScreen = false) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '-';
  ...
}
```

- Optional one‑time SW unregister (build‑id gated)

```11:19:client/src/main.jsx
if ('serviceWorker' in navigator) {
  const buildId = import.meta?.env?.VITE_BUILD_ID;
  const prev = localStorage.getItem('BUILD_ID');
  if (buildId && prev && prev !== buildId) { navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())); }
  if (buildId && prev !== buildId) localStorage.setItem('BUILD_ID', buildId);
}
```

#### 10) Admin Config CRUD (beyond Phase 1)

- Endpoints overlay (known providers), Memory, Custom endpoints CRUD, MCP server CRUD + reload

- References

```260:289:api/server/routes/config.js
router.patch('/endpoints', requireJwtAuth, checkAdmin, async (req, res) => {
  const candidate = mergeConfigWithOverrides(yaml, { ...currentOverrides, endpoints: patch.endpoints });
  const check = configSchema.strict().safeParse(candidate);
  await saveOverrides({ endpoints: patch.endpoints });
  await AppService(req.app);
  await stores.delete(CacheKeys.STARTUP_CONFIG);
});
```

```424:464:api/server/routes/config.js
router.post('/endpoints/custom', requireJwtAuth, checkAdmin, async (req, res) => { ... })
```

```343:369:api/server/routes/config.js
router.patch('/mcp/server/:name', requireJwtAuth, checkAdmin, async (req, res) => {
  await saveOverrides({ mcpServers: nextOverrides.mcpServers });
  req.app.locals.mcpConfig = check.data.mcpServers || null;
  await initializeMCPs(req.app);
  await stores.delete(CacheKeys.STARTUP_CONFIG);
});
```

```415:421:api/server/routes/config.js
router.post('/mcp/reload', requireJwtAuth, checkAdmin, async (req, res) => { await initializeMCPs(req.app); res.json({ success: true }); });
```

- Client pages and APIs exist (`EndpointsConfigPage`, `MemorySettingsPage`, `LegalSettingsPage`; `adminApi.updateEndpoints`, `createCustomEndpoint`, `updateMemory`, etc.).

---

### Items not implemented yet (per plan)

- Tests listed in plans (e.g., `config.interface.spec.js`, `config.model-specs.spec.js`, `initializeMCPs.spec.js`, `Agent.isGlobal.spec.js`, Admin UI specs) are not present.

```1:1:admin-dashplan2.md
// Test files listed in plan; none found in codebase search.
```

---

### Why these changes enhance without breaking

- **Additive APIs**: New admin routes are behind `requireJwtAuth` + `checkAdmin`; no existing route contracts were removed or renamed.
- **Overlay strategy**: Overrides are merged into startup payload/config; if overrides are absent, behavior falls back to YAML/env defaults.
- **Safe filtering**: MCP disablement and model‑specs controls only hide/skip; they don’t alter core execution paths for enabled items.
- **Backward‑compatible fields**: `isGlobal` is additive; ignored by old consumers.
- **Validation**: All admin write endpoints use zod and config schema validation, rejecting invalid states before persistence.
- **Graceful degradation**: MCP status returns empty objects when not configured, preventing client errors.

---

### Acceptance checklist (quick)

- Toggle interface and restart → GET `/api/config` persists and reflects changes.
- Disable an MCP server → restart or reload → server not initialized; status omits it.
- Toggle model specs → UI reflects; saved map appears in subsequent GET payloads.
- Update balance → reflected in GET `/api/config` and used at runtime.
- Agents list for admin → all agents; user sees own/public/allowed.
- Agent create/duplicate denied at quota; ADMIN bypasses.

---

### Next steps

- Add the missing test suites (server + client) referenced in the plans.
- Consider minimal E2E paths to lock in admin flows (list users, ban/unban, toggle model specs, disable MCP, etc.).


