const userRepository = require('../repositories/user.repository');
const { toPublicUser } = require('./auth.service');
const { notFound, conflict } = require('../errors/app-error');

async function list() {
  const users = await userRepository.findAll();
  return users.map(toPublicUser);
}

async function changeRole(id, role, actor) {
  if (Number(id) === Number(actor.user_id)) {
    throw conflict(
      'CANNOT_CHANGE_OWN_ROLE',
      'An administrator cannot change their own role.'
    );
  }

  const user = await userRepository.findById(id);
  if (!user) {
    throw notFound('USER_NOT_FOUND', `No account has user ID ${id}.`);
  }

  const updatedUser = await userRepository.update(user, { role });
  return toPublicUser(updatedUser);
}

module.exports = { list, changeRole };
