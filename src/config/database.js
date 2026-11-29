// Database settings for the running API and sequelize-cli.
// Local environments use the DB_* values. Production can use DATABASE_URL.
const env = require('./env');

const common = {
  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

const dialectOptions = env.db.ssl
  ? { ssl: { require: true, rejectUnauthorized: false } }
  : {};

const localSettings = {
  ...common,
  ...dialectOptions,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
};

const productionSettings = env.db.url
  ? {
      ...common,
      ...dialectOptions,
      use_env_variable: 'DATABASE_URL',
    }
  : localSettings;

module.exports = {
  development: localSettings,
  test: localSettings,
  production: productionSettings,
};