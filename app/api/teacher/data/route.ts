import { connection } from "next/server";
import { listExams, listQuestions, listSubmissions } from "@/lib/server/repo";
import { handle, ok, teacherOnly } from "@/lib/server/http";

/** Everything the teacher dashboard shows. */
const teacherData = handle(async () => {
  const denied = await teacherOnly();
  if (denied) return denied;
  const [questions, exams, submissions] = await Promise.all([listQuestions(), listExams(), listSubmissions()]);
  return ok({ questions, exams, submissions });
});

// connection() marks the route as per-request; it stays outside the error wrapper so Next can see it.
export async function GET() {
  await connection();
  return teacherData();
}
