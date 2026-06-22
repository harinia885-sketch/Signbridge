// ---------------------------------------------------------------------------
// modelAccuracy.js
//
// Computes REAL accuracy for the personal k-NN sign model, as opposed
// to the per-gesture "confidence" score shown live in SignPanel (which
// only measures how close ONE live gesture is to training data, not how
// well the model performs overall).
//
// Method: Leave-One-Out Cross-Validation (LOOCV) -- the standard way to
// evaluate a k-NN model honestly when you don't have a separate test
// set. For every single recorded sample:
//   1. Temporarily remove it from the training data
//   2. Ask the model to classify it using everything else
//   3. Check if the prediction matches the sample's real label
//   4. Put it back, move to the next sample
//
// Accuracy = (samples correctly predicted) / (total samples)
//
// This is the honest way to answer "how good is this model actually?" --
// it tests the model against data it temporarily doesn't get to see,
// rather than just measuring closeness on live input.
// ---------------------------------------------------------------------------

const K_NEIGHBORS = 3;

function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// Classify one vector using k-NN against a given set of labelled
// examples (NOT including the sample being tested).
function classifyAgainst(examples, liveVector) {
  if (!examples.length) return null;

  const distances = examples.map(({ label, vector }) => ({
    label,
    distance: euclideanDistance(vector, liveVector),
  }));
  distances.sort((a, b) => a.distance - b.distance);

  const nearest = distances.slice(0, K_NEIGHBORS);
  const votes = {};
  nearest.forEach(({ label }) => { votes[label] = (votes[label] || 0) + 1; });

  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Runs Leave-One-Out Cross-Validation across the entire personal model.
 *
 * @param {Object} model - { [label]: number[][] } from personalSignModel.js
 * @returns {{
 *   overallAccuracy: number,
 *   perSignAccuracy: Object,
 *   totalSamples: number,
 *   correctPredictions: number,
 *   confusions: Array<{ actual, predictedAs, count }>,
 *   insufficientData: boolean
 * }}
 */
export function computeModelAccuracy(model) {
  const allExamples = [];
  Object.entries(model).forEach(([label, vectors]) => {
    vectors.forEach((vector) => allExamples.push({ label, vector }));
  });

  if (allExamples.length < 2) {
    return {
      overallAccuracy: 0,
      perSignAccuracy: {},
      totalSamples: allExamples.length,
      correctPredictions: 0,
      confusions: [],
      insufficientData: true,
    };
  }

  let correct = 0;
  const perSignTotals  = {};
  const perSignCorrect = {};
  const confusionCounts = {};

  allExamples.forEach((testSample, testIdx) => {
    const trainingSet = allExamples.filter((_, i) => i !== testIdx);
    const predicted = classifyAgainst(trainingSet, testSample.vector);

    perSignTotals[testSample.label] = (perSignTotals[testSample.label] || 0) + 1;

    if (predicted === testSample.label) {
      correct++;
      perSignCorrect[testSample.label] = (perSignCorrect[testSample.label] || 0) + 1;
    } else if (predicted) {
      const key = `${testSample.label}->${predicted}`;
      confusionCounts[key] = (confusionCounts[key] || 0) + 1;
    }
  });

  const perSignAccuracy = {};
  Object.keys(perSignTotals).forEach((label) => {
    perSignAccuracy[label] = (perSignCorrect[label] || 0) / perSignTotals[label];
  });

  const confusions = Object.entries(confusionCounts)
    .map(([key, count]) => {
      const [actual, predictedAs] = key.split('->');
      return { actual, predictedAs, count };
    })
    .sort((a, b) => b.count - a.count);

  return {
    overallAccuracy: correct / allExamples.length,
    perSignAccuracy,
    totalSamples: allExamples.length,
    correctPredictions: correct,
    confusions,
    insufficientData: false,
  };
}