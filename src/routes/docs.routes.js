// Week 15 API documentation.
// GET /api/v1/openapi.json serves the OpenAPI 3 document.
// GET /api/v1/docs/ serves Swagger UI.
const fs = require('fs');
const path = require('path');
const { Router } = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const pkg = require('../../package.json');

// Load the OpenAPI document when the API starts.
const specPath = path.join(__dirname, '..', 'docs', 'openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));

// Keep the API version in sync with package.json.
spec.info.version = pkg.version;

const router = Router();

router.get('/openapi.json', (req, res) => {
  res.json(spec);
});

router.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(spec, { customSiteTitle: 'Campus Escape API docs' })
);

module.exports = router;