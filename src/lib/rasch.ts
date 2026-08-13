/**
 * Rasch (1-Parameter Logistic) Item Response Theory model.
 *
 * P(correct | theta, b) = exp(theta - b) / (1 + exp(theta - b))
 *
 * Given a vector of item difficulties (b_i) and a 0/1 response vector,
 * we estimate the test-taker's ability (theta) using Maximum Likelihood
 * Estimation via Newton-Raphson iteration.
 */

export type ItemResponse = {
  difficulty: number; // b_i, typically in range [-3, 3]
  correct: 0 | 1;
};

const MAX_ITERATIONS = 50;
const CONVERGENCE_THRESHOLD = 0.0001;

function probabilityCorrect(theta: number, difficulty: number): number {
  const exponent = theta - difficulty;
  // Guard against overflow for extreme theta values
  if (exponent > 30) return 1;
  if (exponent < -30) return 0;
  const e = Math.exp(exponent);
  return e / (1 + e);
}

/**
 * Estimate theta (ability) using Newton-Raphson MLE.
 * Handles edge cases: all-correct / all-incorrect responses are clamped
 * to avoid infinite theta (a common Rasch estimation pitfall).
 */
export function estimateTheta(responses: ItemResponse[]): number {
  if (responses.length === 0) return 0;

  const totalCorrect = responses.reduce((sum, r) => sum + r.correct, 0);

  // Perfect or zero scores: clamp using an extreme-score correction
  // (add a fractional pseudo-item) instead of allowing theta -> +/-Infinity.
  if (totalCorrect === responses.length || totalCorrect === 0) {
    const nudged = [...responses];
    const avgDifficulty =
      responses.reduce((s, r) => s + r.difficulty, 0) / responses.length;
    nudged.push({
      difficulty: avgDifficulty,
      correct: totalCorrect === 0 ? 1 : 0,
    });
    return clampTheta(newtonRaphson(nudged));
  }

  return clampTheta(newtonRaphson(responses));
}

function newtonRaphson(responses: ItemResponse[]): number {
  let theta = 0; // starting estimate

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    let firstDerivative = 0; // score function
    let secondDerivative = 0; // information function (negative)

    for (const r of responses) {
      const p = probabilityCorrect(theta, r.difficulty);
      firstDerivative += r.correct - p;
      secondDerivative += p * (1 - p);
    }

    if (secondDerivative === 0) break;

    const delta = firstDerivative / secondDerivative;
    theta += delta;

    if (Math.abs(delta) < CONVERGENCE_THRESHOLD) break;
  }

  return theta;
}

function clampTheta(theta: number): number {
  return Math.max(-4, Math.min(4, theta));
}

/**
 * Converts a Rasch theta estimate into an approximate IELTS band score
 * (0.0 - 9.0 scale, rounded to nearest 0.5).
 *
 * This is a linear-ish transform calibrated so that:
 *   theta = -4  -> band 0
 *   theta =  0  -> band ~6.5 (average ability across a balanced test)
 *   theta = +4  -> band 9.0
 */
export function thetaToBandScore(theta: number): number {
  const minTheta = -4;
  const maxTheta = 4;
  const minBand = 0;
  const maxBand = 9;

  const clamped = Math.max(minTheta, Math.min(maxTheta, theta));
  const raw =
    minBand + ((clamped - minTheta) / (maxTheta - minTheta)) * (maxBand - minBand);

  // Round to nearest 0.5, IELTS style
  return Math.round(raw * 2) / 2;
}

/**
 * Convenience helper: given raw answers + an answer key + item difficulties,
 * build ItemResponse[], estimate theta, and return both theta and band score.
 */
export function scoreTest(
  userAnswers: Record<string, string>,
  answerKey: Record<string, string>,
  itemDifficulties: Record<string, number>
): { theta: number; bandScore: number; rawScore: number; maxScore: number } {
  const responses: ItemResponse[] = [];
  let rawScore = 0;
  const questionIds = Object.keys(answerKey);

  for (const qid of questionIds) {
    const isCorrect =
      (userAnswers[qid] || "").trim().toLowerCase() ===
      (answerKey[qid] || "").trim().toLowerCase();
    if (isCorrect) rawScore += 1;

    responses.push({
      difficulty: itemDifficulties[qid] ?? 0,
      correct: isCorrect ? 1 : 0,
    });
  }

  const theta = estimateTheta(responses);
  const bandScore = thetaToBandScore(theta);

  return {
    theta: Number(theta.toFixed(3)),
    bandScore,
    rawScore,
    maxScore: questionIds.length,
  };
}
