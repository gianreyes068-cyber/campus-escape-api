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
    const session = {
      session_id: 5,
      join_code: '123456',
      status: 'waiting',
    };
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

  test('currentQuestion starts the timer and does not return the answer key', async () => {
    const startedAt = new Date('2026-11-29T04:00:00.000Z');

    sequelize.query
      .mockResolvedValueOnce([
        { session_id: 5, question_set_id: 3, status: 'playing' },
      ])
      .mockResolvedValueOnce([
        {
          player_id: 8,
          current_question_id: null,
          question_started_at: null,
        },
      ])
      .mockResolvedValueOnce([
        {
          question_id: 11,
          question_text: 'Which campus is this game about?',
          question_type: 'multiple_choice',
          difficulty_level: 1,
          time_limit_sec: 20,
        },
      ])
      .mockResolvedValueOnce([{ question_started_at: startedAt }])
      .mockResolvedValueOnce([
        { choice_index: 0, choice_text: 'Bulan Campus' },
        { choice_index: 1, choice_text: 'Main Campus' },
      ]);

    const result = await service.currentQuestion('123456', { user_id: 2 });

    expect(result).toMatchObject({
      completed: false,
      question: {
        question_id: 11,
        difficulty_level: 1,
        time_limit_sec: 20,
        started_at: startedAt,
      },
      choices: [
        { choice_index: 0, choice_text: 'Bulan Campus' },
        { choice_index: 1, choice_text: 'Main Campus' },
      ],
    });
    expect(result.question).not.toHaveProperty('correct_index');

    const startedTimerQuery = sequelize.query.mock.calls.find(([sql]) =>
      sql.includes('question_started_at = NOW()')
    );
    expect(startedTimerQuery).toBeDefined();
  });

  test('currentQuestion keeps the existing timer when the same question is requested again', async () => {
    const startedAt = new Date('2026-11-29T04:00:00.000Z');

    sequelize.query
      .mockResolvedValueOnce([
        { session_id: 5, question_set_id: 3, status: 'playing' },
      ])
      .mockResolvedValueOnce([
        {
          player_id: 8,
          current_question_id: 11,
          question_started_at: startedAt,
        },
      ])
      .mockResolvedValueOnce([
        {
          question_id: 11,
          question_text: 'Which campus is this game about?',
          question_type: 'multiple_choice',
          difficulty_level: 1,
          time_limit_sec: 20,
        },
      ])
      .mockResolvedValueOnce([
        { choice_index: 0, choice_text: 'Bulan Campus' },
      ]);

    const result = await service.currentQuestion('123456', { user_id: 2 });

    expect(result.question.started_at).toEqual(startedAt);

    const restartedTimer = sequelize.query.mock.calls.some(([sql]) =>
      sql.includes('question_started_at = NOW()')
    );
    expect(restartedTimer).toBe(false);
  });

  test('answer uses server-measured elapsed time to award points and clears the active question', async () => {
    const startedAt = new Date('2026-11-29T04:00:00.000Z');

    sequelize.query
      .mockResolvedValueOnce([
        { session_id: 5, question_set_id: 3, status: 'playing' },
      ])
      .mockResolvedValueOnce([
        {
          player_id: 8,
          score: 0,
          current_stage: 'campus',
          current_question_id: 11,
          question_started_at: startedAt,
        },
      ])
      .mockResolvedValueOnce([
        {
          question_id: 11,
          correct_index: 1,
          difficulty_level: 1,
          time_limit_sec: 20,
        },
      ])
      .mockResolvedValueOnce([{ choice_index: 1 }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ elapsed_ms: 10_000 }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ total: 2 }])
      .mockResolvedValueOnce([{ count: 1 }])
      .mockResolvedValueOnce([{ score: 50, current_stage: 'ict' }]);

    const result = await service.answer('123456', 11, 1, { user_id: 2 });

    expect(result).toMatchObject({
      question_id: 11,
      correct: true,
      points_awarded: 50,
      elapsed_ms: 10_000,
      score: 50,
      current_stage: 'ict',
      completed: false,
    });

    const answerInsert = sequelize.query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO answers')
    );
    expect(answerInsert[0]).toContain('clock_timestamp()');

    const clearActiveQuestion = sequelize.query.mock.calls.find(([sql]) =>
      sql.includes('current_question_id = NULL')
    );
    expect(clearActiveQuestion).toBeDefined();
  });

  test('answer rejects a question that is not the player’s current question', async () => {
    sequelize.query
      .mockResolvedValueOnce([
        { session_id: 5, question_set_id: 3, status: 'playing' },
      ])
      .mockResolvedValueOnce([
        {
          player_id: 8,
          score: 0,
          current_stage: 'campus',
          current_question_id: 12,
          question_started_at: new Date('2026-11-29T04:00:00.000Z'),
        },
      ])
      .mockResolvedValueOnce([
        {
          question_id: 11,
          correct_index: 1,
          difficulty_level: 1,
          time_limit_sec: 20,
        },
      ])
      .mockResolvedValueOnce([{ choice_index: 1 }])
      .mockResolvedValueOnce([]);

    await expect(
      service.answer('123456', 11, 1, { user_id: 2 })
    ).rejects.toMatchObject({
      status: 409,
      code: 'QUESTION_NOT_CURRENT',
    });

    const answerInsert = sequelize.query.mock.calls.some(([sql]) =>
      sql.includes('INSERT INTO answers')
    );
    expect(answerInsert).toBe(false);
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