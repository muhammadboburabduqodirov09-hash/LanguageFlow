const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

function recordImprovement(targetLevel, previousCount) {
  const currentIndex = CEFR_LEVELS.indexOf(targetLevel);
  if (currentIndex === -1) {
    throw new Error("A supported target CEFR level is required.");
  }

  const count = Number.isInteger(previousCount) && previousCount >= 0
    ? previousCount + 1
    : 1;
  const promoted = count >= 3 && currentIndex < CEFR_LEVELS.length - 1;
  return {
    targetLevel: promoted ? CEFR_LEVELS[currentIndex + 1] : targetLevel,
    improvementsAtLevel: promoted ? 0 : Math.min(count, 3),
    levelUpFrom: promoted ? targetLevel : null,
    levelUpTo: promoted ? CEFR_LEVELS[currentIndex + 1] : null
  };
}

module.exports = { CEFR_LEVELS, recordImprovement };
