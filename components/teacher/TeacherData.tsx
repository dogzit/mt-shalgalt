"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { ApiError, api, errorMessage } from "@/lib/api";
import type { CustomExam, Question, Submission } from "@/lib/types";

interface TeacherDataValue {
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  questions: Question[];
  exams: CustomExam[];
  submissions: Submission[];
  saveQuestions: (ops: { upsert?: Question[]; remove?: string[]; replaceAll?: Question[] }) => Promise<boolean>;
  saveExam: (exam: CustomExam) => Promise<boolean>;
  removeExam: (id: string) => Promise<boolean>;
  /** Deleting results needs the PIN again; returns an error message, or null on success. */
  removeSubmissions: (ids: string[], pin: string) => Promise<string | null>;
  addSubmissions: (subs: Submission[]) => Promise<number>;
  markAnswer: (id: string, qId: string, mark: "correct" | "incorrect" | null) => Promise<Submission | null>;
  regrade: () => Promise<{ updated: number; raised: number } | null>;
  saveSettings: (s: { logo?: string | null; pin?: string }) => Promise<boolean>;
}

const Ctx = createContext<TeacherDataValue | null>(null);

export function useTeacherData(): TeacherDataValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTeacherData must be used inside <TeacherDataProvider>");
  return v;
}

const mergeById = (list: Submission[], incoming: Submission[]) => {
  const map = new Map(list.map((s) => [s.id, s]));
  const fresh = incoming.filter((s) => !map.has(s.id));
  for (const s of incoming) map.set(s.id, s);
  return [...fresh, ...list.map((s) => map.get(s.id)!)];
};

export function TeacherDataProvider({ children }: { children: React.ReactNode }) {
  const { toast, setIsTeacher, refreshCatalog, setLogo } = useApp();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<CustomExam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  /** Shows the error; a lost session sends the teacher back to the sign-in card. */
  const report = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) setIsTeacher(false);
      toast(errorMessage(err), "error");
    },
    [toast, setIsTeacher]
  );

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<{ questions: Question[]; exams: CustomExam[]; submissions: Submission[] }>("/api/teacher/data");
      setQuestions(d.questions);
      setExams(d.exams);
      setSubmissions(d.submissions);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.status === 401) setIsTeacher(false);
    } finally {
      setLoading(false);
    }
  }, [setIsTeacher]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const value = useMemo<TeacherDataValue>(
    () => ({
      loading,
      error,
      reload,
      questions,
      exams,
      submissions,
      async saveQuestions(ops) {
        try {
          setQuestions((await api<{ questions: Question[] }>("/api/teacher/questions", ops)).questions);
          void refreshCatalog();
          return true;
        } catch (err) {
          report(err);
          return false;
        }
      },
      async saveExam(exam) {
        try {
          setExams((await api<{ exams: CustomExam[] }>("/api/teacher/exams", { upsert: exam })).exams);
          void refreshCatalog();
          return true;
        } catch (err) {
          report(err);
          return false;
        }
      },
      async removeExam(id) {
        try {
          setExams((await api<{ exams: CustomExam[] }>("/api/teacher/exams", { remove: id })).exams);
          void refreshCatalog();
          return true;
        } catch (err) {
          report(err);
          return false;
        }
      },
      async removeSubmissions(ids, pin) {
        try {
          await api("/api/teacher/submissions", { remove: ids, pin });
          const gone = new Set(ids);
          setSubmissions((list) => list.filter((s) => !gone.has(s.id)));
          return null;
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) setIsTeacher(false);
          return errorMessage(err);
        }
      },
      async addSubmissions(subs) {
        try {
          const { added } = await api<{ added: Submission[] }>("/api/teacher/submissions", { add: subs });
          setSubmissions((list) => mergeById(list, added));
          return added.length;
        } catch (err) {
          report(err);
          return 0;
        }
      },
      async markAnswer(id, qId, mark) {
        try {
          const { updated } = await api<{ updated: Submission[] }>("/api/teacher/submissions", { override: { id, qId, mark } });
          setSubmissions((list) => mergeById(list, updated));
          return updated[0] ?? null;
        } catch (err) {
          report(err);
          return null;
        }
      },
      async regrade() {
        try {
          const { updated, raised } = await api<{ updated: Submission[]; raised: number }>("/api/teacher/submissions", { regrade: true });
          setSubmissions((list) => mergeById(list, updated));
          return { updated: updated.length, raised };
        } catch (err) {
          report(err);
          return null;
        }
      },
      async saveSettings(s) {
        try {
          await api("/api/teacher/settings", s);
          if (s.logo !== undefined) setLogo(s.logo);
          return true;
        } catch (err) {
          report(err);
          return false;
        }
      },
    }),
    [loading, error, reload, questions, exams, submissions, report, refreshCatalog, setLogo, setIsTeacher]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
