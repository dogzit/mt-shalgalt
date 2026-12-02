"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { SchoolLogo } from "@/components/SchoolLogo";

export function Header() {
  const { isTeacher, studentView, setStudentView, toast } = useApp();
  const inExam = studentView === "exam";

  return (
    <header className="no-print bg-white border-b border-line sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (inExam ? toast("Шалгалт явагдаж байна. Эхлээд дуусгана уу.", "error") : setStudentView("home"))}
          className="flex items-center gap-3 text-left min-w-0"
        >
          <SchoolLogo className="w-9 h-11 shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block text-sm font-bold text-ink truncate">Нийслэлийн ЕБ-ын 3 дугаар сургууль</span>
            <span className="block text-xs text-ink-soft truncate">Мэдээллийн технологийн шалгалт</span>
          </span>
        </button>
        {inExam ? (
          <span className="hidden sm:inline text-xs font-medium text-ink-soft">Шалгалт явагдаж байна</span>
        ) : (
          <Link
            href="/teacher"
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg text-sm font-semibold text-school hover:bg-school-tint transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            {isTeacher ? "Багшийн самбар" : "Багш"}
          </Link>
        )}
      </div>
    </header>
  );
}
