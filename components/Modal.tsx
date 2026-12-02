"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Centered dialog over a dimmed backdrop. Escape and backdrop click close it. */
export function Modal({
  onClose,
  children,
  className = "max-w-md",
  label,
}: {
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  // Render on <body> so no transformed ancestor can trap the fixed overlay.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHost(document.body), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!host) return null;
  return createPortal(
    <div
      className="no-print fixed inset-0 bg-ink/55 flex items-center justify-center z-50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={label} className={`sheet-in bg-white rounded-2xl w-full border border-line shadow-[0_24px_60px_-20px_rgb(20_33_61/0.45)] ${className}`}>
        {children}
      </div>
    </div>,
    host
  );
}
