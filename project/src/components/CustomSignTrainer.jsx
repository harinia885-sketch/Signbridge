import { useState, useRef, useCallback, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";

const SEQUENCE_LENGTH = 30;
const SAMPLES_NEEDED  = 15;
const MODEL_KEY       = "signbridge_custom_model_v1";
const SIGNS_KEY       = "signbridge_custom_signs_v1";
const FEATURES_PER_HAND = 63;
const MAX_HANDS         = 2;
const TOTAL_FEATURES    = FEATURES_PER_HAND * MAX_HANDS;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src; s.crossOrigin = "anonymous";
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Failed: ${src}`));
    document.head.appendChild(s);
  });
}

async function loadMediaPipe() {
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js");
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js");
  return { Hands: window.Hands, Camera: window.Camera };
}

function normalizeOneHand(landmarks) {
  if (!landmarks || landmarks.length < 21) return new Array(FEATURES_PER_HAND).fill(0);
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

function normalizeLandmarks(multiHandLandmarks, multiHandedness) {
  const slots = [new Array(FEATURES_PER_HAND).fill(0), new Array(FEATURES_PER_HAND).fill(0)];
  if (!multiHandLandmarks?.length) return slots.flat();
  multiHandLandmarks.forEach((lm, i) => {
    const label = multiHandedness?.[i]?.label || (i === 0 ? "Left" : "Right");
    const slotIndex = label === "Left" ? 0 : 1;
    slots[slotIndex] = normalizeOneHand(lm);
  });
  return slots.flat();
}

function loadSavedSigns() {
  try { return JSON.parse(localStorage.getItem(SIGNS_KEY) || "[]"); }
  catch { return []; }
}

function saveSigns(signs) {
  localStorage.setItem(SIGNS_KEY, JSON.stringify(signs));
}

async function trainModel(dataset, labels, onProgress) {
  const xs = [];
  const ys = [];
  labels.forEach((label, idx) => {
    (dataset[label] || []).forEach((seq) => {
      xs.push(seq);
      const one = new Array(labels.length).fill(0);
      one[idx] = 1;
      ys.push(one);
    });
  });

  const xTensor = tf.tensor3d(xs, [xs.length, SEQUENCE_LENGTH, TOTAL_FEATURES]);
  const yTensor = tf.tensor2d(ys, [ys.length, labels.length]);

  const model = tf.sequential();
  model.add(tf.layers.lstm({
    units: 64,
    inputShape: [SEQUENCE_LENGTH, TOTAL_FEATURES],
    returnSequences: false,
    dropout: 0.2,
  }));
  model.add(tf.layers.dense({ units: 32, activation: "relu" }));
  model.add(tf.layers.dropout({ rate: 0.3 }));
  model.add(tf.layers.dense({ units: labels.length, activation: "softmax" }));

  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });

  await model.fit(xTensor, yTensor, {
    epochs: 30,
    batchSize: 8,
    shuffle: true,
    validationSplit: 0.2,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        onProgress(Math.round(((epoch + 1) / 30) * 100), logs.acc, logs.val_acc);
      },
    },
  });

  tf.dispose([xTensor, yTensor]);
  return model;
}

export default function CustomSignTrainer({ onModelReady, onBack }) {
  const videoRef          = useRef(null);
  const canvasRef         = useRef(null);
  const handsRef          = useRef(null);
  const cameraRef         = useRef(null);
  const lastLandmarksRef  = useRef([]);
  const lastHandednessRef = useRef([]);
  const recordingBuf      = useRef([]);

  const [signs,          setSigns]          = useState(loadSavedSigns);
  const [newSignName,    setNewSignName]     = useState("");
  const [newSignMeaning, setNewSignMeaning] = useState("");
  const [selectedIdx,    setSelectedIdx]    = useState(null);

  const [isCameraOn,     setIsCameraOn]     = useState(false);
  const [isLoading,      setIsLoading]      = useState(false);
  const [isRecording,    setIsRecording]    = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [countdown,      setCountdown]      = useState(0);
  const [liveHandsCount, setLiveHandsCount] = useState(0);

  const [isTraining,     setIsTraining]     = useState(false);
  const [trainProgress,  setTrainProgress]  = useState(0);
  const [trainAcc,       setTrainAcc]       = useState(null);
  const [trainedModel,   setTrainedModel]   = useState(null);
  const [trainedLabels,  setTrainedLabels]  = useState([]);

  const [error,          setError]          = useState(null);
  const [toast,          setToast]          = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const onResults = useCallback((results) => {
    const handsList  = results.multiHandLandmarks ?? [];
    const handedness = results.multiHandedness ?? [];
    lastLandmarksRef.current  = handsList;
    lastHandednessRef.current = handedness;
    setLiveHandsCount(handsList.length);

    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (canvas && video) {
      canvas.width  = video.videoWidth  || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      handsList.forEach((pts, handIdx) => {
        const color = handIdx === 0 ? "#6366f1" : "#ec4899";
        pts.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(p.x * canvas.width, p.y * canvas.height, [4,8,12,16,20].includes(i) ? 6 : 3, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        });
      });
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError(null); setIsLoading(true);
      const { Hands, Camera } = await loadMediaPipe();
      const hands = new Hands({
        locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}`,
      });
      hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 });
      hands.onResults(onResults);
      handsRef.current = hands;
      const camera = new Camera(videoRef.current, {
        onFrame: async () => { if (handsRef.current) await handsRef.current.send({ image: videoRef.current }); },
        width: 640, height: 480,
      });
      await camera.start();
      cameraRef.current = camera;
      setIsCameraOn(true); setIsLoading(false);
    } catch (err) {
      setIsLoading(false);
      setError(err.name === "NotAllowedError" ? "Camera access denied!" : err.message);
    }
  }, [onResults]);

  const stopCamera = useCallback(() => {
    cameraRef.current?.stop();
    handsRef.current?.close();
    cameraRef.current = null; handsRef.current = null;
    setIsCameraOn(false);
    setLiveHandsCount(0);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const addSign = () => {
    if (!newSignName.trim() || !newSignMeaning.trim()) return;
    const newSign = { name: newSignName.trim(), meaning: newSignMeaning.trim(), samples: [], handsUsed: 0 };
    const updated = [...signs, newSign];
    setSigns(updated);
    saveSigns(updated);
    setSelectedIdx(updated.length - 1);
    setNewSignName(""); setNewSignMeaning("");
    showToast(`✅ "${newSign.name}" added!`);
  };

  const deleteSign = (idx) => {
    if (!window.confirm(`Delete "${signs[idx].name}"?`)) return;
    const updated = signs.filter((_, i) => i !== idx);
    setSigns(updated);
    saveSigns(updated);
    if (selectedIdx === idx) setSelectedIdx(null);
  };

  const beginCapture = useCallback(() => {
    setIsRecording(true);
    recordingBuf.current = [];
    setRecordProgress(0);
    let maxHandsSeen = 0;
    const timer = setInterval(() => {
      const handsList  = lastLandmarksRef.current;
      const handedness = lastHandednessRef.current;
      maxHandsSeen = Math.max(maxHandsSeen, handsList.length);
      const frame = normalizeLandmarks(handsList, handedness);
      recordingBuf.current.push(frame);
      setRecordProgress(recordingBuf.current.length);
      if (recordingBuf.current.length >= SEQUENCE_LENGTH) {
        clearInterval(timer);
        setIsRecording(false);
        setSigns((prev) => {
          const updated = prev.map((s, i) =>
            i === selectedIdx
              ? {
                  ...s,
                  samples: [...s.samples, recordingBuf.current.slice()],
                  handsUsed: Math.max(s.handsUsed || 0, maxHandsSeen),
                }
              : s
          );
          saveSigns(updated);
          return updated;
        });
        showToast(`✅ Sample saved!`);
      }
    }, 33);
  }, [selectedIdx]);

  const recordSample = useCallback(() => {
    if (!isCameraOn || isRecording || selectedIdx === null) return;
    let count = 3;
    setCountdown(count);
    const timer = setInterval(() => {
      count--;
      setCountdown(count);
      if (count <= 0) { clearInterval(timer); setCountdown(0); beginCapture(); }
    }, 700);
  }, [isCameraOn, isRecording, selectedIdx, beginCapture]);

  const deleteLastSample = () => {
    if (selectedIdx === null) return;
    setSigns((prev) => {
      const updated = prev.map((s, i) =>
        i === selectedIdx ? { ...s, samples: s.samples.slice(0, -1) } : s
      );
      saveSigns(updated);
      return updated;
    });
  };

  const handleTrain = async () => {
    const readySigns = signs.filter((s) => s.samples.length >= SAMPLES_NEEDED);
    if (readySigns.length < 2) {
      setError(`Need at least 2 signs with ${SAMPLES_NEEDED}+ samples each to train.`);
      return;
    }
    setIsTraining(true);
    setTrainProgress(0);
    setError(null);

    const dataset = {};
    readySigns.forEach((s) => { dataset[s.name] = s.samples; });
    const labels  = readySigns.map((s) => s.name);

    try {
      const model = await trainModel(dataset, labels, (pct, acc, valAcc) => {
        setTrainProgress(pct);
        setTrainAcc(valAcc != null ? valAcc : acc);
      });

      setTrainedModel(model);
      setTrainedLabels(labels);
      setIsTraining(false);

      await model.save(`localstorage://${MODEL_KEY}`);
      localStorage.setItem(`${MODEL_KEY}_labels`, JSON.stringify({
        labels,
        meanings: readySigns.reduce((acc, s) => ({ ...acc, [s.name]: s.meaning }), {}),
        handsUsed: readySigns.reduce((acc, s) => ({ ...acc, [s.name]: s.handsUsed || 1 }), {}),
      }));

      showToast("🎉 Model trained & saved!");
      onModelReady?.({
        model,
        labels,
        meanings: readySigns.reduce((acc, s) => ({ ...acc, [s.name]: s.meaning }), {}),
      });
    } catch (err) {
      setIsTraining(false);
      setError(`Training failed: ${err.message}`);
    }
  };

  const selectedSign = selectedIdx !== null ? signs[selectedIdx] : null;
  const readySigns   = signs.filter((s) => s.samples.length >= SAMPLES_NEEDED);

  return (
    <div className="page-enter px-5 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">🧠 Custom Sign Trainer</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Teach the AI your own signs — record samples and train a real model
          </p>
        </div>
        {onBack && (
          <button onClick={onBack} className="glass-card px-4 py-2 text-sm font-medium text-[var(--text-secondary)]">
            ← Back
          </button>
        )}
      </div>

      {toast && (
        <div className="mb-4 rounded-xl bg-green-50 border border-green-200 p-3 text-sm font-semibold text-green-700 text-center">
          {toast}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5">

        <div className="lg:w-72 flex flex-col gap-4">
          <div className="glass-card p-4">
            <h3 className="font-semibold text-[var(--text-primary)] mb-3">➕ Add New Sign</h3>
            <input
              className="w-full mb-2 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-indigo-400"
              placeholder="Sign name (e.g. Eat)"
              value={newSignName}
              onChange={(e) => setNewSignName(e.target.value)}
            />
            <input
              className="w-full mb-3 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-indigo-400"
              placeholder="Meaning (e.g. I want food)"
              value={newSignMeaning}
              onChange={(e) => setNewSignMeaning(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSign()}
            />
            <button
              onClick={addSign}
              disabled={!newSignName.trim() || !newSignMeaning.trim()}
              className="btn-primary w-full py-2 text-sm disabled:opacity-40"
            >
              Add Sign
            </button>
          </div>

          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
            {signs.length === 0 && (
              <p className="text-sm text-center text-[var(--text-secondary)] py-4">
                No signs yet — add your first sign above!
              </p>
            )}
            {signs.map((s, i) => (
              <button
                key={i}
                onClick={() => setSelectedIdx(i)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition ${
                  selectedIdx === i ? "border-indigo-400 bg-indigo-50" : "border-gray-100 bg-white hover:border-gray-200"
                }`}
              >
                <div>
                  <p className={`font-semibold text-sm ${selectedIdx === i ? "text-indigo-700" : "text-[var(--text-primary)]"}`}>
                    {s.name}
                    {s.handsUsed === 2 && <span className="ml-1 text-xs text-pink-500">✌️2-hand</span>}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">{s.meaning}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    s.samples.length >= SAMPLES_NEEDED ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    {s.samples.length}/{SAMPLES_NEEDED}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteSign(i); }}
                    className="text-red-400 hover:text-red-600 text-xs"
                  >✕</button>
                </div>
              </button>
            ))}
          </div>

          <div className="glass-card p-4">
            <p className="text-xs text-[var(--text-secondary)] mb-2">
              {readySigns.length} / {signs.length} signs ready to train
            </p>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all"
                style={{ width: `${signs.length ? (readySigns.length / signs.length) * 100 : 0}%` }}
              />
            </div>
            <button
              onClick={handleTrain}
              disabled={readySigns.length < 2 || isTraining}
              className="btn-primary w-full py-3 disabled:opacity-40"
            >
              {isTraining ? `Training... ${trainProgress}%` : "🚀 Train Model"}
            </button>
            {isTraining && (
              <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all"
                  style={{ width: `${trainProgress}%` }}
                />
              </div>
            )}
            {trainAcc && !isTraining && (
              <p className="text-center text-sm text-green-600 font-semibold mt-2">
                ✅ Accuracy: {Math.round(trainAcc * 100)}%
              </p>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-4">
          {selectedSign ? (
            <div className="glass-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Recording for</p>
                <p className="text-xl font-bold text-[var(--text-primary)]">{selectedSign.name}</p>
                <p className="text-sm text-[var(--text-secondary)]">Meaning: {selectedSign.meaning}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-indigo-600">{selectedSign.samples.length}</p>
                <p className="text-xs text-[var(--text-secondary)]">samples / {SAMPLES_NEEDED} needed</p>
              </div>
            </div>
          ) : (
            <div className="glass-card p-4 text-center text-[var(--text-secondary)] text-sm">
              ← Select a sign to start recording
            </div>
          )}

          <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "#0f172a", minHeight: 280 }}>
            {!isCameraOn && !isLoading && (
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: "rgba(255,255,255,0.6)" }}>
                <div style={{ fontSize: 40 }}>📷</div>
                <p style={{ fontSize: 13 }}>Camera is off</p>
                <button onClick={startCamera} className="btn-primary px-6 py-2 text-sm">Start Camera</button>
              </div>
            )}
            {isLoading && (
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: "rgba(255,255,255,0.6)" }}>
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                <p style={{ fontSize: 13 }}>Loading MediaPipe...</p>
              </div>
            )}
            <video
              ref={videoRef}
              style={{ width: "100%", minHeight: 280, objectFit: "cover", opacity: isCameraOn ? 1 : 0, transform: "scaleX(-1)", display: "block" }}
              muted playsInline
            />
            <canvas
              ref={canvasRef}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", transform: "scaleX(-1)" }}
            />
            {countdown > 0 && (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.5)" }}>
                <span style={{ fontSize: 72, fontWeight: 900, color: "white" }}>{countdown}</span>
              </div>
            )}
            {isRecording && (
              <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "8px 12px", background: "rgba(0,0,0,0.7)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "white", fontSize: 11, marginBottom: 4 }}>
                  <span>🔴 Recording "{selectedSign?.name}"...</span>
                  <span>{recordProgress}/{SEQUENCE_LENGTH} frames</span>
                </div>
                <div style={{ height: 4, background: "rgba(255,255,255,0.2)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", background: "#ef4444", width: `${(recordProgress / SEQUENCE_LENGTH) * 100}%`, transition: "width 0.1s" }} />
                </div>
              </div>
            )}
            {isCameraOn && (
              <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 6 }}>
                <div className="flex items-center gap-1 rounded-full bg-indigo-500/90 px-3 py-1 text-xs font-semibold text-white">
                  ✋ {liveHandsCount}/2 hands
                </div>
                <div className="flex items-center gap-1 rounded-full bg-green-500/90 px-3 py-1 text-xs font-semibold text-white">
                  <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  LIVE
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            {!isCameraOn ? (
              <button onClick={startCamera} disabled={isLoading} className="btn-primary flex-1 py-3 flex items-center justify-center gap-2">
                📷 Start Camera
              </button>
            ) : (
              <>
                <button onClick={stopCamera} className="glass-card flex-1 py-3 text-sm font-medium text-[var(--text-secondary)]">
                  Stop
                </button>
                <button
                  onClick={recordSample}
                  disabled={isRecording || countdown > 0 || selectedIdx === null}
                  className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 disabled:opacity-40"
                  style={{ background: isRecording ? "linear-gradient(135deg,#ef4444,#dc2626)" : undefined }}
                >
                  {isRecording ? "🔴 Recording..." : countdown > 0 ? `⏳ ${countdown}...` : "🔴 Record Sample"}
                </button>
                <button
                  onClick={deleteLastSample}
                  disabled={!selectedSign?.samples.length}
                  className="glass-card px-4 py-3 text-sm text-red-400 disabled:opacity-30"
                >
                  ↩
                </button>
              </>
            )}
          </div>

          <div className="glass-card p-4">
            <h4 className="font-semibold text-sm text-[var(--text-primary)] mb-2">📋 How to train:</h4>
            <ol className="text-sm text-[var(--text-secondary)] space-y-1 list-decimal list-inside">
              <li>Add a sign with its name and meaning</li>
              <li>Select the sign from the list</li>
              <li>Start camera and show the gesture — use one hand or both hands, whichever the sign needs</li>
              <li>Click "Record Sample" — hold gesture for 1 second</li>
              <li>Repeat {SAMPLES_NEEDED} times per sign, keeping hand count consistent</li>
              <li>Add at least 2 signs, then click "Train Model"</li>
              <li>Use the trained model in Sign Translation!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}