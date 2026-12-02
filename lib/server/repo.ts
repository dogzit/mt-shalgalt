import { ensureReady, sql } from "@/lib/server/db";
import type { CustomExam, Question, Submission } from "@/lib/types";
import { examIdOf } from "@/lib/matrix";

type Row<T> = { data: T };

// ---------------------------------------------------------------- questions
export async function listQuestions(): Promise<Question[]> {
  await ensureReady();
  const rows = (await sql()`select data from mt_questions order by sort_order, id`) as Row<Question>[];
  return rows.map((r) => r.data);
}

/** Updates existing questions in place; new ones go to the top of the bank, in the given order. */
export async function upsertQuestions(qs: Question[]) {
  if (qs.length === 0) return;
  await ensureReady();
  await sql()`
    insert into mt_questions (id, data, sort_order)
    select x->>'id', x,
      (select coalesce(min(sort_order), 0) from mt_questions) - (jsonb_array_length(${JSON.stringify(qs)}::jsonb) - ord + 1)
    from jsonb_array_elements(${JSON.stringify(qs)}::jsonb) with ordinality as t(x, ord)
    on conflict (id) do update set data = excluded.data, updated_at = now()`;
}

export async function deleteQuestions(ids: string[]) {
  if (ids.length === 0) return;
  await ensureReady();
  await sql()`delete from mt_questions where id = any(${ids})`;
}

export async function replaceQuestions(qs: Question[]) {
  await ensureReady();
  const db = sql();
  await db.transaction([
    db`delete from mt_questions`,
    db`insert into mt_questions (id, data, sort_order)
       select x->>'id', x, ord - 1 from jsonb_array_elements(${JSON.stringify(qs)}::jsonb) with ordinality as t(x, ord)
       on conflict (id) do nothing`,
  ]);
}

// ---------------------------------------------------------------- exams
export async function listExams(): Promise<CustomExam[]> {
  await ensureReady();
  const rows = (await sql()`select data from mt_exams order by created_at desc`) as Row<CustomExam>[];
  return rows.map((r) => r.data);
}

export async function upsertExam(exam: CustomExam) {
  await ensureReady();
  await sql()`insert into mt_exams (id, data) values (${exam.id}, ${JSON.stringify(exam)}::jsonb)
    on conflict (id) do update set data = excluded.data`;
}

export async function deleteExam(id: string) {
  await ensureReady();
  await sql()`delete from mt_exams where id = ${id}`;
}

// ---------------------------------------------------------------- submissions
export async function listSubmissions(): Promise<Submission[]> {
  await ensureReady();
  const rows = (await sql()`select data from mt_submissions order by created_at desc, id desc`) as Row<Submission>[];
  return rows.map((r) => r.data);
}

export async function listSubmissionsForGroup(classGroup: string): Promise<Submission[]> {
  await ensureReady();
  const rows = (await sql()`select data from mt_submissions where class_group = ${classGroup}`) as Row<Submission>[];
  return rows.map((r) => r.data);
}

export async function getSubmission(id: string): Promise<Submission | null> {
  await ensureReady();
  const rows = (await sql()`select data from mt_submissions where id = ${id}`) as Row<Submission>[];
  return rows[0]?.data ?? null;
}

export async function saveSubmissions(subs: Submission[]) {
  if (subs.length === 0) return;
  await ensureReady();
  const rows = subs.map((s) => ({ id: s.id, exam_id: examIdOf(s), class_group: s.classGroup, data: s }));
  await sql()`
    insert into mt_submissions (id, exam_id, class_group, data)
    select r->>'id', r->>'exam_id', r->>'class_group', r->'data'
    from jsonb_array_elements(${JSON.stringify(rows)}::jsonb) as t(r)
    on conflict (id) do update set data = excluded.data, exam_id = excluded.exam_id, class_group = excluded.class_group`;
}

export async function deleteSubmissions(ids: string[]) {
  if (ids.length === 0) return;
  await ensureReady();
  await sql()`delete from mt_submissions where id = any(${ids})`;
}

// ---------------------------------------------------------------- settings
export async function getSetting(key: string): Promise<string | null> {
  await ensureReady();
  const rows = (await sql()`select value from mt_settings where key = ${key}`) as { value: string }[];
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string | null) {
  await ensureReady();
  if (value === null) await sql()`delete from mt_settings where key = ${key}`;
  else await sql()`insert into mt_settings (key, value) values (${key}, ${value}) on conflict (key) do update set value = excluded.value`;
}

// ---------------------------------------------------------------- login attempts
const WINDOW_MINUTES = 15;
export const MAX_FAILURES = 10;

/** Wrong tries from this address in the last 15 minutes. */
export async function recentFailures(ip: string): Promise<number> {
  await ensureReady();
  const [{ n }] = (await sql()`select count(*)::int as n from mt_login_attempts
    where ip = ${ip} and at > now() - make_interval(mins => ${WINDOW_MINUTES})`) as { n: number }[];
  return n;
}

export async function recordFailure(ip: string) {
  await sql()`insert into mt_login_attempts (ip) values (${ip})`;
  await sql()`delete from mt_login_attempts where at < now() - interval '1 day'`;
}

export async function clearFailures(ip: string) {
  await sql()`delete from mt_login_attempts where ip = ${ip}`;
}
