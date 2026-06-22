// Simple reusable speech-to-text hook for React Native + web
// Prefers native @react-native-voice/voice, falls back to react-native-voice, then Web Speech API in browsers.

import { useCallback, useMemo, useRef, useState } from 'react';

export default function useSpeechToText({ lang = 'en-IN' } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);
  const targetRef = useRef(null);
  const webRecRef = useRef(null);

  // Load Voice lazily to avoid bundling errors on web
  const Voice = useMemo(() => {
    try {
      // eslint-disable-next-line global-require
      const v = require('@react-native-voice/voice');
      return v?.default || v;
    } catch (e1) {
      try {
        // eslint-disable-next-line global-require
        const v2 = require('react-native-voice');
        return v2?.default || v2;
      } catch (e2) {
        return null;
      }
    }
  }, []);

  const start = useCallback(async (target, onResult) => {
    setError(null);
    targetRef.current = target || null;

    if (Voice && Voice.onSpeechResults) {
      try {
        // Attach handlers once per start
        Voice.onSpeechResults = (e) => {
          try {
            const text = (e?.value && e.value[0]) || '';
            if (onResult) onResult({ target: targetRef.current, text });
          } catch (_) {}
          try { Voice.stop && Voice.stop(); } catch (_) {}
          setIsListening(false);
          targetRef.current = null;
        };
        Voice.onSpeechError = (e) => {
          setError(e);
          setIsListening(false);
          targetRef.current = null;
        };
        await Voice.start(lang);
        setIsListening(true);
        return true;
      } catch (e) {
        setError(e);
        setIsListening(false);
        targetRef.current = null;
        return false;
      }
    }

    // Web fallback
    const SpeechRecognition = global?.webkitSpeechRecognition || global?.SpeechRecognition;
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        webRecRef.current = rec;
        rec.lang = lang;
        rec.onresult = (ev) => {
          try {
            const text = ev.results?.[0]?.[0]?.transcript || '';
            if (onResult) onResult({ target: targetRef.current, text });
          } catch (_) {}
          try { rec.stop && rec.stop(); } catch (_) {}
          setIsListening(false);
          targetRef.current = null;
        };
        rec.onerror = (ev) => {
          setError(ev);
          setIsListening(false);
          targetRef.current = null;
        };
        rec.onend = () => {
          setIsListening(false);
          targetRef.current = null;
        };
        rec.start();
        setIsListening(true);
        return true;
      } catch (e) {
        setError(e);
        setIsListening(false);
        targetRef.current = null;
        return false;
      }
    }

    setError(new Error('Voice input not available in this environment.'));
    setIsListening(false);
    return false;
  }, [Voice, lang]);

  const stop = useCallback(async () => {
    try {
      if (Voice && Voice.stop) await Voice.stop();
    } catch (_) {}
    try {
      const rec = webRecRef.current;
      if (rec && rec.stop) rec.stop();
    } catch (_) {}
    setIsListening(false);
    targetRef.current = null;
  }, [Voice]);

  return { isListening, error, start, stop };
}
