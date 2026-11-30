const { matchedData } = require('express-validator');
const service = require('../services/user.service');

async function list(req, res) {
  const users = await service.list();
  res.status(200).json({ users });
}

async function changeRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { role } = matchedData(req, { locations: ['body'] });
  const user = await service.changeRole(id, role, req.user);
  res.status(200).json({ user });
}

module.exports = { list, changeRole };
