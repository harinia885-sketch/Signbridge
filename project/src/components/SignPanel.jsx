import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera, RefreshCw, Maximize2, Hand,
  CheckCircle2, AlertCircle, Volume2, Copy, Share2, StopCircle, Siren
} from 'lucide-react';
import { loadPersonalModel, classifyWithPersonalModel, normaliseLandmarks } from '../personalSignModel';
import { computeModelAccuracy } from '../modelAccuracy';

// -- Load MediaPipe from CDN --------------------------------------------
async function loadMediaPipe() {
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js");
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js");
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1675466124/drawing_utils.js");
  return {
    Hands: window.Hands,
    HAND_CONNECTIONS: window.HAND_CONNECTIONS,
    Camera: window.Camera,
    drawConnectors: window.drawConnectors,
    drawLandmarks: window.drawLandmarks,
  };
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const s = document.createElement("script");
    s.src = src; s.crossOrigin = "anonymous";
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Failed to load: ${src}`));
    document.head.appendChild(s);
  });
}

// -- Gesture Classifier --------------------------------------------------
function isUp(lm, tip, pip) { return lm[tip].y < lm[pip].y; }

function classifyGesture(lm) {
  if (!lm || lm.length < 21) return null;
  const thumbTip = lm[4];
  const wrist    = lm[0];
  const indexUp  = isUp(lm, 8,  6);
  const middleUp = isUp(lm, 12, 10);
  const ringUp   = isUp(lm, 16, 14);
  const pinkyUp  = isUp(lm, 20, 18);
  const thumbUp  = thumbTip.x < lm[3].x;
  const allUp    = indexUp && middleUp && ringUp && pinkyUp;
  const allDown  = !indexUp && !middleUp && !ringUp && !pinkyUp;

  // NOTE: threshold relaxed from 0.3 -> 0.5 based on real measured wrist-Y
  // values for hand-above-head (~0.43 in practice) vs face height (~0.84).
  // 0.3 made this nearly unreachable in normal use.
  if (allUp && thumbUp && wrist.y < 0.5) return { sign: "Emergency",  confidence: 0.94 };
  if (allUp && thumbUp)                   return { sign: "Hello",      confidence: 0.92 };
  if (thumbUp && allDown)                 return { sign: "Yes",        confidence: 0.91 };
  if (allDown && !thumbUp)                return { sign: "No",         confidence: 0.89 };
  if (indexUp && middleUp && !ringUp && !pinkyUp)  return { sign: "Peace",  confidence: 0.88 };
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return { sign: "Help",   confidence: 0.85 };
  if (indexUp && pinkyUp && !middleUp && !ringUp)  return { sign: "Water",  confidence: 0.87 };
  if (!indexUp && !middleUp && !ringUp && pinkyUp) return { sign: "Please", confidence: 0.83 };
  return null;
}

// -- Smoothing -------------------------------------------------------------
function useSmoothing(threshold = 18) {
  const buf     = useRef([]);
  const lastRef = useRef(null);
  return useCallback((raw) => {
    buf.current.push(raw?.sign || null);
    if (buf.current.length > threshold) buf.current.shift();
    const counts = {};
    buf.current.forEach((s) => { if (s) counts[s] = (counts[s] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < threshold * 0.65) return null;
    if (top[0] === lastRef.current) return null;
    lastRef.current = top[0];
    setTimeout(() => { lastRef.current = null; }, 2000);
    return { sign: top[0], confidence: raw?.confidence || 0.85 };
  }, [threshold]);
}

// -- Component -------------------------------------------------------------
// NEW: accepts an onSOS callback. When the Emergency gesture is detected
// and confirmed by the smoothing buffer, this fires immediately -- the
// parent (App.tsx) wires this to triggerEmergencyAlert() + navigation to
// the SOS screen, so detecting the gesture is enough; no extra button
// press is needed.
const SignPanel = ({ onSOS }) => {
  const videoRef   = useRef(null);
  const canvasRef  = useRef(null);
  const handsRef   = useRef(null);
  const cameraRef  = useRef(null);
  const drawFnsRef = useRef(null);
  const fpsRef     = useRef({ count: 0, last: 0 });
  const sosFiredRef = useRef(false); // prevents firing onSOS repeatedly for one held gesture

  const [isTranslating,  setIsTranslating]  = useState(false);
  const [isLoading,      setIsLoading]      = useState(false);
  const [confidence,     setConfidence]     = useState(0);
  const [translatedText, setTranslatedText] = useState('Show your hand to the camera...');
  const [detectedSign,   setDetectedSign]   = useState(null);
  const [landmarkCount,  setLandmarkCount]  = useState(0);
  const [fps,            setFps]            = useState(0);
  const [error,          setError]          = useState(null);
  const [usingPersonalModel, setUsingPersonalModel] = useState(false);

  // Load the user's personal (trained) model once, and pre-compute its
  // REAL accuracy via cross-validation -- this is the honest "how good
  // is this actually" number per sign, not a live closeness/agreement
  // score made up per-frame. Computed once on mount (LOOCV cost scales
  // with sample count, so running it 30x/sec would be wasteful).
  const [personalModel]  = useState(loadPersonalModel);
  const [accuracyBySign] = useState(() => {
    const result = computeModelAccuracy(loadPersonalModel());
    return result.insufficientData ? {} : result.perSignAccuracy;
  });

  const smooth = useSmoothing(18);

  // -- onResults ----------------------------------------------------------
  const onResults = useCallback((results) => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video || !drawFnsRef.current) return;

    const { drawConnectors, drawLandmarks, HAND_CONNECTIONS } = drawFnsRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    fpsRef.current.count++;
    const now = Date.now();
    if (now - fpsRef.current.last >= 1000) {
      setFps(fpsRef.current.count);
      fpsRef.current = { count: 0, last: now };
    }

    if (!results.multiHandLandmarks?.length) {
      setLandmarkCount(0);
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    setLandmarkCount(landmarks.length);

    drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: "rgba(99,102,241,0.7)", lineWidth: 2 });
    drawLandmarks(ctx, landmarks, {
      color: "#6366f1",
      fillColor: "rgba(99,102,241,0.3)",
      lineWidth: 1,
      radius: (d) => [4,8,12,16,20].includes(d.index) ? 6 : 3,
    });

    // Prefer the user's personal (trained) model when they've recorded
    // samples for a sign -- and show its REAL accuracy (from
    // cross-validation, computed once on mount) rather than a made-up
    // per-frame number. Falls back to the fixed rule-based classifier
    // for anyone who hasn't trained yet, so the app still works.
    const hasPersonalData = Object.keys(personalModel).length > 0;
    let raw = null;
    let isPersonalMatch = false;

    if (hasPersonalData) {
      const personalGuess = classifyWithPersonalModel(personalModel, normaliseLandmarks(landmarks));
      if (personalGuess) {
        raw = personalGuess;
        isPersonalMatch = true;
      }
    }
    if (!raw) {
      raw = classifyGesture(landmarks);
      isPersonalMatch = false;
    }

    const smoothed = smooth(raw);
    if (smoothed) {
      setDetectedSign(smoothed);
      setUsingPersonalModel(isPersonalMatch);

      // If this came from the personal model AND we have a real,
      // cross-validated accuracy for this exact sign, show THAT number
      // instead of the live k-NN closeness score -- it's the honest
      // "how often does my model actually get this right" figure.
      const realAccuracy = isPersonalMatch ? accuracyBySign[smoothed.sign] : undefined;
      const displayConfidence = realAccuracy !== undefined ? realAccuracy : smoothed.confidence;

      setConfidence(Math.round(displayConfidence * 100));
      setTranslatedText(smoothed.sign);

      // Fire the emergency callback the moment "Emergency" is confirmed.
      if (smoothed.sign === "Emergency" && !sosFiredRef.current) {
        sosFiredRef.current = true;
        onSOS?.();
        setTimeout(() => { sosFiredRef.current = false; }, 4000); // allow re-trigger after a pause
      }
    }
  }, [smooth, onSOS, personalModel, accuracyBySign]);

  // -- Start Camera ---------------------------------------------------------
  const startCamera = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      const { Hands, HAND_CONNECTIONS, Camera, drawConnectors, drawLandmarks } = await loadMediaPipe();
      drawFnsRef.current = { drawConnectors, drawLandmarks, HAND_CONNECTIONS };

      const hands = new Hands({
        locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}`,
      });
      hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 });
      hands.onResults(onResults);
      handsRef.current = hands;

      const camera = new Camera(videoRef.current, {
        onFrame: async () => { if (handsRef.current) await handsRef.current.send({ image: videoRef.current }); },
        width: 640, height: 480, facingMode: "user",
      });
      await camera.start();
      cameraRef.current = camera;
      setIsTranslating(true);
      setIsLoading(false);
      setTranslatedText("Show your hand to the camera...");
    } catch (err) {
      setIsLoading(false);
      setError(err.name === "NotAllowedError"
        ? "Camera access denied -- allow permissions and reload."
        : `Error: ${err.message}`);
    }
  }, [onResults]);

  // -- Stop Camera -----------------------------------------------------------
  const stopCamera = useCallback(() => {
    cameraRef.current?.stop();
    handsRef.current?.close();
    cameraRef.current = null;
    handsRef.current  = null;
    drawFnsRef.current = null;
    setIsTranslating(false);
    setDetectedSign(null);
    setLandmarkCount(0);
    setFps(0);
    setConfidence(0);
    setTranslatedText("Show your hand to the camera...");
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const speakText = () => {
    if (!translatedText || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(translatedText);
    u.lang = "en-IN"; u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const copyText = () => navigator.clipboard?.writeText(translatedText);

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Sign Translation</h1>
          <p className="text-sm text-[var(--text-secondary)]">Real-time sign language to text</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft">
          <Hand className="h-6 w-6" />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Emergency banner -- fires automatically, this is just a visible
          confirmation so the user knows it was recognized */}
      {detectedSign?.sign === "Emergency" && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-300 p-4 text-sm font-semibold text-red-700">
          <Siren className="h-5 w-5" />
          Emergency gesture detected -- sending alert...
        </div>
      )}

      {/* Split Layout */}
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Camera */}
        <div className="flex-1">
          <div className="camera-preview shadow-card" style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "#0f172a", minHeight: 300 }}>
            {!isTranslating && !isLoading && (
              <div className="camera-overlay">
                <div className="flex flex-col items-center gap-3 text-white/70">
                  <Camera className="h-12 w-12" />
                  <p className="text-sm">Camera preview will appear here</p>
                </div>
              </div>
            )}

            {isLoading && (
              <div className="camera-overlay">
                <div className="flex flex-col items-center gap-3 text-white/70">
                  <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                  <p className="text-sm">Loading MediaPipe...</p>
                </div>
              </div>
            )}

            <video
              ref={videoRef}
              style={{
                width: "100%", height: "100%",
                objectFit: "cover",
                opacity: isTranslating ? 1 : 0,
                transform: "scaleX(-1)",
                display: "block",
                minHeight: 300,
              }}
              muted playsInline
            />

            <canvas
              ref={canvasRef}
              style={{
                position: "absolute", inset: 0,
                width: "100%", height: "100%",
                pointerEvents: "none",
                transform: "scaleX(-1)",
              }}
            />

            <div style={{ position: "absolute", bottom: 16, left: 16, right: 16, display: "flex", justifyContent: "space-between" }}>
              <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60">
                <RefreshCw className="h-5 w-5" />
              </button>
              <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60">
                <Maximize2 className="h-5 w-5" />
              </button>
            </div>

            {isTranslating && (
              <div style={{ position: "absolute", top: 16, right: 16 }} className="flex items-center gap-2 rounded-full bg-red-500/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                <div className="h-2 w-2 animate-pulse rounded-full bg-white" />
                LIVE - {fps}fps
              </div>
            )}

            {isTranslating && landmarkCount > 0 && (
              <div style={{ position: "absolute", top: 16, left: 16 }} className="rounded-full bg-indigo-500/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {landmarkCount}/21 pts
              </div>
            )}
          </div>
        </div>

        {/* Translation Panel */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Confidence */}
          <div className="glass-card p-5 flex items-center gap-4">
            <div className="confidence-ring" style={{ '--confidence': `${confidence}%` }}>
              <span className="confidence-text">{confidence}%</span>
            </div>
            <div>
              <p className="font-semibold text-[var(--text-primary)]">Confidence</p>
              <p className="text-sm text-[var(--text-secondary)]">
                {confidence > 80 ? 'High accuracy' : confidence > 50 ? 'Moderate accuracy' : confidence > 0 ? 'Low accuracy' : 'Waiting...'}
              </p>
              {detectedSign && (
                <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">
                  {usingPersonalModel && accuracyBySign[detectedSign.sign] !== undefined
                    ? 'Real accuracy (your trained model, cross-validated)'
                    : usingPersonalModel
                      ? 'Your trained model (record more samples for accuracy stats)'
                      : 'Estimated (default rule-based detector)'}
                </p>
              )}
            </div>
            {confidence > 80
              ? <CheckCircle2 className="ml-auto h-6 w-6 text-green-500" />
              : <AlertCircle className="ml-auto h-6 w-6 text-amber-500" />
            }
          </div>

          {/* Translated Text */}
          <div className="glass-card p-5 flex-1">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">Translation</p>
              <div className="flex gap-2">
                <button onClick={copyText} className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)]">
                  <Copy className="h-4 w-4" />
                </button>
                <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)]">
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="text-lg font-medium text-[var(--text-primary)] leading-relaxed">
              {translatedText}
            </p>

            {/* Gesture hint -- NOW includes Emergency so the user knows
                what shape to make */}
            {isTranslating && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  { g: "\u270b", l: "Hello" }, { g: "\ud83d\udc4d", l: "Yes" },
                  { g: "\u270a", l: "No"   }, { g: "\u261d\ufe0f", l: "Help" },
                  { g: "\u270c\ufe0f", l: "Peace"}, { g: "\ud83e\udd18", l: "Water" },
                ].map((h) => (
                  <div key={h.l} className="flex items-center gap-2 rounded-lg bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                    <span>{h.g}</span><span>{h.l}</span>
                  </div>
                ))}
                <div className="col-span-2 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">
                  <Siren className="h-4 w-4" />
                  <span>Emergency: raise open hand with thumb out, above head height</span>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={isTranslating ? stopCamera : startCamera}
              disabled={isLoading}
              className={`flex-1 btn-primary flex items-center justify-center gap-2 ${isTranslating ? 'from-red-500 to-rose-600' : ''}`}
            >
              {isLoading ? (
                <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Loading...</>
              ) : isTranslating ? (
                <><StopCircle className="h-5 w-5" />Stop</>
              ) : (
                <><Camera className="h-5 w-5" />Start Translation</>
              )}
            </button>
            <button
              onClick={speakText}
              className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg transition hover:scale-105 active:scale-95"
            >
              <Volume2 className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignPanel;