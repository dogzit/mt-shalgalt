import { deleteExam, listExams, upsertExam } from "@/lib/server/repo";
import { validExam } from "@/lib/server/validate";
import { fail, handle, ok, readJson, teacherOnly } from "@/lib/server/http";
import type { CustomExam } from "@/lib/types";

/** Create / edit / delete a teacher-made exam. Results already taken are kept. */
export const POST = handle(async (req: Request) => {
  const denied = await teacherOnly();
  if (denied) return denied;
  const body = await readJson<{ upsert?: CustomExam; remove?: string }>(req, 100_000);
  if (!body) return fail("Хүсэлт буруу байна.");

  if (body.upsert) {
    const e = body.upsert;
    if (!validExam(e)) return fail("Шалгалтын нэр, анги, хугацаа (5–240 мин) зөв эсэхийг шалгана уу.");
    if (e.questionIds.length === 0) return fail("Шалгалтад дор хаяж нэг асуулт сонгоно уу.");
    const existing = (await listExams()).find((x) => x.id === e.id);
    await upsertExam({ ...e, title: e.title.trim(), createdAt: existing?.createdAt ?? new Date().toISOString() });
  }
  if (typeof body.remove === "string") await deleteExam(body.remove);
  return ok({ exams: await listExams() });
});
