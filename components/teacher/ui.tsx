"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Building blocks shared by every page, so the whole app keeps one rhythm. */

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] sm:text-[2rem] font-extrabold tracking-[-0.02em] text-ink leading-tight text-balance">{title}</h1>
        {description && <p className="text-[15px] text-ink-soft mt-1.5 max-w-[68ch] leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

/** A white notebook sheet. `margin` draws the red margin rule at that many pixels from the left. */
export function Panel({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "p-5 sm:p-6",
  margin,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  margin?: number;
}) {
  return (
    <section
      className={`sheet ${margin ? "margin-rule" : ""} ${className}`}
      style={margin ? ({ "--margin": `${margin}px` } as React.CSSProperties) : undefined}
    >
      {(title || actions) && (
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-grid flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] font-bold text-ink leading-snug">{title}</h2>}
            {description && <p className="text-sm text-ink-soft mt-0.5 max-w-[80ch]">{description}</p>}
          </div>
          {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-school text-white border border-school hover:bg-school-dark hover:border-school-dark shadow-[0_1px_2px_rgb(0_59_122/0.25)]",
  secondary: "bg-white text-ink border border-line hover:border-[#9fb2cf] hover:bg-paper",
  ghost: "text-school border border-transparent hover:bg-school-tint",
  // Destructive actions stay outline-only and quiet until hovered.
  danger: "bg-white text-pen border border-[#f3c4c8] hover:bg-bad hover:border-pen",
  success: "bg-crest-green text-white border border-crest-green hover:brightness-95 shadow-[0_1px_2px_rgb(20_83_45/0.25)]",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; icon?: ReactNode }) {
  const sizes = { sm: "h-8 px-3 text-[13px]", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,color,filter] duration-150 disabled:opacity-50 disabled:pointer-events-none ${sizes[size]} ${VARIANTS[variant]} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}

/** A row of mutually exclusive options. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "md",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 p-1 rounded-[10px] bg-school-tint/70 border border-line">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`rounded-md font-semibold transition-colors ${size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-sm"} ${
              active ? "bg-white text-school shadow-[0_1px_2px_rgb(20_33_61/0.12)]" : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Key figures as one line of large numbers: hierarchy by scale, no boxes. */
export function StatBand({ items }: { items: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }[] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4 px-1">
      {items.map((it) => (
        <div key={it.label} className="min-w-[7rem]">
          <dt className="text-[13px] font-medium text-ink-soft">{it.label}</dt>
          <dd className={`text-[2.25rem] leading-none mt-1.5 font-extrabold tracking-[-0.02em] tabular-nums ${it.tone ?? "text-ink"}`}>{it.value}</dd>
          {it.sub && <dd className="text-xs text-ink-soft mt-1">{it.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

export const fieldCls =
  "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-[#7d8aa3] focus:outline-none focus:border-school focus:ring-2 focus:ring-school/20 transition-[border-color,box-shadow]";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold text-ink mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-soft mt-1">{hint}</span>}
    </label>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="py-14 px-6 text-center">
      <p className="text-base font-bold text-ink">{title}</p>
      {children && <p className="text-sm text-ink-soft mt-1.5 max-w-[56ch] mx-auto leading-relaxed">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/** The teacher's red-pen ring, drawn around something marked by hand. */
export function PenRing({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={`pointer-events-none absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] overflow-visible ${className}`}>
      <path
        d="M 52 4 C 82 3, 97 22, 96 50 C 95 79, 76 97, 48 96 C 20 95, 3 78, 4 49 C 5 24, 22 6, 58 7"
        fill="none"
        stroke="var(--color-margin)"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Small state chips in the crest colours. */
export const TONE = {
  correct: "bg-ok text-ok-ink",
  partial: "bg-half text-half-ink",
  incorrect: "bg-bad text-bad-ink",
  missing: "bg-paper text-[#8a96ad]",
} as const;
