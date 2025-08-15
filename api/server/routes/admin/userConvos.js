const express = require('express');
const { getConvosByCursor, deleteConvos } = require('~/models/Conversation');

const router = express.Router();

router.get('/:userId/convos', async (req, res) => {
  try {
    const { userId } = req.params;
    const { cursor, limit } = req.query;

    const result = await getConvosByCursor(userId, { cursor, limit });
    res.json(result);
  } catch (error) {
    console.error('Error getting user conversations:', error);
    res.status(500).json({ error: 'Failed to get conversations' });
  }
});

router.delete('/:userId/convos', async (req, res) => {
  try {
    const { userId } = req.params;
    const { conversationIds } = req.body;

    if (!Array.isArray(conversationIds)) {
      return res.status(400).json({ error: 'conversationIds must be an array' });
    }

    const result = await deleteConvos(userId, {
      conversationId: { $in: conversationIds },
    });

    res.json(result);
  } catch (error) {
    console.error('Error deleting user conversations:', error);
    res.status(500).json({ error: 'Failed to delete conversations' });
  }
});

module.exports = router;
