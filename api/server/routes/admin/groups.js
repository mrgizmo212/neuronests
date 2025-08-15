const express = require('express');
const { z } = require('zod');
const { Group, User } = require('~/db/models');
const AppSettings = require('~/db/AppSettings');

const router = express.Router();

const groupSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  requiresApproval: z.boolean().optional(),
  permissions: z.record(z.any()).optional(),
  limits: z.object({ agentMaxCreate: z.number().optional(), monthlyTokenCap: z.number().optional() }).optional(),
  allowedEndpoints: z.record(z.boolean()).optional(),
  allowedModels: z.record(z.boolean()).optional(),
  allowedAgents: z.array(z.string()).optional(),
});

router.get('/', async (_req, res) => {
  try {
    const groups = await Group.find({}).lean();
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list groups' });
  }
});

router.post('/', async (req, res) => {
  try {
    const data = groupSchema.parse(req.body);
    const group = await Group.create(data);
    res.json(group);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to create group' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const data = groupSchema.partial().parse(req.body);
    const updated = await Group.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    res.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to update group' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await Group.findByIdAndDelete(id);
    // Remove deleted group from users
    await User.updateMany({ groups: id }, { $pull: { groups: id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

// Manage membership
router.post('/:id/users', async (req, res) => {
  try {
    const id = req.params.id;
    const schema = z.object({ add: z.array(z.string()).optional(), remove: z.array(z.string()).optional() }).strict();
    const { add = [], remove = [] } = schema.parse(req.body);
    if (add.length > 0) {
      await User.updateMany({ _id: { $in: add } }, { $addToSet: { groups: id } });
    }
    if (remove.length > 0) {
      await User.updateMany({ _id: { $in: remove } }, { $pull: { groups: id } });
    }
    res.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to update membership' });
  }
});

router.patch('/settings/registration', async (req, res) => {
  try {
    const schema = z.object({ requireApproval: z.boolean().optional(), defaultGroupId: z.string().optional() }).strict();
    const { requireApproval, defaultGroupId } = schema.parse(req.body);
    const patch = {};
    if (typeof requireApproval === 'boolean') patch['registration.requireApproval'] = requireApproval;
    if (defaultGroupId) patch['registration.defaultGroupId'] = defaultGroupId;
    await AppSettings.findByIdAndUpdate('app_settings', { $set: patch }, { upsert: true });
    res.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: err.errors });
    }
    res.status(500).json({ error: 'Failed to update registration settings' });
  }
});

module.exports = router;


