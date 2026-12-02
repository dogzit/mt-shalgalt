import type { Metadata } from "next";
import { TeacherPortal } from "@/components/teacher/TeacherPortal";

export const metadata: Metadata = { title: "Багшийн самбар — МТ Шалгалт" };

export default function TeacherPage() {
  return <TeacherPortal />;
}
