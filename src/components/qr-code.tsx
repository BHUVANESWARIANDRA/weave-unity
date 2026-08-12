import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Renders a QR code as an <img> data URL (client-only, no layout shift). */
export function QrCode({
  value,
  size = 160,
  className,
  alt,
}: {
  value: string;
  size?: number;
  className?: string;
  alt: string;
}) {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: size, margin: 1, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => setSrc(""));
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        aria-hidden
        className={className}
        style={{ width: size, height: size, background: "var(--muted)", borderRadius: 8 }}
      />
    );
  }
  return <img src={src} width={size} height={size} className={className} alt={alt} />;
}
