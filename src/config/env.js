// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const REQUIRED = ['HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS'];
const DB_REQUIRED = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];

const missing = [
  ...REQUIRED,
  ...(process.env.DATABASE_URL ? [] : DB_REQUIRED),
].filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const baseDatabaseName = process.env.DB_NAME;
const databaseName =
  process.env.NODE_ENV === 'test'
    ? `${baseDatabaseName}_test`
    : baseDatabaseName;

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptRounds: 10,
  corsOrigins: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()),
  db: {
    url: process.env.DATABASE_URL,
    ssl: process.env.DB_SSL === 'true',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: databaseName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};