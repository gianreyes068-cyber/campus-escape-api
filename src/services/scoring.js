const POINTS_PER_DIFFICULTY_LEVEL = 100;

function pointsFor(question, isCorrect, elapsedMs) {
  const difficulty = Number(question?.difficulty_level);
  const timeLimitMs = Number(question?.time_limit_sec) * 1000;
  const elapsed = Number(elapsedMs);

  if (![1, 2, 3, 4].includes(difficulty)) {
    throw new TypeError('question difficulty_level must be between 1 and 4');
  }

  if (!Number.isFinite(timeLimitMs) || timeLimitMs <= 0) {
    throw new TypeError('question time_limit_sec must be a positive number');
  }

  if (!Number.isFinite(elapsed) || elapsed < 0) {
    throw new TypeError('elapsedMs must be a non-negative number');
  }

  if (!isCorrect || elapsed >= timeLimitMs) {
    return 0;
  }

  const maximumPoints = difficulty * POINTS_PER_DIFFICULTY_LEVEL;
  const remainingTime = timeLimitMs - elapsed;

  return Math.floor(maximumPoints * (remainingTime / timeLimitMs));
}

module.exports = { pointsFor };