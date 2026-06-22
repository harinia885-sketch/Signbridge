import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Hand,
  Copy,
  Share2,
  Settings2,
  Languages,
} from 'lucide-react';

// Simple word -> sign label mapping, matching the gesture vocabulary
// already used in SignPanel.jsx (Hello, Yes, No, Help, Water, Please,
// Peace, Emergency) so both directions speak the same "vocabulary".
const WORD_TO_SIGN = {
  hello: 'Hello', hi: 'Hello',
  yes: 'Yes', okay: 'Yes', ok: 'Yes',
  no: 'No',
  help: 'Help',
  water: 'Water', drink: 'Water', thirsty: 'Water',
  please: 'Please',
  peace: 'Peace',
  emergency: 'Emergency', help_urgent: 'Emergency',
};

function wordsToSigns(text) {
  const words = text.toLowerCase().replace(/[.,!?]/g, '').split(/\s+/);
  const signs = [];
  words.forEach((w) => {
    if (WORD_TO_SIGN[w] && !signs.includes(WORD_TO_SIGN[w])) {
      signs.push(WORD_TO_SIGN[w]);
    }
  });
  return signs;
}

const SpeechPanel = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript]   = useState('');
  const [interimText, setInterimText] = useState('');
  const [signOutput, setSignOutput]   = useState([]);
  const [error, setError]             = useState(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef  = useRef(null);
  const isListeningRef  = useRef(false);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SR);
  }, []);

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    setError(null);
    const recognition = new SR();
    recognition.continuous     = true;
    recognition.interimResults = true;
    recognition.lang           = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      isListeningRef.current = true;
    };

    recognition.onresult = (event) => {
      let finalText = '';
      let interim   = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += text + ' ';
        else interim += text;
      }

      setInterimText(interim);

      if (finalText.trim()) {
        const clean = finalText.trim();
        setTranscript((prev) => (prev ? prev + ' ' + clean : clean));
        setInterimText('');

        const signs = wordsToSigns(clean);
        if (signs.length) {
          setSignOutput((prev) => [...prev, ...signs]);
        }
      }
    };

    recognition.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setError(`Mic error: ${e.error}`);
      setIsListening(false);
      isListeningRef.current = false;
    };

    recognition.onend = () => {
      // Auto-restart if the user hasn't explicitly stopped -- continuous
      // mode can still end on silence in some browsers.
      if (isListeningRef.current) {
        try { recognition.start(); } catch (_) {}
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      setError('Could not start microphone. Try refreshing the page.');
    }
  }, []);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
    try { recognitionRef.current?.stop(); } catch (_) {}
    recognitionRef.current = null;
  }, []);

  const toggleListening = () => {
    if (isListening) stopListening();
    else startListening();
  };

  const copyTranscript = () => {
    if (transcript) navigator.clipboard?.writeText(transcript);
  };

  const currentSign = signOutput[signOutput.length - 1] || null;

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Speech to Sign</h1>
          <p className="text-sm text-[var(--text-secondary)]">Convert speech to sign language</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-soft">
          <Mic className="h-6 w-6" />
        </div>
      </div>

      {!isSupported && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-600">
          Speech recognition isn't supported in this browser. Please use Chrome or Edge.
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Language Selector */}
      <div className="mb-5 glass-card p-4 flex items-center gap-3">
        <Languages className="h-5 w-5 text-[var(--text-tertiary)]" />
        <div className="flex-1">
          <p className="text-xs text-[var(--text-tertiary)]">Target Language</p>
          <p className="font-medium text-[var(--text-primary)]">American Sign Language (ASL)</p>
        </div>
        <button className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)]">
          <Settings2 className="h-4 w-4" />
        </button>
      </div>

      {/* Split Layout */}
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Speech Input Panel */}
        <div className="flex-1">
          <div className="glass-card p-5 min-h-[280px] flex flex-col">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">Speech Input</p>
              <div className="flex gap-2">
                <button
                  onClick={copyTranscript}
                  disabled={!transcript}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)] disabled:opacity-40"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            {isListening && (
              <div className="mb-4 flex items-center justify-center gap-2 py-4">
                <div className="listening-bars">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="bar" style={{ height: `${20 + Math.random() * 80}%` }} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1">
              {(transcript || interimText) ? (
                <p className="text-lg font-medium text-[var(--text-primary)] leading-relaxed">
                  {transcript}
                  {interimText && (
                    <span className="text-[var(--text-tertiary)] italic"> {interimText}...</span>
                  )}
                </p>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-[var(--text-tertiary)]">
                  <MicOff className="mb-2 h-8 w-8" />
                  <p className="text-sm">Tap the microphone to start</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sign Output Panel */}
        <div className="flex-1">
          <div className="glass-card p-5 min-h-[280px] flex flex-col">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">Sign Output</p>
              <div className="flex gap-2">
                <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)]">
                  <Share2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1">
              {currentSign ? (
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-glow shadow-lg">
                    <Hand className="h-12 w-12" />
                  </div>
                  <p className="text-center text-lg font-medium text-[var(--text-primary)]">
                    {currentSign}
                  </p>
                  {signOutput.length > 1 && (
                    <div className="flex flex-wrap gap-2 justify-center">
                      {signOutput.map((s, i) => (
                        <span
                          key={i}
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            i === signOutput.length - 1
                              ? 'bg-sky-500 text-white'
                              : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]'
                          }`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-[var(--text-tertiary)]">
                  <Hand className="mb-2 h-8 w-8" />
                  <p className="text-sm">Sign translation will appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Action Button */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={toggleListening}
          disabled={!isSupported}
          className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition-all duration-300 ${
            isListening
              ? 'bg-gradient-to-br from-red-500 to-rose-600 shadow-glow-rose animate-pulse-slow'
              : 'bg-gradient-to-br from-violet-500 to-purple-600 shadow-glow-purple hover:scale-110'
          } disabled:opacity-50`}
        >
          {isListening ? (
            <MicOff className="h-8 w-8" />
          ) : (
            <Mic className="h-8 w-8" />
          )}
          {isListening && (
            <div className="absolute inset-0 rounded-full border-2 border-red-400 animate-ping opacity-30" />
          )}
        </button>
      </div>
      <p className="mt-3 text-center text-sm text-[var(--text-secondary)]">
        {isListening ? 'Tap to stop listening' : 'Tap to start listening'}
      </p>
    </div>
  );
};

export default SpeechPanel;