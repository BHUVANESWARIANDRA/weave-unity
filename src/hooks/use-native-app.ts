import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

export function useNativeApp() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    // Online / Offline state listener
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return {
    isNative,
    platform: Capacitor.getPlatform(),
    isOnline,
  };
}
