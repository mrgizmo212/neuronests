/**
 * Middleware to require approved users, while allowing ADMIN to bypass
 */
module.exports = function requireApproved(req, res, next) {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (user.role === 'ADMIN') {
      return next();
    }
    // Default behavior: if no approvalStatus field, treat as approved to preserve current behavior
    if (!user.approvalStatus || user.approvalStatus === 'approved') {
      return next();
    }
    return res.status(403).json({ approvalPending: true, message: 'Your account is pending admin approval' });
  } catch (err) {
    return res.status(500).json({ error: 'Approval check failed' });
  }
};


