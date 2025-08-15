const { z } = require('zod');
const express = require('express');
const { requireJwtAuth, checkAdmin } = require('~/server/middleware');
const { getUsageStats, getUsageData, getAuditStats, getAuditData } = require('~/models');

const router = express.Router();

router.use(requireJwtAuth);
router.use(checkAdmin);

const usageQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  groupBy: z.enum(['role', 'user', 'endpoint', 'model', 'agentId']).optional(),
  userId: z.string().optional(),
  role: z.string().optional(),
  endpoint: z.string().optional(),
  model: z.string().optional(),
  agentId: z.string().optional(),
});

const auditQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  type: z.enum(['denial', 'ban', 'config', 'user', 'agent']).optional(),
  userId: z.string().optional(),
  actorId: z.string().optional(),
  action: z.string().optional(),
  resource: z.string().optional(),
});

router.get('/usage/stats', async (req, res) => {
  try {
    const query = usageQuerySchema.parse(req.query);
    const stats = await getUsageStats(query);
    res.json(stats);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    }
    console.error('Error getting usage stats:', error);
    res.status(500).json({ error: 'Failed to get usage stats' });
  }
});

router.get('/usage/data', async (req, res) => {
  try {
    const query = usageQuerySchema.parse(req.query);
    const data = await getUsageData(query);
    res.json(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    }
    console.error('Error getting usage data:', error);
    res.status(500).json({ error: 'Failed to get usage data' });
  }
});

router.get('/audit/stats', async (req, res) => {
  try {
    const query = auditQuerySchema.parse(req.query);
    const stats = await getAuditStats(query);
    res.json(stats);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    }
    console.error('Error getting audit stats:', error);
    res.status(500).json({ error: 'Failed to get audit stats' });
  }
});

router.get('/audit/data', async (req, res) => {
  try {
    const query = auditQuerySchema.parse(req.query);
    const data = await getAuditData(query);
    res.json(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid query parameters', details: error.errors });
    }
    console.error('Error getting audit data:', error);
    res.status(500).json({ error: 'Failed to get audit data' });
  }
});

module.exports = router;
