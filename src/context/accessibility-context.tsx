import React, { createContext, useContext, useEffect, useState } from "react";

export type TextSize = "normal" | "large" | "extralarge";

interface AccessibilityContextType {
  simpleMode: boolean;
  setSimpleMode: (v: boolean) => void;
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  reduceMotion: boolean;
  setReduceMotion: (v: boolean) => void;
  voiceEnabled: boolean;
  setVoiceEnabled: (v: boolean) => void;
  readAloudEnabled: boolean;
  setReadAloudEnabled: (v: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const STORAGE_KEY = "weavetrack_accessibility_v2";

export const AccessibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [simpleMode, setSimpleMode] = useState<boolean>(false);
  const [textSize, setTextSize] = useState<TextSize>("normal");
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [readAloudEnabled, setReadAloudEnabled] = useState<boolean>(true);

  // Load from localStorage on client mount
  useEffect(() => {
    if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed.simpleMode === "boolean") setSimpleMode(parsed.simpleMode);
          if (parsed.textSize) setTextSize(parsed.textSize);
          if (typeof parsed.highContrast === "boolean") setHighContrast(parsed.highContrast);
          if (typeof parsed.reduceMotion === "boolean") setReduceMotion(parsed.reduceMotion);
          if (typeof parsed.voiceEnabled === "boolean") setVoiceEnabled(parsed.voiceEnabled);
          if (typeof parsed.readAloudEnabled === "boolean") setReadAloudEnabled(parsed.readAloudEnabled);
        }
      } catch (e) {
        console.warn("Failed to load accessibility preferences", e);
      }
    }
  }, []);

  // Save & apply DOM classes on client
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const config = { simpleMode, textSize, highContrast, reduceMotion, voiceEnabled, readAloudEnabled };
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        }

        // Apply HTML element classes
        const root = document.documentElement;
        if (root) {
          root.classList.toggle("simple-mode", simpleMode);
          root.classList.toggle("high-contrast", highContrast);
          root.classList.toggle("reduce-motion", reduceMotion);
          root.classList.remove("text-size-normal", "text-size-large", "text-size-extralarge");
          root.classList.add(`text-size-${textSize}`);
        }
      } catch (e) {
        console.warn("Failed to save accessibility preferences:", e);
      }
    }
  }, [simpleMode, textSize, highContrast, reduceMotion, voiceEnabled, readAloudEnabled]);

  return (
    <AccessibilityContext.Provider
      value={{
        simpleMode, setSimpleMode,
        textSize, setTextSize,
        highContrast, setHighContrast,
        reduceMotion, setReduceMotion,
        voiceEnabled, setVoiceEnabled,
        readAloudEnabled, setReadAloudEnabled,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = (): AccessibilityContextType => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider");
  }
  return context;
};
