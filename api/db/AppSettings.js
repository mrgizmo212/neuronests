const mongoose = require('mongoose');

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
    registration: {
      requireApproval: { type: Boolean, default: false },
      defaultGroupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    },
    // Admin overlays for YAML parity (additive, schema-flexible)
    mcpServers: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    endpoints: { type: mongoose.Schema.Types.Mixed, default: {} },
    memory: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

module.exports = mongoose.models.AppSettings || mongoose.model('AppSettings', AppSettingsSchema);
