const mongoose = require('mongoose');
const { createModels } = require('@librechat/data-schemas');

// Initialize models only if not already compiled to avoid OverwriteModelError
if (!mongoose.models || !mongoose.models.User) {
  try {
    createModels(mongoose);
  } catch (_e) {
    // noop if already created elsewhere
  }
}

module.exports = mongoose.models;
