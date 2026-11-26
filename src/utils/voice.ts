import { useCallback, useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../i18n/translations';
import { apiFetch, safeParseJsonResponse } from './security';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechLang(code: SupportedLanguage): string {
  return LANGUAGE_OPTIONS.find((l) => l.code === code)?.speechLang || 'en-US';
}

let serverTtsDisabled = false;

export function useSpeechPlayer() {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeSessionRef = useRef(0);

  const stop = useCallback(() => {
    activeSessionRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingKey(null);
    setLoadingKey(null);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speakWithBrowser = useCallback(
    (text: string, lang: SupportedLanguage, key: string, sessionId: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (activeSessionRef.current === sessionId) {
          setSpeakingKey(null);
          setLoadingKey(null);
        }
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = getSpeechLang(lang);
      utterance.lang = targetLang;
      utterance.rate = 0.94;

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLang.split('-')[0].toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        if (activeSessionRef.current === sessionId) {
          setLoadingKey(null);
          setSpeakingKey(key);
        }
      };
      utterance.onend = () => {
        if (activeSessionRef.current === sessionId) {
          setSpeakingKey(null);
          setLoadingKey(null);
        }
      };
      utterance.onerror = () => {
        if (activeSessionRef.current === sessionId) {
          setSpeakingKey(null);
          setLoadingKey(null);
        }
      };

      setLoadingKey(null);
      setSpeakingKey(key);
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const speak = useCallback(
    async (text: string, lang: SupportedLanguage, key: string) => {
      const cleaned = text
        .replace(/[*#_`]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleaned) return;

      if (speakingKey === key || loadingKey === key) {
        stop();
        return;
      }

      stop();
      const sessionId = activeSessionRef.current;

      if (serverTtsDisabled) {
        speakWithBrowser(cleaned, lang, key, sessionId);
        return;
      }

      setLoadingKey(key);

      try {
        const resp = await apiFetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleaned.slice(0, 900), language: lang }),
        });
        if (activeSessionRef.current !== sessionId) return;

        if (!resp.ok) {
          throw new Error('TTS fallback');
        }
        const parsed = await safeParseJsonResponse<{
          audioBase64?: string | null;
          mimeType?: string;
          useBrowserSpeech?: boolean;
        }>(resp);
        const data = parsed.data;
        if (parsed.isHtml || !data || data.useBrowserSpeech || !data.audioBase64) {
          serverTtsDisabled = true;
          throw new Error('Use browser speech');
        }
        if (activeSessionRef.current !== sessionId) return;

        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        audioRef.current = audio;
        audio.onended = () => {
          if (activeSessionRef.current === sessionId) {
            setSpeakingKey(null);
            audioRef.current = null;
          }
        };
        audio.onerror = () => {
          if (activeSessionRef.current === sessionId) {
            speakWithBrowser(cleaned, lang, key, sessionId);
          }
        };

        setLoadingKey(null);
        setSpeakingKey(key);
        await audio.play();
      } catch {
        if (activeSessionRef.current === sessionId) {
          speakWithBrowser(cleaned, lang, key, sessionId);
        }
      }
    },
    [loadingKey, speakingKey, speakWithBrowser, stop]
  );

  return {
    speakingKey,
    loadingKey,
    speak,
    stop,
  };
}

export function useVoiceInput(
  lang: SupportedLanguage,
  onTranscript: (text: string) => void,
  onError: (msg: string) => void,
  unsupportedMessage: string
) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const startListening = useCallback(async () => {
    if (isListening) {
      stopListening();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = getSpeechLang(lang);
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.continuous = false;

        rec.onresult = (event) => {
          const text = event.results?.[0]?.[0]?.transcript?.trim();
          if (text) {
            onTranscript(text);
          }
        };
        rec.onerror = (ev) => {
          setIsListening(false);
          if (ev.error && ev.error !== 'aborted' && ev.error !== 'no-speech') {
            onError(unsupportedMessage);
          }
        };
        rec.onend = () => {
          setIsListening(false);
          recognitionRef.current = null;
        };

        recognitionRef.current = rec;
        setIsListening(true);
        rec.start();
        return;
      } catch {
        // Fall through to MediaRecorder + /api/transcribe
      }
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError(unsupportedMessage);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsListening(false);

        if (blob.size < 200) return;
        setIsProcessing(true);
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read audio'));
            reader.readAsDataURL(blob);
          });
          const resp = await apiFetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64.split(',')[1] || '',
              mimeType,
              language: lang,
            }),
          });
          const parsed = await safeParseJsonResponse<{ transcript?: string; error?: string }>(resp);
          if (parsed.isHtml || !parsed.ok || !parsed.data) {
            throw new Error(parsed.data?.error || unsupportedMessage);
          }
          if (parsed.data.transcript?.trim()) {
            onTranscript(parsed.data.transcript.trim());
          }
        } catch (err) {
          onError(err instanceof Error ? err.message : unsupportedMessage);
        } finally {
          setIsProcessing(false);
        }
      };

      setIsListening(true);
      recorder.start();
    } catch {
      onError(unsupportedMessage);
    }
  }, [isListening, lang, onError, onTranscript, stopListening, unsupportedMessage]);

  return {
    isListening,
    isProcessing,
    startListening,
    stopListening,
  };
}
