jest.mock('../../src/services/session.service', () => ({
  getByCode: jest.fn(),
}));

jest.mock('../../src/repositories/session-player.repository', () => ({
  findSeat: jest.fn(),
  create: jest.fn(),
  findLeaderboard: jest.fn(),
}));

jest.mock('../../src/models', () => ({
  sequelize: {
    transaction: jest.fn(),
    query: jest.fn(),
  },
}));

const sessionService = require('../../src/services/session.service');
const repository = require('../../src/repositories/session-player.repository');
const service = require('../../src/services/session-player.service');

describe('session-player leaderboard service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns ranked players for the requested session', async () => {
    sessionService.getByCode.mockResolvedValue({
      session_id: 10,
      join_code: '123456',
      status: 'playing',
    });

    repository.findLeaderboard.mockResolvedValue([
      {
        player_rank: 1,
        nickname: 'Aster',
        score: 100,
        current_stage: 'gate',
        completed: true,
      },
      {
        player_rank: 1,
        nickname: 'Basil',
        score: 100,
        current_stage: 'ict',
        completed: false,
      },
      {
        player_rank: 3,
        nickname: 'Cora',
        score: 50,
        current_stage: 'computer_lab',
        completed: false,
      },
    ]);

    const result = await service.leaderboard('123456');

    expect(repository.findLeaderboard).toHaveBeenCalledWith(10);
    expect(result).toEqual({
      join_code: '123456',
      status: 'playing',
      players: [
        {
          rank: 1,
          nickname: 'Aster',
          score: 100,
          current_stage: 'gate',
          completed: true,
        },
        {
          rank: 1,
          nickname: 'Basil',
          score: 100,
          current_stage: 'ict',
          completed: false,
        },
        {
          rank: 3,
          nickname: 'Cora',
          score: 50,
          current_stage: 'computer_lab',
          completed: false,
        },
      ],
    });
  });
});