jest.mock('../../src/services/session.service', () => ({
  getByCode: jest.fn(),
}));

jest.mock('../../src/repositories/session-player.repository', () => ({
  findSeat: jest.fn(),
  create: jest.fn(),
}));

jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn(),
    query: jest.fn(),
  },
}));

const sessionService = require('../../src/services/session.service');
const repository = require('../../src/repositories/session-player.repository');
const { sequelize } = require('../../src/models');
const service = require('../../src/services/session-player.service');

describe('session-player service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sequelize.transaction.mockImplementation((work) =>
      work({ transaction: 'test' })
    );
  });

  test('join creates a seat for a new player in a waiting session', async () => {
    const session = { session_id: 5, join_code: '123456', status: 'waiting' };
    const player = { player_id: 8, nickname: 'Gian' };

    sessionService.getByCode.mockResolvedValue(session);
    repository.findSeat.mockResolvedValue(null);
    repository.create.mockResolvedValue(player);

    const result = await service.join('123456', 'Gian', { user_id: 2 });

    expect(repository.create).toHaveBeenCalledWith({
      session_id: 5,
      user_id: 2,
      nickname: 'Gian',
    });
    expect(result).toEqual({ session, player, created: true });
  });

  test('join returns the existing seat when the account already joined', async () => {
    const session = { session_id: 5, status: 'playing' };
    const existingSeat = { player_id: 8, nickname: 'FirstName' };

    sessionService.getByCode.mockResolvedValue(session);
    repository.findSeat.mockResolvedValue(existingSeat);

    const result = await service.join('123456', 'DifferentName', {
      user_id: 2,
    });

    expect(result).toEqual({
      session,
      player: existingSeat,
      created: false,
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  test('join rejects a new player after the session starts', async () => {
    sessionService.getByCode.mockResolvedValue({
      session_id: 5,
      status: 'playing',
    });
    repository.findSeat.mockResolvedValue(null);

    await expect(
      service.join('123456', 'Gian', { user_id: 2 })
    ).rejects.toMatchObject({
      status: 409,
      code: 'SESSION_NOT_JOINABLE',
    });

    expect(repository.create).not.toHaveBeenCalled();
  });

  test('answer refuses a caller who has not joined before recording an answer', async () => {
    sequelize.query
      .mockResolvedValueOnce([
        { session_id: 5, question_set_id: 3, status: 'playing' },
      ])
      .mockResolvedValueOnce([]);

    await expect(
      service.answer('123456', 10, 0, { user_id: 99 })
    ).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });

    expect(sequelize.query).toHaveBeenCalledTimes(2);

    const insertedAnswer = sequelize.query.mock.calls.some(([sql]) =>
      sql.includes('INSERT INTO answers')
    );
    expect(insertedAnswer).toBe(false);
  });
});