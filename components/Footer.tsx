export function Footer() {
  return (
    <footer className="no-print border-t border-line bg-white/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-ink-soft text-center sm:text-left">
        <span>Нийслэлийн Ерөнхий Боловсролын 3 дугаар сургууль, МТ-ийн заах аргын нэгдэл</span>
        <span>
          Хөтөлбөр, сурах бичиг:{" "}
          <a href="https://econtent.edu.mn" target="_blank" rel="noreferrer" className="font-semibold text-school hover:underline">
            econtent.edu.mn
          </a>
        </span>
      </div>
    </footer>
  );
}
