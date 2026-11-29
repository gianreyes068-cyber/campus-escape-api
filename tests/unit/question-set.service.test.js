jest.mock('../../src/repositories/question-set.repository', () => ({
  findAndCountByOwner: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

const repository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/question-set.service');

describe('question-set service', () => {
  const host = { user_id: 7 };
  const questionSet = {
    question_set_id: 12,
    user_id: 7,
    title: 'Campus Escape',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('list uses default pagination and sorting', async () => {
    repository.findAndCountByOwner.mockResolvedValue({
      rows: [questionSet],
      count: 1,
    });

    const result = await service.list(host);

    expect(repository.findAndCountByOwner).toHaveBeenCalledWith(7, {
      limit: 10,
      offset: 0,
      sort: 'question_set_id',
      order: 'asc',
    });
    expect(result.data).toEqual([questionSet]);
    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      pages: 1,
    });
  });

  test('list converts the requested page into a database offset', async () => {
    repository.findAndCountByOwner.mockResolvedValue({
      rows: [questionSet],
      count: 11,
    });

    const result = await service.list(host, {
      page: 3,
      limit: 5,
      sort: 'title',
      order: 'desc',
    });

    expect(repository.findAndCountByOwner).toHaveBeenCalledWith(7, {
      limit: 5,
      offset: 10,
      sort: 'title',
      order: 'desc',
    });
    expect(result.meta).toEqual({
      page: 3,
      limit: 5,
      total: 11,
      pages: 3,
    });
  });

  test('get returns a question set belonging to the host', async () => {
    repository.findById.mockResolvedValue(questionSet);

    await expect(service.get(12, host)).resolves.toBe(questionSet);
  });

  test('create always assigns the signed-in host as the owner', async () => {
    repository.create.mockResolvedValue(questionSet);

    await service.create(
      { title: 'Campus Escape', user_id: 999 },
      host
    );

    expect(repository.create).toHaveBeenCalledWith({
      title: 'Campus Escape',
      user_id: 7,
    });
  });
});