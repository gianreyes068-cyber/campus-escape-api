jest.mock('../../src/repositories/user.repository', () => ({
  create: jest.fn(),
  findForLogin: jest.fn(),
}));

jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));

jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');

describe('auth service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('registration always creates a PLAYER and does not return the password hash', async () => {
    const savedUser = {
      user_id: 7,
      school_id: '1234-5678',
      full_name: 'Test Player',
      email: 'player@example.test',
      role: 'PLAYER',
      password_hash: 'hashed-password',
    };

    password.hash.mockResolvedValue('hashed-password');
    userRepository.create.mockResolvedValue(savedUser);

    const result = await authService.register({
      school_id: '1234-5678',
      full_name: 'Test Player',
      email: 'player@example.test',
      password: 'Example123',
      role: 'ADMIN',
    });

    expect(userRepository.create).toHaveBeenCalledWith({
      school_id: '1234-5678',
      full_name: 'Test Player',
      email: 'player@example.test',
      password_hash: 'hashed-password',
      role: 'PLAYER',
    });
    expect(result.user.role).toBe('PLAYER');
    expect(result.user).not.toHaveProperty('password_hash');
  });

  test('successful login returns a bearer token and public user details', async () => {
    const user = {
      user_id: 7,
      school_id: '1234-5678',
      full_name: 'Test Player',
      email: 'player@example.test',
      role: 'PLAYER',
      password_hash: 'hashed-password',
    };

    userRepository.findForLogin.mockResolvedValue(user);
    password.matches.mockResolvedValue(true);
    token.issue.mockReturnValue('test-token');

    const result = await authService.login({
      school_id: '1234-5678',
      password: 'Example123',
    });

    expect(password.matches).toHaveBeenCalledWith(
      'Example123',
      'hashed-password'
    );
    expect(result.token).toBe('test-token');
    expect(result.token_type).toBe('Bearer');
    expect(result.user).not.toHaveProperty('password_hash');
  });

  test('unknown school ID and wrong password produce the same login error', async () => {
    userRepository.findForLogin.mockResolvedValueOnce(null);
    password.matches.mockResolvedValueOnce(false);

    const unknownAccountError = await authService
      .login({ school_id: '9999-9999', password: 'Wrong123' })
      .catch((error) => error);

    userRepository.findForLogin.mockResolvedValueOnce({
      school_id: '1234-5678',
      password_hash: 'hashed-password',
    });
    password.matches.mockResolvedValueOnce(false);

    const wrongPasswordError = await authService
      .login({ school_id: '1234-5678', password: 'Wrong123' })
      .catch((error) => error);

    expect(unknownAccountError).toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
    expect(wrongPasswordError).toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
    expect(unknownAccountError.message).toBe(wrongPasswordError.message);
  });
});