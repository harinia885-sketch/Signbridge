// ─────────────────────────────────────────────────────────────────────────
// personalSignModel.js
//
// A per-user, instantly-trained gesture classifier using k-Nearest
// Neighbors (k-NN) instead of a deep model like LSTM.
//
// WHY k-NN HERE:
//   - "Training" = just storing labelled landmark vectors. No backprop,
//     no epochs, no wait — the moment a sample is recorded, it's usable.
//   - Works well with very small per-user datasets (5-10 samples/sign),
//     which is realistic for an in-app onboarding flow (no one wants to
//     record hundreds of samples before they can use the app).
//   - Naturally personalises: each user's own hand size/style becomes
//     the reference set, instead of relying on someone else's "average"
//     gesture used to write fixed if/else rules.
//
// Each stored example is a 63-number vector: 21 hand landmarks x (x,y,z),
// wrist-relative and scale-normalised (same scheme as DataCollector.jsx
// and the rule-based classifier, so the two systems can be compared or
// swapped).
// ─────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "signbridge_personal_model_v1";
const K_NEIGHBORS  = 3;          // how many nearest examples to vote with
const MAX_DISTANCE  = 0.55;      // beyond this, treat as "unrecognised" rather than forcing a guess

// ── Persistence ─────────────────────────────────────────────────────────
export function loadPersonalModel() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {}; // { [label]: number[][] }
  } catch {
    return {};
  }
}

export function savePersonalModel(model) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(model));
  } catch (err) {
    console.error("Failed to save personal sign model:", err);
  }
}

export function addTrainingExample(model, label, vector) {
  const next = { ...model };
  next[label] = [...(next[label] || []), vector];
  savePersonalModel(next);
  return next;
}

export function removeLastExample(model, label) {
  const next = { ...model };
  if (next[label]?.length) {
    next[label] = next[label].slice(0, -1);
    savePersonalModel(next);
  }
  return next;
}

export function clearPersonalModel() {
  savePersonalModel({});
  return {};
}

export function getSampleCounts(model) {
  const counts = {};
  Object.entries(model).forEach(([label, examples]) => {
    counts[label] = examples.length;
  });
  return counts;
}

export function getTotalSamples(model) {
  return Object.values(model).reduce((sum, examples) => sum + examples.length, 0);
}

// ── Landmark normalisation (must match DataCollector.jsx exactly, or
//    stored examples and live inference vectors won't be comparable) ────
export function normaliseLandmarks(landmarks) {
  if (!landmarks || landmarks.length < 21) return new Array(63).fill(0);
  const wrist = landmarks[0];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  landmarks.forEach(({ x, y }) => {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  });
  const scale = Math.hypot(maxX - minX, maxY - minY) || 1;
  return landmarks.flatMap(({ x, y, z }) => [
    (x - wrist.x) / scale,
    (y - wrist.y) / scale,
    (z - (wrist.z ?? 0)) / scale,
  ]);
}

// ── Distance metric ───────────────────────────────────────────────────
function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

// ── k-NN classification ───────────────────────────────────────────────
// Returns { sign, confidence } or null if no model data / no close match.
//
// "Confidence" here is derived from how tightly the k nearest neighbors
// agree and how close they are, not a probability from a trained
// network — it's an honest approximation appropriate for k-NN.
export function classifyWithPersonalModel(model, liveVector) {
  const allExamples = [];
  Object.entries(model).forEach(([label, examples]) => {
    examples.forEach((vec) => {
      allExamples.push({ label, distance: euclideanDistance(vec, liveVector) });
    });
  });

  if (allExamples.length === 0) return null;

  allExamples.sort((a, b) => a.distance - b.distance);
  const nearest = allExamples.slice(0, K_NEIGHBORS);

  if (nearest[0].distance > MAX_DISTANCE) return null; // too far from anything known

  // Majority vote among the k nearest
  const votes = {};
  nearest.forEach(({ label }) => { votes[label] = (votes[label] || 0) + 1; });
  const [winningLabel, voteCount] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];

  // Confidence: vote agreement scaled by closeness of the best match
  const closeness   = Math.max(0, 1 - nearest[0].distance / MAX_DISTANCE);
  const agreement   = voteCount / K_NEIGHBORS;
  const confidence  = Math.min(0.99, 0.5 * closeness + 0.5 * agreement);

  return { sign: winningLabel, confidence };
}