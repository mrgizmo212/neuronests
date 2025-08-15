import { useMemo, useState } from 'react';
import { Shield, Edit, Save, X, ExternalLink, Plus, Trash2, RefreshCw } from 'lucide-react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Switch, Input, Textarea } from '@librechat/client';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { dataService } from 'librechat-data-provider';
import { adminApi } from '~/data-provider/Admin/api';

export const MCPPage = () => {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const isAdmin = user?.role === SystemRoles.ADMIN;
  const [editMode, setEditMode] = useState(false);
  const { data: startupConfig } = useGetStartupConfig();
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});

  const servers = useMemo(() => {
    const entries = Object.entries(startupConfig?.mcpServers ?? {});
    const normalized = entries.map(([name, cfg]: any) => ({
      id: name,
      name,
      description: cfg?.description || cfg?.chatMenu || name,
      // Normalize legacy alias 'http' to canonical 'streamable-http' for display
      type: cfg?.type === 'http' ? 'streamable-http' : cfg?.type || 'streamable-http',
      enabled: cfg?.enabled !== false,
      oauthRequired: cfg?.isOAuth === true,
    }));
    const map: Record<string, boolean> = {};
    for (const s of normalized) map[s.name] = s.enabled;
    setEnabled((prev) => ({ ...map, ...prev }));
    return normalized;
  }, [startupConfig?.mcpServers]);

  const handleSave = async () => {
    await adminApi.updateMCPOverrides({ enabled });
    // Refresh cached tools list if servers toggled
    await dataService.getMCPConnectionStatus();
    // Full page refresh for immediate visual sync
    try {
      window.location.reload();
    } catch (err) {
      console.warn('[Admin MCP] Reload failed', err);
    }
    setEditMode(false);
  };

  // Add/edit/delete controls for MCP servers
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'stdio' | 'websocket' | 'sse' | 'streamable-http'>(
    'streamable-http',
  );
  const [newUrl, setNewUrl] = useState('');
  const [newCommand, setNewCommand] = useState('');
  const [newArgs, setNewArgs] = useState('');
  const [newChatMenu, setNewChatMenu] = useState(true);
  const [newStartup, setNewStartup] = useState(true);
  const [timeoutMs, setTimeoutMs] = useState('');
  const [initTimeoutMs, setInitTimeoutMs] = useState('');
  const [headersList, setHeadersList] = useState<{ key: string; value: string }[]>([]);
  // URL presets (append tokens quickly)
  const urlPresets = [
    '${MCP_AUTH_TOKENS}',
    '${MCP_AUTH_TOKEN}',
    '{{LIBRECHAT_USER_ID}}',
    '{{LIBRECHAT_USER_EMAIL}}',
    '{{LIBRECHAT_USER_USERNAME}}',
    '{{LIBRECHAT_USER_ROLE}}',
  ];

  // Icon path
  const [iconPath, setIconPath] = useState('');

  // serverInstructions control: none | server | custom
  const [instructionsMode, setInstructionsMode] = useState<'none' | 'server' | 'custom'>('none');
  const [instructionsText, setInstructionsText] = useState('');

  // OAuth pre-config (for sse/streamable-http)
  const [oauthExpanded, setOauthExpanded] = useState(false);
  const [authorizationUrl, setAuthorizationUrl] = useState('');
  const [tokenUrl, setTokenUrl] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [scope, setScope] = useState('');
  const [redirectUri, setRedirectUri] = useState('');
  const [tokenExchangeMethod, setTokenExchangeMethod] = useState<
    'default_post' | 'basic_auth_header'
  >('default_post');

  // customUserVars builder
  const [customVars, setCustomVars] = useState<
    { key: string; title: string; description: string }[]
  >([]);
  const addCustomVar = () => setCustomVars((v) => [...v, { key: '', title: '', description: '' }]);
  const removeCustomVar = (idx: number) => setCustomVars((v) => v.filter((_, i) => i !== idx));
  const updateCustomVar = (idx: number, field: 'key' | 'title' | 'description', value: string) =>
    setCustomVars((v) => v.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));

  // stdio env + stderr
  const [envRows, setEnvRows] = useState<{ key: string; value: string }[]>([]);
  const addEnvRow = () => setEnvRows((r) => [...r, { key: '', value: '' }]);
  const removeEnvRow = (idx: number) => setEnvRows((r) => r.filter((_, i) => i !== idx));
  const updateEnvRow = (idx: number, field: 'key' | 'value', value: string) =>
    setEnvRows((r) => r.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  const [stderrMode, setStderrMode] = useState<'inherit' | 'pipe' | 'ignore' | ''>('');

  const addHeaderRow = () => setHeadersList((h) => [...h, { key: '', value: '' }]);
  const removeHeaderRow = (idx: number) =>
    setHeadersList((h) => h.filter((_, i) => i !== idx));
  const updateHeaderRow = (idx: number, field: 'key' | 'value', value: string) =>
    setHeadersList((h) => h.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));

  const handleCreateServer = async () => {
    const server: any = { chatMenu: newChatMenu, startup: newStartup };
    if (iconPath.trim()) server.iconPath = iconPath.trim();
    if (instructionsMode === 'server') server.serverInstructions = true;
    if (instructionsMode === 'custom' && instructionsText.trim()) {
      server.serverInstructions = instructionsText.trim();
    }
    if (newType === 'stdio') {
      server.command = newCommand || 'npx';
      server.args = (newArgs || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const env = Object.fromEntries(
        envRows.filter((r) => r.key.trim().length > 0).map((r) => [r.key.trim(), r.value]),
      );
      if (Object.keys(env).length > 0) server.env = env;
      if (stderrMode) server.stderr = stderrMode;
    } else {
      server.type = newType;
      server.url = newUrl;
      if (newType !== 'websocket') {
        const headers = Object.fromEntries(
          headersList.filter((h) => h.key.trim().length > 0).map((h) => [h.key.trim(), h.value]),
        );
        if (Object.keys(headers).length > 0) {
          server.headers = headers;
        }
        // OAuth only relevant to sse/streamable-http
        if (oauthExpanded) {
          const oauth: Record<string, any> = {};
          if (authorizationUrl.trim()) oauth.authorization_url = authorizationUrl.trim();
          if (tokenUrl.trim()) oauth.token_url = tokenUrl.trim();
          if (clientId.trim()) oauth.client_id = clientId.trim();
          if (clientSecret.trim()) oauth.client_secret = clientSecret.trim();
          if (scope.trim()) oauth.scope = scope.trim();
          if (redirectUri.trim()) oauth.redirect_uri = redirectUri.trim();
          if (tokenExchangeMethod) oauth.token_exchange_method = tokenExchangeMethod;
          if (Object.keys(oauth).length > 0) server.oauth = oauth;
        }
      }
    }
    if (timeoutMs) server.timeout = Number(timeoutMs);
    if (initTimeoutMs) server.initTimeout = Number(initTimeoutMs);
    await adminApi.createMCPServer({ name: newName, server });
    await dataService.getMCPConnectionStatus();
    try {
      window.location.reload();
    } catch (err) {
      console.warn('[Admin MCP] Reload failed', err);
    }
    setNewName('');
    // Reset to canonical streamable transport
    setNewType('streamable-http');
    setNewUrl('');
    setNewCommand('');
    setNewArgs('');
    setNewChatMenu(true);
    setNewStartup(true);
    setTimeoutMs('');
    setInitTimeoutMs('');
    setHeadersList([]);
    setIconPath('');
    setInstructionsMode('none');
    setInstructionsText('');
    setOauthExpanded(false);
    setAuthorizationUrl('');
    setTokenUrl('');
    setClientId('');
    setClientSecret('');
    setScope('');
    setRedirectUri('');
    setTokenExchangeMethod('default_post');
    setCustomVars([]);
    setEnvRows([]);
    setStderrMode('');
  };

  const handleDeleteServer = async (name: string) => {
    await adminApi.deleteMCPServer(name);
    await dataService.getMCPConnectionStatus();
    try {
      window.location.reload();
    } catch (err) {
      console.warn('[Admin MCP] Reload failed', err);
    }
  };

  // Inline edit for a selected server via Advanced JSON
  const [editName, setEditName] = useState('');
  const [editJson, setEditJson] = useState('');
  const beginEdit = (name: string) => {
    setEditName(name);
    setEditJson('');
  };
  const saveEdit = async () => {
    const patch = JSON.parse(editJson || '{}');
    await adminApi.updateMCPServer(editName, patch);
    await dataService.getMCPConnectionStatus();
    try {
      window.location.reload();
    } catch (err) {
      console.warn('[Admin MCP] Reload failed', err);
    }
    setEditName('');
    setEditJson('');
  };

  // Advanced JSON editor for full MCP server config
  const [advancedName, setAdvancedName] = useState('');
  const [advancedJson, setAdvancedJson] = useState('');
  const handleCreateAdvanced = async () => {
    const server = JSON.parse(advancedJson || '{}');
    await adminApi.createMCPServer({ name: advancedName, server });
    await dataService.getMCPConnectionStatus();
  };
  const handleUpdateAdvanced = async () => {
    const patch = JSON.parse(advancedJson || '{}');
    await adminApi.updateMCPServer(advancedName, patch);
    await dataService.getMCPConnectionStatus();
  };

  const handleCancel = () => {
    setEditMode(false);
  };

  const mcpServers = servers;

  // Common header presets for quick insertion
  const headerPresets = [
    {
      label: 'Authorization (Bearer ${MCP_AUTH_TOKENS})',
      key: 'Authorization',
      value: 'Bearer ${MCP_AUTH_TOKENS}',
    },
    {
      label: 'Authorization (Bearer ${MCP_AUTH_TOKEN})',
      key: 'Authorization',
      value: 'Bearer ${MCP_AUTH_TOKEN}',
    },
    { label: 'X-User-ID ({{LIBRECHAT_USER_ID}})', key: 'X-User-ID', value: '{{LIBRECHAT_USER_ID}}' },
    { label: 'X-User-Email ({{LIBRECHAT_USER_EMAIL}})', key: 'X-User-Email', value: '{{LIBRECHAT_USER_EMAIL}}' },
    { label: 'X-User-Role ({{LIBRECHAT_USER_ROLE}})', key: 'X-User-Role', value: '{{LIBRECHAT_USER_ROLE}}' },
  ];

  const applyHeaderPreset = (rowIndex: number, presetIndex: number) => {
    const preset = headerPresets[presetIndex];
    if (!preset) return;
    setHeadersList((prev) =>
      prev.map((row, i) => (i === rowIndex ? { key: preset.key, value: preset.value } : row)),
    );
  };

  return !isAdmin ? null : (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{localize('com_ui_mcp_servers')}</h3>
        {!editMode ? (
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() => setEditMode(true)}
          >
            <Edit className="h-4 w-4" />
            {localize('com_ui_edit')}
          </Button>
        ) : (
          <div className="flex gap-2">
              <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={async () => {
                try {
                  await adminApi.reloadMCP();
                  await dataService.getMCPConnectionStatus();
                  if (typeof (window as any).queryClient?.invalidateQueries === 'function') {
                    (window as any).queryClient.invalidateQueries({ queryKey: ['startupConfig'] });
                  }
                  } catch (err) {
                    console.warn('[Admin MCP] Reload all failed', err);
                  }
              }}
            >
              <RefreshCw className="h-4 w-4" />
              {localize('com_ui_refresh')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={handleCancel}
            >
              <X className="h-4 w-4" />
              {localize('com_ui_cancel')}
            </Button>
            <Button
              size="sm"
              variant="submit"
              className="gap-1"
              onClick={handleSave}
            >
              <Save className="h-4 w-4" />
              {localize('com_ui_save')}
            </Button>
          </div>
        )}
      </div>

      {/* Create MCP Server (basic) */}
      <div className="mb-6 rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="mb-2 flex items-center gap-2">
          <Plus className="h-4 w-4" />
          <h4 className="font-medium">{localize('com_ui_add_mcp_server')}</h4>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            placeholder={localize('com_ui_name') + ' (' + localize('com_ui_unique') + ')'}
            value={newName}
            onChange={(e: any) => setNewName(e.target.value)}
          />
          <select
            className="rounded-md border border-gray-500 bg-white px-2 py-2 text-base text-black shadow-sm focus:border-blue-500 focus:outline-none dark:bg-gray-800 dark:text-gray-100"
            value={newType}
            onChange={(e) => setNewType(e.target.value as any)}
          >
            <option value="websocket">{localize('com_ui_websocket')}</option>
            <option value="sse">{localize('com_ui_sse')}</option>
            {/* Display friendly label while keeping canonical value */}
            <option value="streamable-http">{localize('com_ui_http_streamable')}</option>
            <option value="stdio">{localize('com_ui_stdio')}</option>
          </select>
          {newType === 'stdio' ? (
            <>
              <Input placeholder={localize('com_ui_command_default_npx')} value={newCommand} onChange={(e: any) => setNewCommand(e.target.value)} />
              <Input placeholder={localize('com_ui_args_comma_separated')} value={newArgs} onChange={(e: any) => setNewArgs(e.target.value)} />
              {/* stdio env rows */}
              <div className="md:col-span-2">
                <div className="mb-2 font-medium">{localize('com_ui_env')}</div>
                <div className="space-y-2">
                  {envRows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <div className="col-span-5">
                        <Input placeholder={localize('com_ui_key')} value={row.key} onChange={(e: any) => updateEnvRow(idx, 'key', e.target.value)} />
                      </div>
                      <div className="col-span-6">
                        <Input placeholder={localize('com_ui_value')} value={row.value} onChange={(e: any) => updateEnvRow(idx, 'value', e.target.value)} />
                      </div>
                      <div className="col-span-1 flex items-center justify-end">
                        <Button size="sm" variant="destructive" onClick={() => removeEnvRow(idx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2">
                  <Button size="sm" variant="outline" className="gap-1" onClick={addEnvRow}>
                    <Plus className="h-4 w-4" /> {localize('com_ui_add_env')}
                  </Button>
                </div>
              </div>
              <div>
              <select className="rounded-md border border-gray-500 bg-white px-2 py-2 text-sm text-black shadow-sm focus:border-blue-500 focus:outline-none dark:bg-gray-800 dark:text-gray-100" value={stderrMode} onChange={(e) => setStderrMode(e.target.value as any)}>
                  <option value="">{localize('com_ui_stderr_default_inherit')}</option>
                  <option value="inherit">{localize('com_ui_stderr_inherit')}</option>
                  <option value="pipe">{localize('com_ui_stderr_pipe')}</option>
                  <option value="ignore">{localize('com_ui_stderr_ignore')}</option>
                </select>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Input
                className="flex-1"
                placeholder={localize('com_ui_url')}
                value={newUrl}
                onChange={(e: any) => setNewUrl(e.target.value)}
              />
              <select
                className="rounded-md border border-gray-500 bg-white px-2 py-2 text-base text-black shadow-sm focus:border-blue-500 focus:outline-none dark:bg-gray-800 dark:text-gray-100"
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) return;
                  setNewUrl((u) => `${u}${v}`);
                  e.currentTarget.selectedIndex = 0;
                }}
              >
                <option value="">{localize('com_ui_insert')}</option>
                {urlPresets.map((p, i) => (
                  <option key={i} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Input
            placeholder={localize('com_ui_timeout_ms')}
            value={timeoutMs}
            onChange={(e: any) => setTimeoutMs(e.target.value)}
          />
          <Input
            placeholder={localize('com_ui_init_timeout_ms')}
            value={initTimeoutMs}
            onChange={(e: any) => setInitTimeoutMs(e.target.value)}
          />
          <Input
            placeholder={localize('com_ui_icon_path_optional')}
            value={iconPath}
            onChange={(e: any) => setIconPath(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <span>{localize('com_ui_show_in_chat_menu')}</span>
            <Switch checked={newChatMenu} onCheckedChange={setNewChatMenu} />
          </div>
          <div className="flex items-center justify-between">
            <span>{localize('com_ui_initialize_at_startup')}</span>
            <Switch checked={newStartup} onCheckedChange={setNewStartup} />
          </div>
          {/* serverInstructions selector */}
          <div className="md:col-span-2">
            <div className="mb-1 font-medium">{localize('com_ui_server_instructions')}</div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
              <select
                className="rounded-md border border-gray-500 bg-white px-2 py-2 text-base text-black shadow-sm focus:border-blue-500 focus:outline-none dark:bg-gray-800 dark:text-gray-100"
                value={instructionsMode}
                onChange={(e) => setInstructionsMode(e.target.value as any)}
              >
                <option value="none">{localize('com_ui_none')}</option>
                <option value="server">{localize('com_ui_use_server_instructions')}</option>
                <option value="custom">{localize('com_ui_custom_instructions')}</option>
              </select>
              {instructionsMode === 'custom' && (
                <div className="md:col-span-2">
                  <Textarea
                    className="h-24"
                    placeholder={localize('com_ui_mcp_server_instructions_placeholder')}
                    value={instructionsText}
                    onChange={(e: any) => setInstructionsText(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* OAuth pre-config (for remote transports) */}
          {newType !== 'stdio' && (
            <div className="md:col-span-2">
                <div className="mb-1 flex items-center justify-between">
                <div className="font-medium">{localize('com_ui_oauth_optional')}</div>
                <Button size="sm" variant="outline" onClick={() => setOauthExpanded((o) => !o)}>
                  {oauthExpanded ? 'Hide' : 'Configure'}
                </Button>
              </div>
              {oauthExpanded && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <Input
                    placeholder={localize('com_ui_auth_url')}
                    value={authorizationUrl}
                    onChange={(e: any) => setAuthorizationUrl(e.target.value)}
                  />
                  <Input
                    placeholder={localize('com_ui_token_url')}
                    value={tokenUrl}
                    onChange={(e: any) => setTokenUrl(e.target.value)}
                  />
                  <Input
                    placeholder={localize('com_ui_client_id')}
                    value={clientId}
                    onChange={(e: any) => setClientId(e.target.value)}
                  />
                  <Input
                    placeholder={localize('com_ui_client_secret')}
                    value={clientSecret}
                    onChange={(e: any) => setClientSecret(e.target.value)}
                  />
                  <Input
                    placeholder={localize('com_ui_scope_space_separated')}
                    value={scope}
                    onChange={(e: any) => setScope(e.target.value)}
                  />
                  <Input
                    placeholder={localize('com_ui_redirect_uri')}
                    value={redirectUri}
                    onChange={(e: any) => setRedirectUri(e.target.value)}
                  />
                  <select
                    className="rounded-md border border-gray-500 bg-white px-2 py-2 text-base text-black shadow-sm focus:border-blue-500 focus:outline-none dark:bg-gray-800 dark:text-gray-100"
                    value={tokenExchangeMethod}
                    onChange={(e) => setTokenExchangeMethod(e.target.value as any)}
                  >
                    <option value="default_post">
                      {localize('com_ui_default_post_request')}
                    </option>
                    <option value="basic_auth_header">
                      {localize('com_ui_basic_auth_header')}
                    </option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* customUserVars builder */}
          <div className="md:col-span-2">
            <div className="mb-2 font-medium">{localize('com_ui_custom_uservars')}</div>
            <div className="space-y-2">
              {customVars.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <div className="col-span-3">
                    <Input
                      placeholder={localize('com_ui_key_example')}
                      value={row.key}
                      onChange={(e: any) => updateCustomVar(idx, 'key', e.target.value)}
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      placeholder={localize('com_ui_title')}
                      value={row.title}
                      onChange={(e: any) => updateCustomVar(idx, 'title', e.target.value)}
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      placeholder={localize('com_ui_description_html_allowed')}
                      value={row.description}
                      onChange={(e: any) => updateCustomVar(idx, 'description', e.target.value)}
                    />
                  </div>
                  <div className="col-span-1 flex items-center justify-end">
                    <Button size="sm" variant="destructive" onClick={() => removeCustomVar(idx)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2">
              <Button size="sm" variant="outline" className="gap-1" onClick={addCustomVar}>
                <Plus className="h-4 w-4" /> {localize('com_ui_add_variable')}
              </Button>
            </div>
          </div>
        </div>
        {newType !== 'stdio' && newType !== 'websocket' && (
            <div className="mt-4">
            <div className="mb-2 font-medium">{localize('com_ui_headers')}</div>
            <div className="space-y-2">
              {headersList.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <div className="col-span-5 flex gap-2">
                    <select
                    className="min-w-[11rem] rounded-md border border-gray-500 bg-white text-black dark:bg-gray-800 dark:text-gray-100 px-2 py-2 text-sm shadow-sm focus:outline-none focus:border-blue-500"
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === '') return;
                        applyHeaderPreset(idx, Number(v));
                        e.currentTarget.selectedIndex = 0;
                      }}
                    >
                      <option value="">{localize('com_ui_preset_ellipsis')}</option>
                      {headerPresets.map((p, i) => (
                        <option key={i} value={i}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                     <Input
                       className="flex-1"
                       placeholder={localize('com_ui_header_name_example')}
                       value={row.key}
                       onChange={(e: any) => updateHeaderRow(idx, 'key', e.target.value)}
                     />
                  </div>
                  <div className="col-span-6">
                     <Input
                       placeholder={localize('com_ui_header_value_example')}
                       value={row.value}
                       onChange={(e: any) => updateHeaderRow(idx, 'value', e.target.value)}
                     />
                  </div>
                  <div className="col-span-1 flex items-center justify-end">
                    <Button size="sm" variant="destructive" onClick={() => removeHeaderRow(idx)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2">
              <Button size="sm" variant="outline" className="gap-1" onClick={addHeaderRow}>
                <Plus className="h-4 w-4" /> {localize('com_ui_add_header')}
              </Button>
            </div>
          </div>
        )}
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" onClick={handleCreateServer} disabled={!newName}>
            <Save className="h-4 w-4" />
            {localize('com_ui_save')}
          </Button>
        </div>
      </div>

      {/* Advanced JSON editor */}
        <div className="mb-6 rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="mb-2 font-medium">{localize('com_ui_advanced_json')}</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input placeholder={localize('com_ui_server_name')} value={advancedName} onChange={(e: any) => setAdvancedName(e.target.value)} />
          <div />
        </div>
          <Textarea
            className="mt-2 h-40"
            placeholder={'{\n  "type": "streamable-http",\n  "url": "https://.../mcp",\n  "chatMenu": true,\n  "startup": true\n}'}
            value={advancedJson}
            onChange={(e: any) => setAdvancedJson(e.target.value)}
          />
        <div className="mt-3 flex gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={handleCreateAdvanced} disabled={!advancedName}>
                {localize('com_ui_create')}
              </Button>
          <Button size="sm" variant="submit" onClick={handleUpdateAdvanced} disabled={!advancedName}>
            {localize('com_ui_update')}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border-light">
        <table className="w-full">
          <thead className="bg-surface-tertiary">
            <tr>
              <th className="p-2 text-left">{localize('com_ui_name')}</th>
              <th className="p-2 text-left">{localize('com_ui_description')}</th>
              <th className="p-2 text-left">{localize('com_ui_type')}</th>
              <th className="p-2 text-center">{localize('com_ui_enabled')}</th>
              <th className="p-2 text-center">{localize('com_ui_oauth')}</th>
              <th className="p-2 text-left">{localize('com_ui_actions')}</th>
            </tr>
          </thead>
          <tbody>
            {mcpServers.map((server) => (
              <tr key={server.id} className="border-t border-border-light">
                <td className="p-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-500" />
                    {server.name}
                  </div>
                </td>
                <td className="p-2 max-w-xs truncate">{server.description}</td>
                <td className="p-2">{server.type === 'streamable-http' || server.type === 'http' ? localize('com_ui_http_streamable') : server.type}</td>
                <td className="p-2 text-center">
                  <Switch
                    checked={enabled[server.name] ?? server.enabled}
                    onCheckedChange={(v) => setEnabled((e) => ({ ...e, [server.name]: v }))}
                    disabled={!editMode}
                    className="mx-auto"
                  />
                </td>
                <td className="p-2 text-center">
              {server.oauthRequired ? (
                <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                  {localize('com_ui_required')}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                  {localize('com_ui_no')}
                </span>
              )}
                </td>
                <td className="p-2">
                  <div className="flex gap-2">
                    {server.oauthRequired && (
                      <Button size="sm" variant="outline" className="gap-1" disabled={!server.enabled}>
                        <ExternalLink className="h-4 w-4" />
                        OAuth
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      onClick={async () => {
                        try {
                          await adminApi.reinitializeMCPServer(server.name);
                          await dataService.getMCPConnectionStatus();
                        } catch (err) {
                          console.warn('[Admin MCP] Reinit failed', err);
                        }
                      }}
                    >
                      <RefreshCw className="h-4 w-4" />
                      {localize('com_ui_reinitialize')}
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => beginEdit(server.name)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleDeleteServer(server.name)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editName && (
        <div className="mt-6 rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="mb-2 font-medium">Edit MCP: {editName}</div>
          <Textarea
            className="mt-2 h-40"
            placeholder={'{\n  "type": "streamable-http",\n  "url": "https://.../mcp"\n}'}
            value={editJson}
            onChange={(e: any) => setEditJson(e.target.value)}
          />
          <div className="mt-3 flex gap-2 justify-end">
            <Button size="sm" variant="outline" onClick={() => { setEditName(''); setEditJson(''); }}>
              Cancel
            </Button>
            <Button size="sm" variant="submit" onClick={saveEdit} disabled={!editName}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MCPPage;
