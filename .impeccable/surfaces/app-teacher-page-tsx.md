---
version: 1
slug: "app-teacher-page-tsx"
primary_target: "app/teacher/page.tsx"
related_targets: ["app/(student)/page.tsx"]
---

# Surface brief: student exam + teacher dashboard

Scope: the whole web app — student exam flow (home, exam, result) and the teacher area (matrix, analytics, exams, question bank, curriculum, settings, login). Mode: Operate.

Audience and job: grade 6–12 students in the school computer lab sitting a timed IT exam; IT teachers who need to see which questions failed, produce I–VIII reports, find students needing help, and build/run exams. Constraints: crest + school blue #0052A5 are binding; Mongolian Cyrillic; desktop-first for students; teacher PIN default bagsh2026 with a reminder to change it.

## Direction contract

THESIS: The squared school notebook is the working surface: every answer is one square on the page, and the teacher reads and corrects it the way they mark a notebook, in red pen. Refuses the white-card SaaS dashboard of KPI tiles and the gradient-hero student landing.

OWN-WORLD: School-blue rail and ink (#0052A5) on a pale paper ground (#F6F9FF) under a faint 20px graph grid (#DFE8F6); white sheets carrying a red margin rule (#E5484D) that separates the margin (question numbers, names) from the writing area; answer squares on the grid module filled in crest green / yellow / red tints; teacher overrides as a red-pen ring; Golos Text throughout, Caveat only for red-pen marks; the crest heads the rail.

STORY: Students meet one question per sheet, its number large in the margin, answered squares filling blue and the next unanswered one signed; they submit and get the page back marked in red pen with their level. Teachers open the matrix, see which column runs red, re-teach that question, circle a written answer to correct it, and export the register.

FIRST VIEWPORT: Teacher: blue rail at left (crest, six tasks with counts, sign-out); graph ground; title, exam select and actions in one row; a summary line of four large figures; the matrix sheet below with names in the margin and answer squares to the right. Student home: seven grade squares, then exam choice beside the name sheet whose start button sits at its foot.

FORM: Дөрвөлжин дэвтэр (squared notebook), position 3 of the ordered list; seed:7822bb960253be77. Raises: airport signs (fixed "next unanswered" sign), dark console (isolated outline-only destructive actions), event catalog (edge-to-edge cells), grid specimen (whole-cell snapping), type specimen (hierarchy by scale, no boxes).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
