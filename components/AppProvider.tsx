"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { CustomExamSummary, QuestionSummary } from "@/lib/types";

export type StudentView = "home" | "exam" | "result";

interface Catalog {
  summaries: QuestionSummary[];
  exams: CustomExamSummary[];
  logo: string | null;
}

interface AppContextValue {
  /** Public data for the student pages; null until loaded. */
  catalog: Catalog | null;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  setLogo: (logo: string | null) => void;
  /** null while checking the session cookie. */
  isTeacher: boolean | null;
  setIsTeacher: (v: boolean) => void;
  /** The teacher is still on the default PIN (shown only after sign-in). */
  defaultPin: boolean;
  setDefaultPin: (v: boolean) => void;
  toast: (msg: string, kind?: "ok" | "error") => void;
  selectedGrade: number;
  setSelectedGrade: (g: number) => void;
  studentView: StudentView;
  setStudentView: (v: StudentView) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [isTeacher, setIsTeacher] = useState<boolean | null>(null);
  const [defaultPin, setDefaultPin] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState(8);
  const [studentView, setStudentView] = useState<StudentView>("home");
  const [toastMsg, setToastMsg] = useState<{ text: string; kind: "ok" | "error" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalog(await api<Catalog>("/api/public/catalog"));
      setCatalogError(null);
    } catch (err) {
      setCatalogError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    // Data lives on the server; fetch it once the page is in the browser.
    /* eslint-disable react-hooks/set-state-in-effect */
    void refreshCatalog();
    api<{ teacher: boolean; defaultPin: boolean }>("/api/auth")
      .then((r) => {
        setIsTeacher(r.teacher);
        setDefaultPin(r.defaultPin);
      })
      .catch(() => setIsTeacher(false));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [refreshCatalog]);

  const toast = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    setToastMsg({ text, kind });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), kind === "error" ? 6000 : 3400);
  }, []);

  const setLogo = useCallback((logo: string | null) => setCatalog((c) => (c ? { ...c, logo } : c)), []);

  const value = useMemo<AppContextValue>(
    () => ({
      catalog, catalogError, refreshCatalog, setLogo, isTeacher, setIsTeacher, defaultPin, setDefaultPin, toast,
      selectedGrade, setSelectedGrade, studentView, setStudentView,
    }),
    [catalog, catalogError, refreshCatalog, setLogo, isTeacher, defaultPin, toast, selectedGrade, studentView]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="no-print">
        {toastMsg && (
          <div
            role={toastMsg.kind === "error" ? "alert" : "status"}
            className="sheet-in fixed bottom-5 right-5 left-5 sm:left-auto z-[60] flex items-start gap-2.5 bg-ink text-white px-4 py-3 rounded-xl shadow-[0_16px_40px_-12px_rgb(20_33_61/0.5)] text-sm font-medium sm:max-w-md"
          >
            {toastMsg.kind === "error" ? (
              <CircleAlert className="w-5 h-5 text-rose-300 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
            )}
            <span>{toastMsg.text}</span>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}
