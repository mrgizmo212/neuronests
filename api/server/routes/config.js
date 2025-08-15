const express = require('express');
const { isEnabled } = require('@librechat/api');
const { logger } = require('@librechat/data-schemas');
const { CacheKeys, defaultSocialLogins, Constants } = require('librechat-data-provider');
const { getCustomConfig } = require('~/server/services/Config/getCustomConfig');
const initializeMCPs = require('~/server/services/initializeMCPs');
const { z } = require('zod');
const { requireJwtAuth, checkAdmin } = require('~/server/middleware');
const getLogStores = require('~/cache/getLogStores');
const { getLdapConfig } = require('~/server/services/Config/ldap');
const { getProjectByName } = require('~/models/Project');
const { getMCPManager } = require('~/config');

const router = express.Router();
const {
  loadOverrides,
  saveOverrides,
  getMergedStartup,
} = require('~/server/services/Config/overrides');
const { configSchema } = require('librechat-data-provider');
const { mergeConfigWithOverrides } = require('~/server/services/Config/overrides');
/** Normalize config keys (server names) to safe, consistent format */
const normalizeKey = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-');
const emailLoginEnabled =
  process.env.ALLOW_EMAIL_LOGIN === undefined || isEnabled(process.env.ALLOW_EMAIL_LOGIN);
const passwordResetEnabled = isEnabled(process.env.ALLOW_PASSWORD_RESET);

const sharedLinksEnabled =
  process.env.ALLOW_SHARED_LINKS === undefined || isEnabled(process.env.ALLOW_SHARED_LINKS);

const publicSharedLinksEnabled =
  sharedLinksEnabled &&
  (process.env.ALLOW_SHARED_LINKS_PUBLIC === undefined ||
    isEnabled(process.env.ALLOW_SHARED_LINKS_PUBLIC));

router.get('/', async function (req, res) {
  const cache = getLogStores(CacheKeys.CONFIG_STORE);

  const cachedStartupConfig = await cache.get(CacheKeys.STARTUP_CONFIG);
  if (cachedStartupConfig) {
    return res.send(cachedStartupConfig);
  }

  const isBirthday = () => {
    const today = new Date();
    return today.getMonth() === 1 && today.getDate() === 11;
  };

  const instanceProject = await getProjectByName(Constants.GLOBAL_PROJECT_NAME, '_id');

  const ldap = getLdapConfig();

  try {
    const isOpenIdEnabled =
      !!process.env.OPENID_CLIENT_ID &&
      !!process.env.OPENID_CLIENT_SECRET &&
      !!process.env.OPENID_ISSUER &&
      !!process.env.OPENID_SESSION_SECRET;

    const isSamlEnabled =
      !!process.env.SAML_ENTRY_POINT &&
      !!process.env.SAML_ISSUER &&
      !!process.env.SAML_CERT &&
      !!process.env.SAML_SESSION_SECRET;

    /** @type {TStartupConfig} */
    const payload = {
      appTitle: process.env.APP_TITLE || 'LibreChat',
      socialLogins: req.app.locals.socialLogins ?? defaultSocialLogins,
      discordLoginEnabled: !!process.env.DISCORD_CLIENT_ID && !!process.env.DISCORD_CLIENT_SECRET,
      facebookLoginEnabled:
        !!process.env.FACEBOOK_CLIENT_ID && !!process.env.FACEBOOK_CLIENT_SECRET,
      githubLoginEnabled: !!process.env.GITHUB_CLIENT_ID && !!process.env.GITHUB_CLIENT_SECRET,
      googleLoginEnabled: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
      appleLoginEnabled:
        !!process.env.APPLE_CLIENT_ID &&
        !!process.env.APPLE_TEAM_ID &&
        !!process.env.APPLE_KEY_ID &&
        !!process.env.APPLE_PRIVATE_KEY_PATH,
      openidLoginEnabled: isOpenIdEnabled,
      openidLabel: process.env.OPENID_BUTTON_LABEL || 'Continue with OpenID',
      openidImageUrl: process.env.OPENID_IMAGE_URL,
      openidAutoRedirect: isEnabled(process.env.OPENID_AUTO_REDIRECT),
      samlLoginEnabled: !isOpenIdEnabled && isSamlEnabled,
      samlLabel: process.env.SAML_BUTTON_LABEL,
      samlImageUrl: process.env.SAML_IMAGE_URL,
      serverDomain: process.env.DOMAIN_SERVER || 'http://localhost:3080',
      emailLoginEnabled,
      registrationEnabled: !ldap?.enabled && isEnabled(process.env.ALLOW_REGISTRATION),
      socialLoginEnabled: isEnabled(process.env.ALLOW_SOCIAL_LOGIN),
      emailEnabled:
        (!!process.env.EMAIL_SERVICE || !!process.env.EMAIL_HOST) &&
        !!process.env.EMAIL_USERNAME &&
        !!process.env.EMAIL_PASSWORD &&
        !!process.env.EMAIL_FROM,
      passwordResetEnabled,
      showBirthdayIcon:
        isBirthday() ||
        isEnabled(process.env.SHOW_BIRTHDAY_ICON) ||
        process.env.SHOW_BIRTHDAY_ICON === '',
      helpAndFaqURL: process.env.HELP_AND_FAQ_URL || 'https://librechat.ai',
      interface: req.app.locals.interfaceConfig,
      turnstile: req.app.locals.turnstileConfig,
      memory: req.app.locals.memory,
      modelSpecs: req.app.locals.modelSpecs,
      balance: req.app.locals.balance,
      sharedLinksEnabled,
      publicSharedLinksEnabled,
      analyticsGtmId: process.env.ANALYTICS_GTM_ID,
      instanceProjectId: instanceProject._id.toString(),
      bundlerURL: process.env.SANDPACK_BUNDLER_URL,
      staticBundlerURL: process.env.SANDPACK_STATIC_BUNDLER_URL,
    };

    payload.mcpServers = {};
    const config = await getCustomConfig();
    const overrides = (await cache.get(CacheKeys.STARTUP_CONFIG))?.mcpOverrides ?? {};
    const enabledOverrides = overrides.enabled ?? {};
    if (config?.mcpServers != null) {
      const mcpManager = getMCPManager();
      const oauthServers = mcpManager.getOAuthServers();

      for (const serverName in config.mcpServers) {
        const serverConfig = config.mcpServers[serverName];
        payload.mcpServers[serverName] = {
          customUserVars: serverConfig?.customUserVars || {},
          chatMenu: serverConfig?.chatMenu,
          isOAuth: oauthServers.has(serverName),
          startup: serverConfig?.startup,
          enabled: enabledOverrides[serverName] ?? true,
        };
      }
    }

    /** @type {TCustomConfig['webSearch']} */
    const webSearchConfig = req.app.locals.webSearch;
    if (
      webSearchConfig != null &&
      (webSearchConfig.searchProvider ||
        webSearchConfig.scraperType ||
        webSearchConfig.rerankerType)
    ) {
      payload.webSearch = {};
    }

    if (webSearchConfig?.searchProvider) {
      payload.webSearch.searchProvider = webSearchConfig.searchProvider;
    }
    if (webSearchConfig?.scraperType) {
      payload.webSearch.scraperType = webSearchConfig.scraperType;
    }
    if (webSearchConfig?.rerankerType) {
      payload.webSearch.rerankerType = webSearchConfig.rerankerType;
    }

    if (ldap) {
      payload.ldap = ldap;
    }

    if (typeof process.env.CUSTOM_FOOTER === 'string') {
      payload.customFooter = process.env.CUSTOM_FOOTER;
    }

    const dbOverrides = await loadOverrides();
    const merged = getMergedStartup(payload, dbOverrides);
    await cache.set(CacheKeys.STARTUP_CONFIG, merged);
    return res.status(200).send(merged);
  } catch (err) {
    logger.error('Error in startup config', err);
    return res.status(500).send({ error: err.message });
  }
});

// Admin: PATCH /api/config/balance
// Validates and persists balance configuration, returning updated balance
router.patch('/balance', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z
      .object({
        enabled: z.boolean().optional(),
        startBalance: z.number().int().min(0).optional(),
      })
      .strict();

    const patch = schema.parse(req.body);

    // Load existing custom config (if any) and merge balance
    // Load current config from file/cache
    // Load current config from file/cache
    const currentConfig = (await getCustomConfig()) || {};
    const nextConfig = {
      ...currentConfig,
      balance: { ...(currentConfig.balance || {}), ...patch },
    };

    // Update runtime app.locals for immediate effect
    req.app.locals.balance = nextConfig.balance;

    // Cache updated startup config payload under STARTUP_CONFIG for fast reads
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    const cachedStartupConfig = await stores.get(CacheKeys.STARTUP_CONFIG);
    if (cachedStartupConfig) {
      await stores.set(CacheKeys.STARTUP_CONFIG, {
        ...cachedStartupConfig,
        balance: nextConfig.balance,
      });
    }

    return res.json(nextConfig.balance);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/balance] Failed to update balance', error);
    return res.status(500).json({ error: 'Failed to update balance' });
  }
});

/**
 * Admin: PATCH /api/config/memory
 * Validate and persist memory configuration overlay
 */
const AppService = require('~/server/services/AppService');

router.patch('/memory', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ memory: z.any() }).strict();
    const patch = schema.parse(req.body);

    // Build candidate config and validate
    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const candidate = mergeConfigWithOverrides(yaml, { ...currentOverrides, memory: patch.memory });
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res.status(400).json({ error: 'Invalid memory config', details: check.error.errors });
    }

    await saveOverrides({ memory: patch.memory });

    // Recompute app.locals (interface/memory dependent flags) and clear cache
    await AppService(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ memory: check.data.memory });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/memory] Failed to update memory', error);
    return res.status(500).json({ error: 'Failed to update memory' });
  }
});

/**
 * Admin: PATCH /api/config/endpoints
 * Deep-merge partial endpoints config overlay (known endpoints and custom list)
 */
router.patch('/endpoints', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ endpoints: z.record(z.any()) }).strict();
    const patch = schema.parse(req.body);

    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const candidate = mergeConfigWithOverrides(yaml, {
      ...currentOverrides,
      endpoints: patch.endpoints,
    });
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid endpoints config', details: check.error.errors });
    }

    await saveOverrides({ endpoints: patch.endpoints });

    // Recompute app.locals and invalidate startup cache
    await AppService(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/endpoints] Failed to update endpoints', error);
    return res.status(500).json({ error: 'Failed to update endpoints' });
  }
});

/**
 * Admin: POST /api/config/mcp/server
 * Add a new MCP server config by name
 */
router.post('/mcp/server', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ name: z.string(), server: z.record(z.any()) }).strict();
    const { name, server } = schema.parse(req.body);
    const norm = normalizeKey(name);

    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const nextOverrides = {
      ...currentOverrides,
      mcpServers: { ...(currentOverrides.mcpServers || {}), [norm]: server },
    };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid MCP server config', details: check.error.errors });
    }

    await saveOverrides({ mcpServers: nextOverrides.mcpServers });

    // Update runtime locals and reinitialize MCP servers
    req.app.locals.mcpConfig = check.data.mcpServers || null;
    await initializeMCPs(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true, name: norm });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[POST /api/config/mcp/server] Failed to add MCP server', error);
    return res.status(500).json({ error: 'Failed to add MCP server' });
  }
});

/**
 * Admin: PATCH /api/config/mcp/server/:name
 * Update MCP server config by name (partial)
 */
router.patch('/mcp/server/:name', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ patch: z.record(z.any()) }).strict();
    const { patch } = schema.parse(req.body);
    const name = normalizeKey(req.params.name);

    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const existing = (currentOverrides.mcpServers || {})[name] || {};
    const nextOverrides = {
      ...currentOverrides,
      mcpServers: { ...(currentOverrides.mcpServers || {}), [name]: { ...existing, ...patch } },
    };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid MCP server update', details: check.error.errors });
    }

    await saveOverrides({ mcpServers: nextOverrides.mcpServers });
    req.app.locals.mcpConfig = check.data.mcpServers || null;
    await initializeMCPs(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true, name });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/mcp/server/:name] Failed to update MCP server', error);
    return res.status(500).json({ error: 'Failed to update MCP server' });
  }
});

/**
 * Admin: DELETE /api/config/mcp/server/:name
 * Remove MCP server config by name
 */
router.delete('/mcp/server/:name', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const name = normalizeKey(req.params.name);
    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const nextMcpServers = { ...(currentOverrides.mcpServers || {}) };
    delete nextMcpServers[name];
    const nextOverrides = { ...currentOverrides, mcpServers: nextMcpServers };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid MCP servers after delete', details: check.error.errors });
    }

    await saveOverrides({ mcpServers: nextMcpServers });
    req.app.locals.mcpConfig = check.data.mcpServers || null;
    await initializeMCPs(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true, name });
  } catch (error) {
    logger.error('[DELETE /api/config/mcp/server/:name] Failed to delete MCP server', error);
    return res.status(500).json({ error: 'Failed to delete MCP server' });
  }
});

/**
 * Admin: POST /api/config/mcp/reload
 * Re-initialize MCP servers based on current merged config
 */
router.post('/mcp/reload', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    await initializeMCPs(req.app);
    return res.json({ success: true });
  } catch (error) {
    logger.error('[POST /api/config/mcp/reload] Failed to reload MCP servers', error);
    return res.status(500).json({ error: 'Failed to reload MCP servers' });
  }
});

/**
 * Admin: POST /api/config/endpoints/custom
 * Add a custom endpoint entry (by unique name)
 */
router.post('/endpoints/custom', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ endpoint: z.record(z.any()) }).strict();
    const { endpoint } = schema.parse(req.body);

    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const existing = currentOverrides.endpoints?.custom || [];
    const nextCustom = Array.isArray(existing)
      ? [...existing.filter((e) => e?.name !== endpoint?.name), endpoint]
      : [endpoint];
    const nextOverrides = {
      ...currentOverrides,
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid custom endpoint', details: check.error.errors });
    }
    await saveOverrides({
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    });
    await AppService(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[POST /api/config/endpoints/custom] Failed to add custom endpoint', error);
    return res.status(500).json({ error: 'Failed to add custom endpoint' });
  }
});

/**
 * Admin: PATCH /api/config/endpoints/custom/:name
 * Update a custom endpoint entry by name (partial)
 */
router.patch('/endpoints/custom/:name', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z.object({ patch: z.record(z.any()) }).strict();
    const { patch } = schema.parse(req.body);
    const name = req.params.name;

    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const existing = currentOverrides.endpoints?.custom || [];
    const nextCustom = (Array.isArray(existing) ? existing : []).map((e) =>
      e?.name === name ? { ...e, ...patch } : e,
    );
    const nextOverrides = {
      ...currentOverrides,
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid custom endpoint update', details: check.error.errors });
    }
    await saveOverrides({
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    });
    await AppService(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error(
      '[PATCH /api/config/endpoints/custom/:name] Failed to update custom endpoint',
      error,
    );
    return res.status(500).json({ error: 'Failed to update custom endpoint' });
  }
});

/**
 * Admin: DELETE /api/config/endpoints/custom/:name
 */
router.delete('/endpoints/custom/:name', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const name = req.params.name;
    const yaml = await getCustomConfig();
    const currentOverrides = await loadOverrides();
    const existing = currentOverrides.endpoints?.custom || [];
    const nextCustom = (Array.isArray(existing) ? existing : []).filter((e) => e?.name !== name);
    const nextOverrides = {
      ...currentOverrides,
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    };
    const candidate = mergeConfigWithOverrides(yaml, nextOverrides);
    const check = configSchema.strict().safeParse(candidate);
    if (!check.success) {
      return res
        .status(400)
        .json({ error: 'Invalid custom endpoints after delete', details: check.error.errors });
    }
    await saveOverrides({
      endpoints: { ...(currentOverrides.endpoints || {}), custom: nextCustom },
    });
    await AppService(req.app);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    await stores.delete(CacheKeys.STARTUP_CONFIG);
    return res.json({ success: true });
  } catch (error) {
    logger.error(
      '[DELETE /api/config/endpoints/custom/:name] Failed to delete custom endpoint',
      error,
    );
    return res.status(500).json({ error: 'Failed to delete custom endpoint' });
  }
});

/**
 * Admin: PATCH /api/config/interface
 * Updates interface toggles at runtime and caches updated startup config
 */
router.patch('/interface', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z
      .object({
        // Deterministic agent defaults (hints)
        defaultAgentId: z.string().optional(),
        defaultAgentByRole: z.record(z.string()).optional(),
        endpointsMenu: z.boolean().optional(),
        modelSelect: z.boolean().optional(),
        parameters: z.boolean().optional(),
        presets: z.boolean().optional(),
        privacyPolicy: z
          .object({ externalUrl: z.string().optional(), openNewTab: z.boolean().optional() })
          .optional(),
        termsOfService: z
          .object({
            externalUrl: z.string().optional(),
            openNewTab: z.boolean().optional(),
            modalAcceptance: z.boolean().optional(),
            modalTitle: z.string().optional(),
            modalContent: z.union([z.string(), z.array(z.string())]).optional(),
          })
          .optional(),
      })
      .strict();

    const patch = schema.parse(req.body);

    // Update runtime app.locals
    req.app.locals.interfaceConfig = {
      ...(req.app.locals.interfaceConfig || {}),
      ...patch,
    };

    // Cache updated startup config payload for fast reads
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    const cachedStartupConfig = await stores.get(CacheKeys.STARTUP_CONFIG);
    if (cachedStartupConfig) {
      const nextStartup = {
        ...cachedStartupConfig,
        interface: { ...(cachedStartupConfig.interface || {}), ...patch },
      };
      await stores.set(CacheKeys.STARTUP_CONFIG, nextStartup);
      await saveOverrides({ interface: patch });
      return res.json(nextStartup.interface);
    }

    await saveOverrides({ interface: patch });
    return res.json(req.app.locals.interfaceConfig);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/interface] Failed to update interface config', error);
    return res.status(500).json({ error: 'Failed to update interface config' });
  }
});

/**
 * Admin: PATCH /api/config/mcp
 * Stores MCP enablement overrides per server in the startup cache
 */
router.patch('/mcp', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z
      .object({
        enabled: z.record(z.boolean()).optional(),
      })
      .strict();

    const patch = schema.parse(req.body);

    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    const cachedStartupConfig = (await stores.get(CacheKeys.STARTUP_CONFIG)) || {};
    const nextOverrides = {
      ...(cachedStartupConfig.mcpOverrides || {}),
      enabled: { ...(cachedStartupConfig.mcpOverrides?.enabled || {}), ...(patch.enabled || {}) },
    };

    const nextStartup = { ...cachedStartupConfig, mcpOverrides: nextOverrides };
    await stores.set(CacheKeys.STARTUP_CONFIG, nextStartup);
    await saveOverrides({ mcpOverrides: { enabled: patch.enabled || {} } });
    // Attempt live re-init if mcpConfig exists
    try {
      if (req.app.locals.mcpConfig) {
        await initializeMCPs(req.app);
      }
    } catch (_err) {
      // non-fatal
    }
    return res.json({ mcpOverrides: nextOverrides });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/mcp] Failed to update MCP overrides', error);
    return res.status(500).json({ error: 'Failed to update MCP overrides' });
  }
});

// Admin: PATCH /api/config/model-specs
router.patch('/model-specs', requireJwtAuth, checkAdmin, async (req, res) => {
  try {
    const schema = z
      .object({
        enabled: z.record(z.boolean()),
      })
      .strict();
    const patch = schema.parse(req.body);
    const stores = getLogStores(CacheKeys.CONFIG_STORE);
    const cachedStartupConfig = (await stores.get(CacheKeys.STARTUP_CONFIG)) || {};
    const nextStartup = {
      ...cachedStartupConfig,
      modelSpecs: {
        ...(cachedStartupConfig.modelSpecs || {}),
        overrides: {
          ...(cachedStartupConfig.modelSpecs?.overrides || {}),
          enabled: patch.enabled,
        },
      },
    };
    await stores.set(CacheKeys.STARTUP_CONFIG, nextStartup);
    await saveOverrides({ modelSpecsOverrides: { enabled: patch.enabled } });
    return res.json({ overrides: nextStartup.modelSpecs.overrides });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    logger.error('[PATCH /api/config/model-specs] Failed to update model specs', error);
    return res.status(500).json({ error: 'Failed to update model specs' });
  }
});

module.exports = router;
