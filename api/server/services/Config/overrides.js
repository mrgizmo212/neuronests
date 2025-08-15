const AppSettings = require('~/db/AppSettings');

async function loadOverrides() {
  const doc = await AppSettings.findById('app_settings').lean();
  return (
    doc || {
      interface: {},
      mcpOverrides: { enabled: {} },
      modelSpecsOverrides: { enabled: {} },
      mcpServers: {},
      endpoints: {},
      memory: {},
    }
  );
}

async function saveOverrides(patch) {
  const update = {};
  if (patch.interface) update['interface'] = { ...patch.interface };
  if (patch.mcpOverrides?.enabled) update['mcpOverrides.enabled'] = patch.mcpOverrides.enabled;
  if (patch.modelSpecsOverrides?.enabled)
    update['modelSpecsOverrides.enabled'] = patch.modelSpecsOverrides.enabled;
  if (patch.mcpServers) update['mcpServers'] = patch.mcpServers;
  if (patch.endpoints) update['endpoints'] = patch.endpoints;
  if (patch.memory) update['memory'] = patch.memory;
  await AppSettings.findByIdAndUpdate('app_settings', { $set: update }, { upsert: true });
}

function deepMerge(target, source) {
  if (typeof source !== 'object' || source === null) return target;
  const out = Array.isArray(target) ? [...target] : { ...(target || {}) };
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = deepMerge(out[key] || {}, value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

function mergeConfigWithOverrides(config, overrides) {
  const merged = { ...(config || {}) };
  if (overrides?.mcpServers && typeof overrides.mcpServers === 'object') {
    merged.mcpServers = { ...(config?.mcpServers || {}), ...(overrides.mcpServers || {}) };
  }
  if (overrides?.endpoints && typeof overrides.endpoints === 'object') {
    merged.endpoints = deepMerge(config?.endpoints || {}, overrides.endpoints || {});
  }
  if (overrides?.memory && typeof overrides.memory === 'object') {
    merged.memory = overrides.memory;
  }
  return merged;
}

function getMergedStartup(startup, overrides) {
  const merged = { ...startup };
  if (overrides.interface) {
    merged.interface = { ...(startup.interface || {}), ...overrides.interface };
  }
  if (merged.mcpServers && overrides.mcpOverrides?.enabled) {
    const raw = overrides.mcpOverrides.enabled;
    const enabled = raw instanceof Map ? Object.fromEntries(raw) : raw;
    for (const name of Object.keys(merged.mcpServers)) {
      const ov = enabled?.[name];
      if (typeof ov === 'boolean') {
        merged.mcpServers[name].enabled = ov;
      } else if (merged.mcpServers[name].enabled == null) {
        merged.mcpServers[name].enabled = true;
      }
    }
  }
  if (overrides.modelSpecsOverrides?.enabled) {
    merged.modelSpecs = merged.modelSpecs || {};
    merged.modelSpecs.overrides = merged.modelSpecs.overrides || {};
    const raw = overrides.modelSpecsOverrides.enabled;
    merged.modelSpecs.overrides.enabled = raw instanceof Map ? Object.fromEntries(raw) : raw;
  }
  return merged;
}

module.exports = { loadOverrides, saveOverrides, getMergedStartup };

module.exports.mergeConfigWithOverrides = mergeConfigWithOverrides;
