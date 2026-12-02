"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { StudentHome, type VariantChoice } from "@/components/student/StudentHome";
import { ExamView } from "@/components/student/ExamView";
import { ResultView } from "@/components/student/ResultView";
import { api, errorMessage } from "@/lib/api";
import { getSectionsForGrade } from "@/lib/curriculum";
import { prepareExamItems, toOriginalAnswers } from "@/lib/exam-items";
import type { AnswerMap, AnswerValue, ExamItem, ExamSource, PublicQuestion, Submission, TermChoice, Variant } from "@/lib/types";

/** An exam in progress. Kept in localStorage so a refresh doesn't lose answers. */
interface Session {
  source: ExamSource;
  title?: string;
  grade: number;
  term: TermChoice;
  variant: Variant;
  section: string;
  lastName: string;
  firstName: string;
  items: ExamItem[];
  answers: AnswerMap;
  startedAt: number;
  endAt: number;
}

const SESSION_KEY = "mt_exam_session_v1";

function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as Session | null;
    return s && Array.isArray(s.items) && s.items.length > 0 ? s : null;
  } catch {
    return null;
  }
}
function storeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
}

export function StudentPortal() {
  const { catalog, catalogError, refreshCatalog, selectedGrade, setSelectedGrade, studentView, setStudentView, toast } = useApp();

  const [mode, setMode] = useState<"term" | "custom">("term");
  const [customId, setCustomId] = useState<string | null>(null);
  const [term, setTerm] = useState<TermChoice>(1);
  const [variantChoice, setVariantChoice] = useState<VariantChoice>("А");
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [sectionPick, setSectionPick] = useState("А");

  const [session, setSession] = useState<Session | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [now, setNow] = useState(0); // set from the timer; Date.now() must not run during server render
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ submission: Submission; classConclusion: string } | null>(null);
  const submittingRef = useRef(false);

  const sections = getSectionsForGrade(selectedGrade);
  const section = sections.includes(sectionPick) ? sectionPick : sections[0];
  const gradeExams = (catalog?.exams ?? []).filter((e) => e.grade === selectedGrade);
  const customExam = gradeExams.find((e) => e.id === customId) ?? gradeExams[0];
  const effectiveMode = mode === "custom" && customExam ? "custom" : "term";

  // Resume an exam that was in progress before a refresh.
  useEffect(() => {
    const saved = loadSession();
    if (!saved) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setSession(saved);
    setSelectedGrade(saved.grade);
    setLastName(saved.lastName);
    setFirstName(saved.firstName);
    setStudentView("exam");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [setSelectedGrade, setStudentView]);

  useEffect(() => storeSession(studentView === "exam" ? session : null), [session, studentView]);

  async function startExam() {
    if (!lastName.trim()) return toast("Овгоо заавал оруулна уу!", "error");
    if (!firstName.trim()) return toast("Өөрийн нэрээ заавал оруулна уу!", "error");
    const variant: Variant = variantChoice === "random" ? (Math.random() < 0.5 ? "А" : "Б") : variantChoice;
    const source: ExamSource =
      effectiveMode === "custom" && customExam ? { kind: "custom", examId: customExam.id } : { kind: "term", grade: selectedGrade, term, variant };
    setStarting(true);
    try {
      const res = await api<{ title?: string; variant: Variant; durationMin: number; questions: PublicQuestion[] }>("/api/public/exam", { source });
      const startedAt = Date.now();
      setSession({
        source,
        title: res.title,
        grade: selectedGrade,
        term: effectiveMode === "custom" && customExam ? customExam.term : term,
        variant: res.variant,
        section,
        lastName: lastName.trim(),
        firstName: firstName.trim(),
        items: prepareExamItems(res.questions),
        answers: {},
        startedAt,
        endAt: startedAt + res.durationMin * 60_000,
      });
      setNow(startedAt);
      setQIndex(0);
      setStudentView("exam");
      window.scrollTo({ top: 0 });
      toast(res.title ? `«${res.title}» эхэллээ. Асуултын дараалал танд зориулан холилдлоо.` : `${res.variant} вариант сонгогдож, асуултын дараалал танд зориулан холилдлоо!`);
    } catch (err) {
      toast(errorMessage(err), "error");
      void refreshCatalog();
    } finally {
      setStarting(false);
    }
  }

  async function submitExam(isTimeout: boolean) {
    if (!session || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await api<{ submission: Submission; classConclusion: string }>("/api/public/submit", {
        source: session.source,
        lastName: session.lastName,
        firstName: session.firstName,
        section: session.section,
        durationSec: Math.round((Math.min(Date.now(), session.endAt) - session.startedAt) / 1000),
        answers: toOriginalAnswers(session.items, session.answers),
      });
      setResult(res);
      setSession(null);
      storeSession(null);
      setStudentView("result");
      window.scrollTo({ top: 0 });
      if (isTimeout) toast("Хугацаа дууссан тул шалгалт автоматаар илгээгдлээ!");
    } catch (err) {
      toast(`Илгээж чадсангүй: ${errorMessage(err)} Хариултууд хадгалагдсан тул дахин илгээнэ үү.`, "error");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // Timer: counts against a fixed end time, so a throttled background tab stays accurate.
  const submitRef = useRef(submitExam);
  useEffect(() => {
    submitRef.current = submitExam;
  });
  const endAt = session?.endAt;
  useEffect(() => {
    if (studentView !== "exam" || !endAt) return;
    let fired = false;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= endAt && !fired) {
        fired = true;
        void submitRef.current(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [studentView, endAt]);

  // Warn before closing the tab mid-exam.
  useEffect(() => {
    if (studentView !== "exam") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [studentView]);

  if (studentView === "exam" && session) {
    return (
      <ExamView
        items={session.items}
        index={qIndex}
        setIndex={setQIndex}
        answers={session.answers}
        setAnswer={(qId: string, v: AnswerValue) => setSession((s) => (s ? { ...s, answers: { ...s.answers, [qId]: v } } : s))}
        secondsLeft={Math.max(0, Math.round((session.endAt - now) / 1000))}
        studentName={`${session.lastName} ${session.firstName}`}
        classGroup={`${session.grade}${session.section}`}
        variant={session.variant}
        title={session.title}
        term={session.term}
        submitting={submitting}
        onSubmit={() => submitExam(false)}
      />
    );
  }

  if (studentView === "result" && result) {
    return <ResultView result={result.submission} classConclusion={result.classConclusion} onHome={() => setStudentView("home")} />;
  }

  if (!catalog) {
    return (
      <div className="py-24 text-center space-y-4" aria-live="polite">
        <p className="text-[15px] text-ink-soft">{catalogError ?? "Ачаалж байна…"}</p>
        {catalogError && (
          <button type="button" onClick={() => refreshCatalog()} className="h-11 px-5 rounded-lg bg-school hover:bg-school-dark text-white text-sm font-bold transition-colors">
            Дахин ачаалах
          </button>
        )}
      </div>
    );
  }

  return (
    <StudentHome
      summaries={catalog.summaries}
      customExams={gradeExams}
      mode={effectiveMode}
      setMode={setMode}
      customExam={customExam}
      setCustomId={setCustomId}
      grade={selectedGrade}
      setGrade={setSelectedGrade}
      term={term}
      setTerm={setTerm}
      variant={variantChoice}
      setVariant={setVariantChoice}
      lastName={lastName}
      setLastName={setLastName}
      firstName={firstName}
      setFirstName={setFirstName}
      section={section}
      setSection={setSectionPick}
      starting={starting}
      onStart={startExam}
    />
  );
}
