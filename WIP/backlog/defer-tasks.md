# Deferred Tasks (Admin Dashboard / MCP)

Date: 2025-07- (fill-in)

- [ ] Lint/format cleanup for `client/src/components/Admin/MCPPage.tsx`
  - Replace remaining literal strings with `localize()` in the edit panel (Edit MCP header, Edit, Delete, Cancel, Save)
  - Split long prop lists across lines; normalize whitespace per linter
  - Normalize `className` order/consistency and placeholder string formatting
  - Remove/avoid any residual empty catch blocks (use console.warn)
  - Ensure table header strings are fully localized

- [ ] Natural language → JSON helper (defer)
  - Add a textarea + Generate button that produces a single MCP server JSON object
  - Backend: call model to draft config, validate strictly with `MCPServersSchema`; return errors if invalid
  - Client: show in Advanced JSON editor with Insert; gate behind env flag

- [ ] Preset expansions
  - URL/header presets: expand to include more `${ENV}` and `{{LIBRECHAT_USER_*}}` tokens (e.g., NAME, PROVIDER, EMAILVERIFIED, TWOFACTORENABLED, etc.)
  - Option to manage custom presets (add/remove, persisted per admin)

- [ ] Admin list OAuth action
  - Decide behavior of OAuth button in the Admin table row (deep link to MCP panel in chat vs. admin-side dialog)
  - If enabled, wire to existing `/api/mcp/:serverName/auth-values` and UI flow

- [ ] i18n follow-ups
  - Audit new keys added under `client/src/locales/en/translation.json`
  - Add translations for other locales or provide English fallback where missing

- [ ] Avoid full page reloads on CRUD
  - Replace `window.location.reload()` with targeted query invalidations (`startupConfig`, connection status)
  - Verify live re-init still updates tool list/status

- [ ] Tests
  - API: create/update/delete MCP server routes validations (config.js) and re-init path (mcp.js)
  - Client: basic render and interaction tests for MCP Admin page (create/edit/delete, header presets)

- [ ] Docs
  - Update README/admin notes to document MCP Admin features and field meanings
  - Note placeholders support and OAuth pre-config options


- I added group-aware agent selection for defaults:
  - On new chat and on first load of /c/new, we now prefer the first agent whose `access.allowedGroups` intersects the current user’s groups. If none match, we fall back to the first accessible agent.
  - This applies even with Model Select OFF; no user action needed.

What to expect:
- With Model Select OFF and an agent restricted to the user’s group, /c/new should land directly on that agent. If the user has no matching agent, it will pick the first accessible agent instead.

If you want a strict “group-only” rule (no fallback), I can change it to show a “No access to any agents” banner when there’s no match.


