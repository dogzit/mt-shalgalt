import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { INITIAL_QUESTIONS } from "@/lib/data/questions";

let client: NeonQueryFunction<false, false> | null = null;

export function sql(): NeonQueryFunction<false, false> {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL тохируулаагүй байна.");
    client = neon(url);
  }
  return client;
}

let ready: Promise<void> | null = null;

/** Creates the tables on first use and fills an empty question bank with the original questions. */
export function ensureReady(): Promise<void> {
  ready ??= (async () => {
    const db = sql();
    await db.transaction([
      db`create table if not exists mt_questions (
        id text primary key,
        data jsonb not null,
        sort_order double precision not null default 0,
        updated_at timestamptz not null default now())`,
      db`create table if not exists mt_exams (
        id text primary key,
        data jsonb not null,
        created_at timestamptz not null default now())`,
      db`create table if not exists mt_submissions (
        id text primary key,
        exam_id text not null,
        class_group text not null,
        data jsonb not null,
        created_at timestamptz not null default now())`,
      db`create index if not exists mt_submissions_exam_idx on mt_submissions (exam_id)`,
      db`create index if not exists mt_submissions_group_idx on mt_submissions (class_group)`,
      db`create table if not exists mt_settings (key text primary key, value text not null)`,
      db`create table if not exists mt_login_attempts (ip text not null, at timestamptz not null default now())`,
      db`create index if not exists mt_login_attempts_idx on mt_login_attempts (ip, at)`,
    ]);
    const [{ n }] = (await db`select count(*)::int as n from mt_questions`) as { n: number }[];
    if (n === 0) {
      await db`insert into mt_questions (id, data, sort_order)
        select x->>'id', x, ord - 1
        from jsonb_array_elements(${JSON.stringify(INITIAL_QUESTIONS)}::jsonb) with ordinality as t(x, ord)
        on conflict (id) do nothing`;
    }
  })().catch((err) => {
    ready = null; // retry on the next request
    throw err;
  });
  return ready;
}
