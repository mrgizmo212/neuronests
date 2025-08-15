const { createAuditLog } = require('~/models');

const logAdminAction = async (req, action, resource, resourceId, details = {}, reason = null) => {
  try {
    await createAuditLog({
      userId: resourceId || req.user.id,
      actorId: req.user.id,
      role: req.user.role,
      action,
      resource,
      resourceId,
      reason,
      details,
    });
  } catch (error) {
    console.error('Failed to log audit action:', error);
  }
};

module.exports = { logAdminAction };
