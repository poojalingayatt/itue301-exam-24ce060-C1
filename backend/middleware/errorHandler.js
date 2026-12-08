/**
 * Global centralized error handler middleware.
 * Maps Mongoose/validation/JSON/operational errors to clean JSON responses without leaking internals.
 */
const errorHandler = (err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const message = fields.includes('email')
      ? 'Email is already registered'
      : `Duplicate value for ${fields.join(', ') || 'unique field'}`;

    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'identifier'} format`,
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    });
  }

  if (err.isOperational && err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  console.error('[ERROR]', err);

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

module.exports = errorHandler;
