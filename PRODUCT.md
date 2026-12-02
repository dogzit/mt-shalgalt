# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Students, grades 6–12** of Нийслэлийн Ерөнхий Боловсролын 3 дугаар сургууль (Ulaanbaatar). They take Information Technology (Мэдээллийн технологи) term and year-end exams, mostly in the **school computer lab** on desktop/laptop screens with a mouse, under a 40-minute timer (teacher-made exams set their own time).
- **IT teachers** (МТ-ийн заах аргын нэгдэл). After an exam they need to: see which questions the class failed (question-by-question matrix) so they can re-teach; produce official grade reports (I–VIII levels, Excel/print) for the school administration; find students and skills that need extra help; and write questions, build new exams, and open/close them. All four jobs were confirmed as important.

## Product Purpose

One place where students sit the school's IT exams and teachers get every result, graded automatically, broken down by question, skill (curriculum code), class section, and the national I–VIII level scale. Success: a teacher can run an exam for a whole class and, minutes later, know which questions and skills to re-teach and hand in a report.

## Positioning

Built around this school's own IT curriculum for grades 6–12 (skill codes such as 8.2а, terms 1–3 plus year-end), its class sections (6–9: А–Е, 10–12: А–Д), parallel А/Б variants, and the 8-level I–VIII grading scale where VIII is 90–100%. The question-by-question matrix (from the teacher's earlier "3 (4).html" page) is the teacher's central tool.

## Operating Context

- Exams run in a computer lab lesson; students type their name, pick grade, section, term or teacher-made exam, and variant; question and option order is shuffled per student.
- Question types: single choice, multiple choice, written answer (нөхөх), matching, and a candy-sorting categorisation task.
- Written answers are graded leniently (Cyrillic/Latin spellings, synonyms, suffixes, small typos); teachers can override any answer by hand and re-grade after editing accepted answers.
- Teachers export Excel/CSV, print reports with a signature block, and keep JSON backups.
- Data lives in a Neon Postgres database; grading happens on the server; students never receive answers.

## Capabilities and Constraints

- Next.js 16 (App Router, Cache Components) + Tailwind CSS v4; Golos Text font for Mongolian Cyrillic (Ө, Ү).
- Interface language: Mongolian (Cyrillic).
- Teacher area protected by a PIN (default `bagsh2026`, changeable in settings), with lockout after repeated wrong tries.
- Not deployed yet; intended for Vercel like the teacher's other tools.

## Brand Commitments

- Keep the **School No. 3 crest** (blue shield with red, yellow and green figures, "НИЙСЛЭЛИЙН … СУРГУУЛЬ") and **school blue (#0052A5)** as the identity. Everything else about the look is open.

## Evidence on Hand

- 77 real questions with curriculum codes (lib/data/questions.ts) and the 6–12 IT curriculum (lib/data/curriculum-data.ts).
- No real student results yet; demo results are generated on request and must stay labelled as demo.
- No photographs or other brand assets beyond the crest.

## Product Principles

1. The teacher's question-by-question view comes first: every screen should help answer "what did the class not understand?"
2. Students in a lab lesson must never be confused or lose answers: one clear task per screen, visible time, safe submit.
3. Official numbers (I–VIII levels, scores, Excel/print) must be exact and printable.
4. Fair and lenient grading: a correct idea written differently still counts, and the teacher has the last word.

## Accessibility & Inclusion

- Mongolian Cyrillic throughout; large, legible text for students aged 11–18 on lab monitors; keyboard-usable exam controls.
