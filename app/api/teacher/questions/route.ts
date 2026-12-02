import { deleteQuestions, listQuestions, replaceQuestions, upsertQuestions } from "@/lib/server/repo";
import { validQuestion } from "@/lib/server/validate";
import { fail, handle, ok, readJson, teacherOnly } from "@/lib/server/http";
import type { Question } from "@/lib/types";

interface Body {
  upsert?: Question[];
  remove?: string[];
  replaceAll?: Question[];
}

/** Add / edit / delete questions, or replace the whole bank (JSON import). */
export const POST = handle(async (req: Request) => {
  const denied = await teacherOnly();
  if (denied) return denied;
  const body = await readJson<Body>(req, 8_000_000);
  if (!body) return fail("Хүсэлт буруу эсвэл хэт том байна (зураг багасгана уу).", 413);

  if (body.replaceAll) {
    if (!Array.isArray(body.replaceAll) || body.replaceAll.length === 0 || !body.replaceAll.every(validQuestion)) {
      return fail("JSON файлын асуултын бүтэц буруу байна.");
    }
    await replaceQuestions(body.replaceAll);
  }
  if (body.upsert) {
    if (!Array.isArray(body.upsert) || !body.upsert.every(validQuestion)) return fail("Асуултын мэдээлэл дутуу эсвэл буруу байна.");
    await upsertQuestions(body.upsert);
  }
  if (body.remove) {
    if (!Array.isArray(body.remove) || !body.remove.every((id) => typeof id === "string")) return fail("Хүсэлт буруу байна.");
    await deleteQuestions(body.remove);
  }
  return ok({ questions: await listQuestions() });
});
