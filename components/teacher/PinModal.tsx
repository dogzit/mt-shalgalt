"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { fieldCls } from "@/components/teacher/ui";

/** Asks for the teacher PIN again before results are deleted (as on the "3 (4)" teacher page). */
export function PinModal({
  title,
  description,
  confirmLabel = "Устгах",
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  /** Returns an error message to show, or null when done. */
  onConfirm: (pin: string) => Promise<string | null>;
  onClose: () => void;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!pin.trim() || busy) return;
    setBusy(true);
    const err = await onConfirm(pin);
    setBusy(false);
    if (err) setError(err);
    else onClose();
  }

  return (
    <Modal onClose={onClose} label={title}>
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Хаах" className="p-1 rounded-lg text-[#8a96ad] hover:text-ink">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-ink-soft">{description}</p>
        <div>
          <label htmlFor="pin-confirm" className="block text-xs font-semibold text-ink-soft mb-1">
            Багшийн нууц үг
          </label>
          <input
            id="pin-confirm"
            type="password"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && confirm()}
            className={fieldCls}
          />
          {error && (
            <p role="alert" className="text-xs text-pen font-semibold mt-1.5">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold bg-school-tint/60 text-ink hover:bg-school-tint">
            Болих
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy || !pin.trim()}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-pen text-white hover:bg-[#a51a26] disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
