const { getInvite, getInviteMeta, consumeInviteByToken } = require('~/models/inviteUser');

async function checkInviteUser(req, res, next) {
  const token = req.body.token;

  if (!token || token === 'undefined') {
    next();
    return;
  }

  try {
    let inviteDoc = await getInvite(token, req.body.email);
    if (!inviteDoc || inviteDoc.error === true) {
      // Fallback to token-only (no email binding) metadata
      const meta = await getInviteMeta(token);
      if (!meta || meta.error === true) {
        return res.status(400).json({ message: 'Invalid invite token' });
      }
      // Attach only metadata for downstream
      req.invite = {
        metadata: {
          groupIds: meta.groupIds || [],
          autoApprove: !!meta.autoApprove,
          maxUses: meta.maxUses,
        },
      };
    } else {
      req.invite = inviteDoc;
    }

    // Consume invite (single-use or decrement maxUses)
    await consumeInviteByToken(token);
    next();
  } catch (error) {
    return res.status(429).json({ message: error.message });
  }
}

module.exports = checkInviteUser;
