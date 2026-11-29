const { pointsFor } = require('../../src/services/scoring');

describe('pointsFor', () => {
  const question = {
    difficulty_level: 1,
    time_limit_sec: 20,
  };

  test('awards full points for an immediate correct answer', () => {
    expect(pointsFor(question, true, 0)).toBe(100);
  });

  test('awards half points at the halfway mark', () => {
    expect(pointsFor(question, true, 10_000)).toBe(50);
  });

  test('awards zero points at the time limit', () => {
    expect(pointsFor(question, true, 20_000)).toBe(0);
  });

  test('awards zero points after the time limit', () => {
    expect(pointsFor(question, true, 20_001)).toBe(0);
  });

  test('awards zero points for an incorrect answer', () => {
    expect(pointsFor(question, false, 0)).toBe(0);
  });

  test('gives a harder question a higher maximum score', () => {
    const harderQuestion = {
      difficulty_level: 4,
      time_limit_sec: 20,
    };

    expect(pointsFor(harderQuestion, true, 0)).toBe(400);
  });
});