/**
 * Role-based access control middleware.
 * Returns 403 Forbidden if req.user.role is not among the allowed roles.
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: insufficient permissions',
    });
  }

  return next();
};

module.exports = authorize;
