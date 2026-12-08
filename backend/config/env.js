const REQUIRED_ENV_VARS = ['MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'PORT', 'CLIENT_URL'];

/**
 * Validates that all required environment variables are present and non-empty.
 * Exits startup with a descriptive error if configuration is missing.
 */
const validateEnv = () => {
  const missing = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key] || String(process.env[key]).trim() === ''
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Check backend/.env against backend/.env.example.`
    );
  }

  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid PORT environment variable: "${process.env.PORT}". Must be a valid TCP port (1-65535).`);
  }
};

module.exports = { validateEnv };
