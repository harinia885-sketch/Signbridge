import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  Play,
  CheckCircle2,
  Lock,
  Star,
  ChevronRight,
  RotateCcw,
  Volume2,
  Hand,
  ArrowLeft,
  Lightbulb,
  Camera,
  X,
} from 'lucide-react';

const PROGRESS_KEY = 'signbridge_learn_progress_v1';

// -- MediaPipe loader (same as SignPanel.jsx) ------------------------------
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
  await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1675466124/drawing_utils.js");
  return {
    Hands: window.Hands,
    Camera: window.Camera,
    HAND_CONNECTIONS: window.HAND_CONNECTIONS,
    drawConnectors: window.drawConnectors,
    drawLandmarks: window.drawLandmarks,
  };
}

// -- Same rule-based classifier as SignPanel.jsx, reused here so a lesson
// can be checked against the camera using the exact same logic that
// recognizes these gestures during a live session.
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

  if (allUp && thumbUp && wrist.y < 0.5) return "Emergency";
  if (allUp && thumbUp)                   return "Hello";
  if (thumbUp && allDown)                 return "Yes";
  if (allDown && !thumbUp)                return "No";
  if (indexUp && middleUp && !ringUp && !pinkyUp)  return "Peace";
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return "Help";
  if (indexUp && pinkyUp && !middleUp && !ringUp)  return "Water";
  if (!indexUp && !middleUp && !ringUp && pinkyUp) return "Please";
  return null;
}

// NEW: real lesson content per module -- this is what was missing before.
// Each lesson has a sign, a short instruction, and an emoji standing in
// for an illustration/animation of the gesture.
const MODULE_LESSONS = {
  1: [ // Basics -- these exact 6 signs match the gestures already
       // recognized by SignPanel's rule-based classifier, so camera
       // practice can check them for real instead of just flashcards.
    { sign: 'Hello',  instruction: 'Raise an open hand with all fingers up and thumb out', emoji: '🖐️', cameraCheck: true },
    { sign: 'Yes',    instruction: 'Make a closed fist with your thumb pointing out', emoji: '👍', cameraCheck: true },
    { sign: 'No',     instruction: 'Make a closed fist with your thumb tucked in', emoji: '✊', cameraCheck: true },
    { sign: 'Peace',  instruction: 'Raise your index and middle fingers in a V shape', emoji: '✌️', cameraCheck: true },
    { sign: 'Help',   instruction: 'Raise only your index finger', emoji: '☝️', cameraCheck: true },
    { sign: 'Water',  instruction: 'Raise your index finger and pinky finger together', emoji: '🤟', cameraCheck: true },
    { sign: 'Please', instruction: 'Raise only your pinky finger', emoji: '🤙', cameraCheck: true },
    { sign: 'Emergency', instruction: 'Raise an open hand with all fingers up and thumb out, held above your head', emoji: '🙌', cameraCheck: true },
  ],
  2: [ // Everyday
    { sign: 'Water',      instruction: 'Tap your "W" hand shape against your chin', emoji: '🤟' },
    { sign: 'Eat',        instruction: 'Bring your fingertips to your mouth, as if eating', emoji: '🍽️' },
    { sign: 'Drink',      instruction: 'Make a "C" shape and tip it toward your mouth', emoji: '🥤' },
    { sign: 'Bathroom',   instruction: 'Shake a "T" hand shape side to side', emoji: '🚻' },
    { sign: 'Sick',       instruction: 'Touch your middle finger to your forehead and stomach', emoji: '🤒' },
    { sign: 'Happy',      instruction: 'Brush your open hand upward on your chest, twice', emoji: '😊' },
    { sign: 'Sad',        instruction: 'Drag your open hand down your face slowly', emoji: '😢' },
    { sign: 'Tired',      instruction: 'Touch your fingertips to your chest and let your shoulders drop', emoji: '😴' },
    { sign: 'Friend',     instruction: 'Hook your index fingers together, then reverse', emoji: '🤝' },
    { sign: 'Family',     instruction: 'Form an "F" shape with both hands and circle them outward', emoji: '👨‍👩‍👧' },
    { sign: 'Work',       instruction: 'Tap your wrists together twice, fists closed', emoji: '💼' },
    { sign: 'Home',       instruction: 'Touch fingertips to your mouth, then to your cheek', emoji: '🏠' },
  ],
  3: [ // Advanced
    { sign: 'I need help now',        instruction: 'Sign HELP, then point forward urgently', emoji: '🙋', targetGesture: 'Help', cameraCheck: true },
    { sign: 'How are you feeling?',   instruction: 'Sign YOU, then FEEL, with a questioning expression', emoji: '🤔' },
    { sign: 'I want to go home',      instruction: 'Sign I, WANT, GO, HOME in sequence', emoji: '🏃' },
    { sign: 'Can you repeat that?',   instruction: 'Sign YOU, REPEAT, with raised eyebrows', emoji: '🔁' },
    { sign: 'I do not understand',    instruction: 'Sign I, UNDERSTAND, then shake your head', emoji: '❓' },
    { sign: 'What time is it?',       instruction: 'Sign TIME while tapping your wrist', emoji: '⏰' },
    { sign: 'Where is the doctor?',   instruction: 'Sign WHERE, DOCTOR, looking around', emoji: '🩺' },
    { sign: 'I am in pain',           instruction: 'Sign I, PAIN, pointing to the area', emoji: '😣' },
    { sign: 'Please call someone',    instruction: 'Sign PLEASE, CALL, PERSON', emoji: '📞', targetGesture: 'Please', cameraCheck: true },
    { sign: 'Thank you for helping',  instruction: 'Sign THANK-YOU, HELP, with a nod', emoji: '🙏' },
  ],
  4: [ // Pro
    { sign: 'Long conversation flow',     instruction: 'Practice chaining 3+ signs smoothly without pausing', emoji: '💬' },
    { sign: 'Facial expression nuance',   instruction: 'Add eyebrow raises for questions, furrow for emphasis', emoji: '🙂' },
    { sign: 'Storytelling structure',     instruction: 'Use spatial placement to refer back to earlier subjects', emoji: '📖' },
    { sign: 'Fingerspelling speed',       instruction: 'Practice spelling names smoothly at conversational speed', emoji: '🔤' },
    { sign: 'Regional sign variation',    instruction: 'Recognize that some signs vary by region — context matters', emoji: '🌍' },
    { sign: 'Emotional tone in signing',  instruction: 'Vary your signing speed and size to convey emotion', emoji: '🎭' },
    { sign: 'Group conversation turns',   instruction: 'Practice signaling when you want to speak in a group', emoji: '👥' },
    { sign: 'Idioms and expressions',     instruction: 'Learn signed idioms that don\u2019t translate word-for-word', emoji: '💡' },
    { sign: 'Interpreting practice',      instruction: 'Try translating a short spoken sentence into signs live', emoji: '🔄' },
    { sign: 'Fluency review',             instruction: 'Review all previous modules at full conversational speed', emoji: '🏆' },
    { sign: 'Confidence check-in',        instruction: 'Reflect: which signs still feel unsure? Revisit those modules', emoji: '✅' },
    { sign: 'Teach someone else',         instruction: 'The best way to master a sign is to teach it to someone', emoji: '🎓' },
    { sign: 'Real-world practice',        instruction: 'Try a real conversation using only what you\u2019ve learned', emoji: '🌟' },
    { sign: 'Mixed-topic conversation',   instruction: 'Combine healthcare, everyday, and advanced signs together', emoji: '🔀' },
    { sign: 'Graduation',                 instruction: 'You\u2019ve completed every module — keep practicing daily!', emoji: '🎉' },
  ],
};

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveProgress(progress) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

const LearnScreen = () => {
  const [activeModule, setActiveModule] = useState(null);
  // NEW: tracks which lesson index within the active module is showing.
  const [lessonIndex, setLessonIndex] = useState(0);
  // NEW: persisted completed-lesson counts per module, loaded from
  // localStorage so progress survives a page refresh.
  const [progress, setProgress] = useState(loadProgress);

  // NEW: camera practice state -- opens an overlay that runs the same
  // gesture-recognition logic as SignPanel.jsx and auto-confirms the
  // lesson once the live camera matches the target sign.
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [detectedMatch, setDetectedMatch] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const handsRef = useRef(null);
  const cameraRef = useRef(null);
  const drawFnsRef = useRef(null);
  const matchedRef = useRef(false);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const modules = [
    {
      id: 1,
      title: 'Basics',
      desc: 'Foundation signs',
      lessons: MODULE_LESSONS[1].length,
      completed: progress[1] || 0,
      color: 'from-sky-500 to-blue-600',
      icon: Hand,
    },
    {
      id: 2,
      title: 'Everyday',
      desc: 'Common phrases',
      lessons: MODULE_LESSONS[2].length,
      completed: progress[2] || 0,
      color: 'from-violet-500 to-purple-600',
      icon: Volume2,
      // Unlocks once Basics is fully completed.
      locked: (progress[1] || 0) < MODULE_LESSONS[1].length,
    },
    {
      id: 3,
      title: 'Advanced',
      desc: 'Complex sentences',
      lessons: MODULE_LESSONS[3].length,
      completed: progress[3] || 0,
      color: 'from-emerald-500 to-teal-600',
      icon: Lightbulb,
      locked: (progress[2] || 0) < MODULE_LESSONS[2].length,
    },
    {
      id: 4,
      title: 'Pro',
      desc: 'Fluent communication',
      lessons: MODULE_LESSONS[4].length,
      completed: progress[4] || 0,
      color: 'from-amber-500 to-orange-600',
      icon: Star,
      locked: (progress[3] || 0) < MODULE_LESSONS[3].length,
    },
  ];

  // Finds the first not-yet-completed module, for the "Continue where you
  // left off" teaser at the top of the list view.
  const continueModule = modules.find((m) => !m.locked && m.completed < m.lessons) || modules[0];
  const continueLessonIdx = Math.min(continueModule.completed, MODULE_LESSONS[continueModule.id].length - 1);
  const continueLesson = MODULE_LESSONS[continueModule.id][continueLessonIdx];

  const openModule = (moduleId) => {
    const mod = modules.find((m) => m.id === moduleId);
    if (!mod || mod.locked) return;
    // Resume from the first incomplete lesson in this module.
    setLessonIndex(Math.min(mod.completed, MODULE_LESSONS[moduleId].length - 1));
    setActiveModule(moduleId);
  };

  const speakSign = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  };

  // "Got it" -- marks this lesson as completed (if it's beyond current
  // progress) and advances to the next lesson, or finishes the module.
  const handleGotIt = () => {
    const moduleId = activeModule;
    setProgress((prev) => {
      const currentCompleted = prev[moduleId] || 0;
      const newCompleted = Math.max(currentCompleted, lessonIndex + 1);
      return { ...prev, [moduleId]: newCompleted };
    });

    const lessons = MODULE_LESSONS[moduleId];
    if (lessonIndex + 1 < lessons.length) {
      setLessonIndex(lessonIndex + 1);
    } else {
      // Module finished -- go back to the module list.
      setActiveModule(null);
    }
  };

  // "Skip" -- moves forward without marking the lesson complete.
  const handleSkip = () => {
    const lessons = MODULE_LESSONS[activeModule];
    if (lessonIndex + 1 < lessons.length) {
      setLessonIndex(lessonIndex + 1);
    } else {
      setActiveModule(null);
    }
  };

  const handleRestart = () => setLessonIndex(0);

  // -- Camera practice -----------------------------------------------------
  const stopCameraPractice = useCallback(() => {
    cameraRef.current?.stop();
    handsRef.current?.close();
    cameraRef.current = null;
    handsRef.current = null;
    drawFnsRef.current = null;
    setCameraOpen(false);
    setDetectedMatch(false);
    matchedRef.current = false;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  }, []);

  const startCameraPractice = useCallback(async (targetSign) => {
    setCameraOpen(true);
    setCameraError(null);
    setCameraLoading(true);
    setDetectedMatch(false);
    matchedRef.current = false;

    try {
      const { Hands, Camera, HAND_CONNECTIONS, drawConnectors, drawLandmarks } = await loadMediaPipe();
      drawFnsRef.current = { HAND_CONNECTIONS, drawConnectors, drawLandmarks };
      const hands = new Hands({
        locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}`,
      });
      hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 });

      hands.onResults((results) => {
        // Draw the live hand skeleton, same visual feedback as SignPanel.jsx,
        // so practice mode doesn't look like a plain unprocessed camera feed.
        const canvas = canvasRef.current;
        const video  = videoRef.current;
        if (canvas && video && drawFnsRef.current) {
          const { drawConnectors, drawLandmarks, HAND_CONNECTIONS } = drawFnsRef.current;
          const ctx = canvas.getContext("2d");
          canvas.width  = video.videoWidth  || 480;
          canvas.height = video.videoHeight || 360;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const lm = results.multiHandLandmarks?.[0];
          if (lm) {
            drawConnectors(ctx, lm, HAND_CONNECTIONS, { color: "rgba(16,185,129,0.8)", lineWidth: 2 });
            drawLandmarks(ctx, lm, {
              color: "#10b981",
              fillColor: "rgba(16,185,129,0.3)",
              lineWidth: 1,
              radius: (d) => [4, 8, 12, 16, 20].includes(d.index) ? 6 : 3,
            });
          }
        }

        const lm = results.multiHandLandmarks?.[0];
        const detected = classifyGesture(lm);
        if (detected === targetSign && !matchedRef.current) {
          matchedRef.current = true;
          setDetectedMatch(true);
          // Give the user a moment to see the "Correct!" confirmation,
          // then close the camera and advance the lesson automatically.
          setTimeout(() => {
            stopCameraPractice();
            handleGotIt();
          }, 1200);
        }
      });

      handsRef.current = hands;
      const camera = new Camera(videoRef.current, {
        onFrame: async () => { if (handsRef.current) await handsRef.current.send({ image: videoRef.current }); },
        width: 480, height: 360, facingMode: "user",
      });
      await camera.start();
      cameraRef.current = camera;
      setCameraLoading(false);
    } catch (err) {
      setCameraLoading(false);
      setCameraError(err.name === "NotAllowedError"
        ? "Camera access denied -- allow permissions and try again."
        : `Error: ${err.message}`);
    }
  }, [stopCameraPractice]);

  useEffect(() => () => stopCameraPractice(), [stopCameraPractice]);

  if (activeModule) {
    const module = modules.find((m) => m.id === activeModule);
    const lessons = MODULE_LESSONS[activeModule];
    const lesson = lessons[lessonIndex];

    return (
      <div className="page-enter px-5 py-6">
        <div className="mb-6 flex items-center gap-4">
          <button
            onClick={() => setActiveModule(null)}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-secondary)] text-[var(--text-primary)] transition hover:bg-[var(--bg-tertiary)]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">{module.title}</h1>
            <p className="text-sm text-[var(--text-secondary)]">{module.desc}</p>
          </div>
        </div>

        {/* Lesson Card */}
        <div className="glass-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="badge badge-primary">{lessonIndex + 1} / {lessons.length}</span>
            <button onClick={handleRestart} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-tertiary)]">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-6 py-8">
            <button
              onClick={() => speakSign(lesson.sign)}
              className="flex h-32 w-32 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-glow shadow-lg text-5xl"
              title="Tap to hear this sign spoken aloud"
            >
              {lesson.emoji}
            </button>
            <div className="text-center">
              <p className="text-3xl font-bold text-[var(--text-primary)] mb-2">{lesson.sign}</p>
              <p className="text-sm text-[var(--text-secondary)]">{lesson.instruction}</p>
            </div>
            <button
              onClick={() => speakSign(lesson.sign)}
              className="flex items-center gap-2 text-sm font-medium text-sky-600"
            >
              <Volume2 className="h-4 w-4" />
              Hear it spoken
            </button>
            {lesson.cameraCheck && (
              <button
                onClick={() => startCameraPractice(lesson.targetGesture || lesson.sign)}
                className="flex items-center gap-2 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 rounded-2xl shadow-soft"
              >
                <Camera className="h-4 w-4" />
                Practice with camera
              </button>
            )}
          </div>

          <div className="flex gap-3 mt-4">
            <button onClick={handleGotIt} className="flex-1 btn-primary flex items-center justify-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Got it
            </button>
            <button onClick={handleSkip} className="flex-1 py-4 rounded-3xl font-semibold text-[var(--text-primary)] transition-all duration-200 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)]">
              Skip
            </button>
          </div>
        </div>

        {/* Camera practice overlay */}
        {cameraOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="glass-card w-full max-w-sm p-5 relative">
              <button
                onClick={stopCameraPractice}
                className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-tertiary)]"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-center font-semibold text-[var(--text-primary)] mb-3">
                Show the sign for: {lesson.targetGesture || lesson.sign} {lesson.emoji}
              </p>
              <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", background: "#0f172a", minHeight: 240 }}>
                {cameraLoading && (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                  </div>
                )}
                {cameraError && (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
                    <p className="text-sm text-red-300 text-center">{cameraError}</p>
                  </div>
                )}
                <video
                  ref={videoRef}
                  style={{ width: "100%", minHeight: 240, objectFit: "cover", transform: "scaleX(-1)", display: "block" }}
                  muted playsInline
                />
                <canvas
                  ref={canvasRef}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", transform: "scaleX(-1)" }}
                />
                {detectedMatch && (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(16,185,129,0.85)" }}>
                    <div className="text-center text-white">
                      <CheckCircle2 className="h-12 w-12 mx-auto mb-2" />
                      <p className="text-xl font-bold">Correct!</p>
                    </div>
                  </div>
                )}
              </div>
              <p className="text-center text-xs text-[var(--text-tertiary)] mt-3">
                Hold the gesture steady -- this checks automatically
              </p>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="glass-card p-5">
          <p className="font-semibold text-[var(--text-primary)] mb-3">Module Progress</p>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(module.completed / module.lessons) * 100}%` }} />
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-2">{module.completed} of {module.lessons} lessons completed</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Learn</h1>
          <p className="text-sm text-[var(--text-secondary)]">Interactive sign language courses</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-soft">
          <BookOpen className="h-6 w-6" />
        </div>
      </div>

      {/* Current Lesson Teaser */}
      <button onClick={() => openModule(continueModule.id)} className="w-full glass-card p-5 flex items-center gap-4 mb-8 group cursor-pointer">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
          <Play className="h-6 w-6" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm text-[var(--text-secondary)]">Continue where you left off</p>
          <p className="font-semibold text-[var(--text-primary)]">{continueLesson.sign}</p>
          <div className="mt-1 progress-bar h-2">
            <div className="progress-fill h-2" style={{ width: `${(continueModule.completed / continueModule.lessons) * 100}%` }} />
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Modules Grid */}
      <div>
        <div className="section-header">
          <h2 className="section-title">Learning Modules</h2>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {modules.map((module) => (
            <button
              key={module.id}
              onClick={() => openModule(module.id)}
              disabled={module.locked}
              className={`learning-card text-left ${module.locked ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-4">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${module.color} text-white shadow-lg`}>
                  {module.locked ? <Lock className="h-6 w-6" /> : <module.icon className="h-6 w-6" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[var(--text-primary)]">{module.title}</p>
                    {module.completed === module.lessons && (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{module.desc}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 progress-bar h-2">
                      <div
                        className="progress-fill h-2"
                        style={{ width: `${(module.completed / module.lessons) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--text-tertiary)]">
                      {module.completed}/{module.lessons}
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-[var(--text-tertiary)]" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LearnScreen;