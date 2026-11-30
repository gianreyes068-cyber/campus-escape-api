// Guards a route.
//   requireUser()                 any known account
//   requireUser('HOST', 'ADMIN')  only these roles
const { unauthorized, forbidden } = require('../errors/app-error');

function requireUser(...roles) {
  return function guard(req, res, next) {
    if (!req.user) throw unauthorized();
    // Seed data uses lowercase roles while registered/promoted accounts use
    // uppercase roles. Compare case-insensitively so both account sources work.
    const allowedRoles = roles.map((role) => String(role).toUpperCase());
    const userRole = String(req.user.role).toUpperCase();
    if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
      throw forbidden(`Only these roles may do this: ${roles.join(', ')}.`);
    }
    next();
  };
}

module.exports = requireUser;
