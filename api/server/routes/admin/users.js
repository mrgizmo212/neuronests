const { z } = require('zod');
const express = require('express');
const { User } = require('~/db/models');
const { getLogStores } = require('~/cache');
const { ViolationTypes } = require('librechat-data-provider');
const { deleteAllUserSessions } = require('~/models');
const {
  deleteMessages,
  deleteUserKey,
  deletePresets,
  deleteConvos,
  deleteUserPluginAuth,
  deleteUserById,
  deleteAllSharedLinks,
  deleteFiles,
  deleteToolCalls,
} = require('~/models');
const { Transaction, Balance } = require('~/db/models');
const { processDeleteRequest } = require('~/server/services/Files/process');
const { updateUserBalance } = require('~/models/balanceMethods');
const { createAuditLog } = require('~/models');

const router = express.Router();

const balanceUpdateSchema = z.object({
  tokenCredits: z.number().min(0).optional(),
  autoRefillEnabled: z.boolean().optional(),
  refillIntervalValue: z.number().min(1).optional(),
  refillIntervalUnit: z.enum(['seconds', 'minutes', 'hours', 'days', 'weeks', 'months']).optional(),
  refillAmount: z.number().min(0).optional(),
});

const userOverridesSchema = z.object({
  agentMaxCreate: z.number().min(0).optional(),
  monthlyTokenCap: z.number().min(0).optional(),
});

router.get('/', async (req, res) => {
  try {
    const { query, cursor, limit = 20 } = req.query;
    const limitNum = Math.min(parseInt(limit) || 20, 100);

    let filter = {};
    if (query) {
      filter = {
        $or: [
          { email: { $regex: query, $options: 'i' } },
          { username: { $regex: query, $options: 'i' } },
        ],
      };
    }

    if (cursor) {
      filter.createdAt = { $lt: new Date(cursor) };
    }

    const rawUsers = await User.find(filter)
      .sort({ createdAt: -1 })
      .limit(limitNum + 1)
      .select('_id email username role createdAt emailVerified approvalStatus groups')
      .lean();

    const users = rawUsers.map((u) => {
      const { _id, ...rest } = u;
      return { id: _id?.toString?.() ?? String(_id), ...rest };
    });

    const hasMore = users.length > limitNum;
    if (hasMore) {
      users.pop();
    }

    const banStore = getLogStores(ViolationTypes.BAN);
    const usersWithBanStatus = await Promise.all(
      users.map(async (user) => {
        const banData = await banStore.get(user.id);
        const banned = banData && (!banData.expiresAt || new Date(banData.expiresAt) > new Date());
        return { ...user, banned: !!banned };
      }),
    );

    const nextCursor = hasMore ? rawUsers[rawUsers.length - 1].createdAt.toISOString() : null;

    res.json({
      users: usersWithBanStatus,
      nextCursor,
    });
  } catch (error) {
    console.error('Error listing users:', error);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('id email username role emailVerified createdAt')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const banStore = getLogStores(ViolationTypes.BAN);
    const banData = await banStore.get(userId);
    const banned = banData && (!banData.expiresAt || new Date(banData.expiresAt) > new Date());

    res.json({ ...user, banned: !!banned });
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

router.post('/:userId/ban', async (req, res) => {
  try {
    const { userId } = req.params;
    const { durationMs, forever, reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const ttl = forever ? 0 : Math.max(0, Number(durationMs || 0));
    const expiresAt = forever ? null : new Date(Date.now() + ttl);

    const banData = {
      type: 'ADMIN',
      user_id: userId,
      duration: ttl,
      expiresAt,
      reason: reason || 'Banned by admin',
    };

    const banStore = getLogStores(ViolationTypes.BAN);
    await banStore.set(userId, banData, ttl);

    await deleteAllUserSessions({ userId });
    res.clearCookie('refreshToken');

    await createAuditLog({
      userId,
      actorId: req.user.id,
      role: req.user.role,
      action: 'user_banned',
      resource: 'user',
      resourceId: userId,
      reason: reason || 'Banned by admin',
      details: { duration: ttl, forever },
    });

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Error banning user:', error);
    res.status(500).json({ error: 'Failed to ban user' });
  }
});

router.delete('/:userId/ban', async (req, res) => {
  try {
    const { userId } = req.params;

    const banStore = getLogStores(ViolationTypes.BAN);
    await banStore.delete(userId);

    await createAuditLog({
      userId,
      actorId: req.user.id,
      role: req.user.role,
      action: 'user_unbanned',
      resource: 'user',
      resourceId: userId,
    });

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Error unbanning user:', error);
    res.status(500).json({ error: 'Failed to unban user' });
  }
});

router.delete('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await deleteMessages({ user: userId });
    await deleteAllUserSessions({ userId });
    await Transaction.deleteMany({ user: userId });
    await deleteUserKey({ userId, all: true });
    await Balance.deleteMany({ user: userId });
    await deletePresets(userId);
    await deleteConvos(userId);
    await deleteUserPluginAuth(userId, null, true);
    await deleteAllSharedLinks(userId);
    await deleteFiles(null, userId);
    await deleteToolCalls(userId);

    await processDeleteRequest({ userId });

    await deleteUserById(userId);

    await createAuditLog({
      userId,
      actorId: req.user.id,
      role: req.user.role,
      action: 'user_deleted',
      resource: 'user',
      resourceId: userId,
      details: { email: user.email },
    });

    res.json({ message: 'User deleted' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

router.patch('/:userId/balance', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const validatedData = balanceUpdateSchema.parse(req.body);

    const updatedBalance = await updateUserBalance(userId, validatedData);

    await createAuditLog({
      userId,
      actorId: req.user.id,
      role: req.user.role,
      action: 'balance_updated',
      resource: 'user',
      resourceId: userId,
      details: validatedData,
    });

    res.json(updatedBalance);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Balance update validation error:', error.errors);
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    console.error('Error updating user balance:', error);
    res.status(500).json({ error: 'Failed to update user balance' });
  }
});

router.get('/:userId/policy', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('overrides')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.overrides || {});
  } catch (error) {
    console.error('Error getting user policy:', error);
    res.status(500).json({ error: 'Failed to get user policy' });
  }
});

router.patch('/:userId/policy', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const validatedData = userOverridesSchema.parse(req.body);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: { overrides: validatedData } },
      { new: true, select: 'overrides' }
    );

    await createAuditLog({
      userId,
      actorId: req.user.id,
      role: req.user.role,
      action: 'user_policy_updated',
      resource: 'user',
      resourceId: userId,
      details: validatedData,
    });

    res.json(updatedUser.overrides);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('User policy validation error:', error.errors);
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    console.error('Error updating user policy:', error);
    res.status(500).json({ error: 'Failed to update user policy' });
  }
});

// Bulk approve/reject users
router.post('/approve', async (req, res) => {
  try {
    const schema = z
      .object({ userIds: z.array(z.string()).min(1).max(500), action: z.enum(['approve', 'reject']) })
      .strict();
    const { userIds, action } = schema.parse(req.body);

    const filter = { _id: { $in: userIds } };
    const update =
      action === 'approve'
        ? { approvalStatus: 'approved', approvedAt: new Date(), approvedBy: req.user.id }
        : { approvalStatus: 'rejected', approvedAt: undefined, approvedBy: undefined };

    const result = await User.updateMany(filter, { $set: update });

    await createAuditLog({
      userId: req.user.id,
      actorId: req.user.id,
      role: req.user.role,
      action: action === 'approve' ? 'users_bulk_approved' : 'users_bulk_rejected',
      resource: 'user',
      details: { count: result.modifiedCount },
    });

    res.json({ updated: result.modifiedCount });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    console.error('Error bulk updating user approvals:', error);
    res.status(500).json({ error: 'Failed to update users' });
  }
});

module.exports = router;
