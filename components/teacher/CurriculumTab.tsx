import { ExternalLink } from "lucide-react";
import { PageHeader, Panel } from "@/components/teacher/ui";
import { CURRICULUM_DATA, GRADES } from "@/lib/curriculum";

export function CurriculumTab() {
  return (
    <>
      <PageHeader
        title="Хөтөлбөр"
        description="6–12-р ангийн Мэдээллийн технологийн хичээлийн улирал бүрийн эзэмших чадвар. Асуулт бүр эдгээр кодын аль нэгэнд хамаарна."
        actions={
          <a
            href="https://econtent.edu.mn"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white text-ink border border-line hover:bg-paper"
          >
            <ExternalLink className="w-4 h-4" />
            econtent.edu.mn
          </a>
        }
      />
      <div className="space-y-4">
        {GRADES.map((g) => {
          const gd = CURRICULUM_DATA[g];
          return (
            <Panel
              key={g}
              title={gd.title}
              description={`${g <= 9 ? "А–Е, 6 бүлэг" : "А–Д, 5 бүлэг"}. ${gd.subtitle}`}
              actions={
                <a href={gd.bookUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-school hover:underline">
                  Сурах бичиг
                </a>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((t) => (
                  <div key={t}>
                    <h3 className="text-sm font-bold text-ink mb-2">{t}-р улирал</h3>
                    <ul className="space-y-1.5">
                      {(gd.terms[t] || []).map((u) => (
                        <li key={u.code} className="text-sm text-ink leading-snug">
                          <span className="font-bold text-school tabular-nums mr-1.5">{u.code}</span>
                          {u.desc}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
