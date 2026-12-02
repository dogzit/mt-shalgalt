"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, BookMarked, ClipboardList, Eye, EyeOff, Grid3x3, KeyRound, Library, Loader2, LogOut, Settings, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { SchoolLogo } from "@/components/SchoolLogo";
import { TeacherDataProvider, useTeacherData } from "@/components/teacher/TeacherData";
import { AnalyticsTab, DEFAULT_FILTERS, type AdminFilters } from "@/components/teacher/AnalyticsTab";
import { MatrixTab } from "@/components/teacher/MatrixTab";
import { ExamsTab } from "@/components/teacher/ExamsTab";
import { QuestionsTab } from "@/components/teacher/QuestionsTab";
import { CurriculumTab } from "@/components/teacher/CurriculumTab";
import { SettingsTab } from "@/components/teacher/SettingsTab";
import { Button } from "@/components/teacher/ui";
import { api, errorMessage } from "@/lib/api";

export type Tab = "matrix" | "analytics" | "exams" | "questions" | "curriculum" | "settings";

function LoginCard() {
  const { setIsTeacher, setDefaultPin, toast } = useApp();
  const [pin, setPin] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!pin.trim() || busy) return;
    setBusy(true);
    try {
      const r = await api<{ teacher: boolean; defaultPin: boolean }>("/api/auth", { pin });
      setDefaultPin(r.defaultPin);
      setIsTeacher(true);
      toast("Багшийн самбарт нэвтэрлээ.");
    } catch (err) {
      setError(errorMessage(err));
      // Keep what was typed but select it, so typing again replaces it.
      requestAnimationFrame(() => inputRef.current?.select());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 py-10">
      <form onSubmit={submit} className="sheet sheet-in margin-rule w-full max-w-[26rem] pl-[4.5rem] pr-7 py-8" style={{ "--margin": "52px" } as React.CSSProperties}>
        <div className="absolute left-0 top-8 w-[52px] flex justify-center">
          <KeyRound className="w-5 h-5 text-pen" aria-hidden />
        </div>
        <div className="flex items-center gap-3.5 mb-7">
          <SchoolLogo className="w-11 h-[3.25rem] shrink-0" />
          <div>
            <h1 className="text-xl font-extrabold text-ink leading-tight">Багшийн самбар</h1>
            <p className="text-sm text-ink-soft">Нийслэлийн ЕБ-ын 3 дугаар сургууль</p>
          </div>
        </div>
        <label htmlFor="teacher-pin" className="block text-[13px] font-semibold text-ink">
          Нууц үг
        </label>
        <div className="relative mt-1.5">
          <input
            id="teacher-pin"
            ref={inputRef}
            type={show ? "text" : "password"}
            autoFocus
            autoComplete="current-password"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError(null);
            }}
            aria-invalid={!!error}
            aria-describedby={error ? "pin-error" : undefined}
            className={`w-full h-12 pl-3.5 pr-12 rounded-lg border bg-white text-lg tracking-wide text-ink focus:outline-none focus:ring-2 transition-[border-color,box-shadow] ${
              error ? "border-pen focus:ring-pen/20" : "border-line focus:border-school focus:ring-school/20"
            }`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Нууц үгийг нуух" : "Нууц үгийг харуулах"}
            className="absolute right-1.5 top-1.5 w-9 h-9 grid place-items-center rounded-md text-ink-soft hover:text-ink hover:bg-paper"
          >
            {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {error ? (
          <p id="pin-error" role="alert" className="text-sm text-pen font-semibold mt-2">
            {error}
          </p>
        ) : (
          <p className="text-[13px] text-ink-soft mt-2">Том, жижиг үсэг ялгахгүй.</p>
        )}
        <button
          type="submit"
          disabled={busy || !pin.trim()}
          className="mt-6 w-full h-12 rounded-xl bg-school hover:bg-school-dark disabled:opacity-50 text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {busy && <Loader2 className="w-5 h-5 animate-spin" />}
          Нэвтрэх
        </button>
        <Link href="/" className="mt-4 block text-center text-sm font-semibold text-school hover:underline">
          Сурагчийн хуудас руу буцах
        </Link>
      </form>
    </div>
  );
}

const NAV: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "matrix", label: "Асуултын матриц", icon: Grid3x3 },
  { id: "analytics", label: "Дүн ба дүгнэлт", icon: BarChart3 },
  { id: "exams", label: "Шалгалтууд", icon: ClipboardList },
  { id: "questions", label: "Асуултын сан", icon: Library },
  { id: "curriculum", label: "Хөтөлбөр", icon: BookMarked },
  { id: "settings", label: "Тохиргоо", icon: Settings },
];

function Shell() {
  const { setIsTeacher, defaultPin, toast } = useApp();
  const { loading, error, reload, submissions, exams, questions } = useTeacherData();
  const [tab, setTab] = useState<Tab>("matrix");
  const [filters, setFilters] = useState<AdminFilters>(DEFAULT_FILTERS);
  const [matrixExam, setMatrixExam] = useState<string | null>(null);
  const counts: Partial<Record<Tab, number>> = { analytics: submissions.length, exams: exams.length, questions: questions.length };

  async function logout() {
    await api("/api/auth", undefined, "DELETE").catch(() => {});
    setIsTeacher(false);
    toast("Багшийн самбараас гарлаа.");
  }

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      {/* School-blue rail: the shell */}
      <aside className="no-print bg-school text-white lg:sticky lg:top-0 lg:h-screen flex flex-col">
        <div className="flex items-center gap-3 px-5 pt-5 pb-4 lg:pb-7">
          <SchoolLogo className="w-10 h-12 shrink-0 drop-shadow-[0_2px_4px_rgb(0_0_0/0.2)]" />
          <div className="leading-tight min-w-0">
            <p className="font-extrabold text-[15px]">Багшийн самбар</p>
            <p className="text-[13px] text-blue-100">3-р сургууль, МТ</p>
          </div>
        </div>
        <nav aria-label="Багшийн самбар" className="flex lg:flex-col gap-1 overflow-x-auto px-3 pb-3 lg:pb-0">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 h-10 flex items-center gap-3 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-white text-school shadow-[0_2px_6px_-2px_rgb(0_0_0/0.25)]" : "text-blue-50 hover:bg-white/10"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {counts[id] !== undefined && <span className={`text-xs tabular-nums ${active ? "text-school/70" : "text-blue-200"}`}>{counts[id]}</span>}
              </button>
            );
          })}
        </nav>
        <div className="hidden lg:flex flex-col gap-1 mt-auto px-3 pb-5 pt-4 border-t border-white/15 mx-3">
          <Link href="/" className="h-10 flex items-center gap-3 px-3 rounded-lg text-sm font-semibold text-blue-50 hover:bg-white/10">
            <Users className="w-[18px] h-[18px]" />
            Сурагчийн хуудас
          </Link>
          <button type="button" onClick={logout} className="h-10 flex items-center gap-3 px-3 rounded-lg text-sm font-semibold text-blue-50 hover:bg-white/10">
            <LogOut className="w-[18px] h-[18px]" />
            Гарах
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <main className="max-w-[88rem] mx-auto px-4 sm:px-8 py-7 lg:py-9">
          {defaultPin && (
            <div className="no-print mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#ecd27a] bg-half px-4 py-3 text-sm text-half-ink">
              <KeyRound className="w-4 h-4 shrink-0" />
              <p className="flex-1 min-w-[16rem]">
                Нууц үг анхны <strong>bagsh2026</strong> хэвээр байна. Сайтыг интернэтэд гаргахаас өмнө өөрийнхөөрөө солино уу.
              </p>
              <button type="button" onClick={() => go("settings")} className="font-bold underline hover:no-underline">
                Нууц үг солих
              </button>
            </div>
          )}
          {loading && submissions.length === 0 && questions.length === 0 ? (
            <p className="py-24 text-center text-[15px] text-ink-soft" aria-live="polite">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2 -mt-0.5" />
              Мэдээлэл ачаалж байна…
            </p>
          ) : error ? (
            <div className="py-24 text-center space-y-4">
              <p className="text-[15px] text-pen font-semibold">{error}</p>
              <Button variant="primary" onClick={() => reload()}>
                Дахин ачаалах
              </Button>
            </div>
          ) : (
            <div key={tab} className="sheet-in">
              {tab === "matrix" && <MatrixTab examId={matrixExam} setExamId={setMatrixExam} />}
              {tab === "analytics" && <AnalyticsTab filters={filters} setFilters={setFilters} />}
              {tab === "exams" && (
                <ExamsTab
                  openMatrix={(id) => {
                    setMatrixExam(id);
                    go("matrix");
                  }}
                  openQuestions={() => go("questions")}
                />
              )}
              {tab === "questions" && <QuestionsTab />}
              {tab === "curriculum" && <CurriculumTab />}
              {tab === "settings" && <SettingsTab />}
            </div>
          )}
          <div className="lg:hidden no-print mt-10 pt-5 border-t border-line flex gap-4 text-sm font-semibold">
            <Link href="/" className="text-school">
              Сурагчийн хуудас
            </Link>
            <button type="button" onClick={logout} className="text-ink-soft">
              Гарах
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}

export function TeacherPortal() {
  const { isTeacher } = useApp();
  if (isTeacher === null) return <p className="py-24 text-center text-[15px] text-ink-soft">Ачаалж байна…</p>;
  if (!isTeacher) return <LoginCard />;
  return (
    <TeacherDataProvider>
      <Shell />
    </TeacherDataProvider>
  );
}
