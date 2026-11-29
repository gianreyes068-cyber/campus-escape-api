// Builds the Express app. Does NOT start listening - server.js does that.
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// Render runs behind a proxy, so Express needs to trust that proxy.
app.set('trust proxy', 1);

// Add common security headers.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Allow browser requests only from origins listed in CORS_ORIGINS.
// Requests with no Origin header, such as Postman or server-to-server calls, are allowed.
app.use(
  cors({
    origin: (origin, done) =>
      done(null, !origin || env.corsOrigins.includes(origin)),
  })
);

// Middleware runs in this order for every request.
if (env.nodeEnv !== 'test') app.use(morgan('dev'));
app.use(express.json());

// Serve uploaded cover files from the project's uploads folder.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Hub Contract: every API endpoint lives under /api/v1.
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;