let currentUtterance: SpeechSynthesisUtterance | null = null;

export function speakText(text: string, lang: "en" | "te" = "en", onEnd?: () => void) {
  if (!("speechSynthesis" in window)) {
    console.warn("Speech synthesis is not supported in this browser.");
    return false;
  }

  // Stop any ongoing speech
  stopSpeech();

  if (!text || text.trim() === "") return false;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "te" ? "te-IN" : "en-IN";
  utterance.rate = 0.9; // Slightly calmer pace for clarity
  utterance.pitch = 1.0;

  utterance.onend = () => {
    currentUtterance = null;
    if (onEnd) onEnd();
  };

  utterance.onerror = (e) => {
    console.warn("Speech synthesis error:", e);
    currentUtterance = null;
    if (onEnd) onEnd();
  };

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeech() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  currentUtterance = null;
}

export function isSpeaking(): boolean {
  return "speechSynthesis" in window && window.speechSynthesis.speaking;
}
