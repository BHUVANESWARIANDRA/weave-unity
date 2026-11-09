import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/language-context";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionCtor(): any | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/** Browser speech recognition with graceful fallback. */
export function useSpeechRecognition() {
  const { language } = useLanguage();
  const locale = language === "te" ? "te-IN" : "en-US";
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const handlerRef = useRef<((text: string) => void) | null>(null);

  useEffect(() => {
    setSupported(!!getRecognitionCtor());
    return () => {
      try {
        recRef.current?.abort();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }, []);

  const listen = useCallback(
    (onResult: (text: string) => void) => {
      const Ctor = getRecognitionCtor();
      if (!Ctor) return false;
      handlerRef.current = onResult;
      const rec: SpeechRecognitionLike = new Ctor();
      recRef.current = rec;
      rec.lang = locale;
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.onresult = (e: any) => {
        const alts: string[] = [];
        const res = e.results?.[0];
        for (let i = 0; i < (res?.length ?? 0); i++) alts.push(res[i].transcript);
        const text = (alts[0] || "").trim();
        setTranscript(text);
        handlerRef.current?.(alts.join(" | "));
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      try {
        rec.start();
        setListening(true);
        return true;
      } catch {
        setListening(false);
        return false;
      }
    },
    [locale],
  );

  return { supported, listening, transcript, listen, stop };
}

/** Text-to-speech with graceful fallback for unsupported languages. */
export function useSpeech() {
  const { language } = useLanguage();
  const locale = language === "te" ? "te-IN" : "en-US";
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
      if (!text.trim()) return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = locale;
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) => v.lang?.toLowerCase() === locale.toLowerCase()) ||
        voices.find((v) => v.lang?.toLowerCase().startsWith(locale.split("-")[0]));
      // Fall back to the default voice when the language pack is missing.
      if (match) u.voice = match;
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
      setSpeaking(true);
      return true;
    },
    [locale],
  );

  return { supported, speaking, speak, stop };
}
