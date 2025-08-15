const mongoose = require('mongoose');
const { createModels } = require('@librechat/data-schemas');
const { connectDb } = require('./connect');
const indexSync = require('./indexSync');

// Create models once; skip if already compiled to avoid OverwriteModelError
if (!mongoose.models || !mongoose.models.User) {
  try {
    createModels(mongoose);
  } catch (_e) {
    // ignore if already created
  }
}

module.exports = { connectDb, indexSync };
