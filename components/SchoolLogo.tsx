"use client";

import { useApp } from "@/components/AppProvider";

/** The School No. 3 crest, redrawn from the original inline SVG. */
export function SchoolCrest({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 265" xmlns="http://www.w3.org/2000/svg" className={`${className} drop-shadow-sm`} aria-label="3-р сургуулийн бамбай">
      <defs>
        <path id="crestBottomArc" d="M 32,188 A 82,82 0 0,0 188,188" />
      </defs>
      <path d="M 14,10 L 206,10 L 206,162 C 206,216 163,254 110,254 C 57,254 14,216 14,162 Z" fill="#0052A5" stroke="#ffffff" strokeWidth="3" />
      <text x="110" y="45" fill="#FFFFFF" fontFamily="Inter, Noto Sans, sans-serif" fontWeight="900" fontSize="20.5" textAnchor="middle" letterSpacing="0.8">
        НИЙСЛЭЛИЙН
      </text>
      <path
        d="M 42,66 Q 76,58 110,73 Q 144,58 178,66 L 178,164 L 146,164 M 42,66 L 42,164 L 74,164"
        fill="none" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"
      />
      <circle cx="81" cy="96" r="6.5" fill="#E11D48" />
      <path d="M 66,105 Q 81,112 95,101 Q 91,128 93,149 Q 84,126 66,105 Z" fill="#E11D48" />
      <circle cx="139" cy="96" r="6.5" fill="#16A34A" />
      <path d="M 154,105 Q 139,112 125,101 Q 129,128 127,149 Q 136,126 154,105 Z" fill="#16A34A" />
      <circle cx="110" cy="84" r="7.5" fill="#FACC15" />
      <path d="M 88,92 Q 110,104 132,92 L 110,148 Z" fill="#FACC15" />
      <rect x="78" y="148" width="17" height="46" rx="4" fill="#FFFFFF" />
      <rect x="101.5" y="152" width="17" height="46" rx="4" fill="#FFFFFF" />
      <rect x="125" y="148" width="17" height="46" rx="4" fill="#FFFFFF" />
      <text fill="#FFFFFF" fontFamily="Inter, Noto Sans, sans-serif" fontWeight="900" fontSize="22.5" letterSpacing="2.2">
        <textPath href="#crestBottomArc" startOffset="50%" textAnchor="middle">
          СУРГУУЛЬ
        </textPath>
      </text>
    </svg>
  );
}

/** Custom uploaded logo if the teacher set one, otherwise the crest. */
export function SchoolLogo({ className = "w-12 h-14" }: { className?: string }) {
  const logo = useApp().catalog?.logo;
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="3-р сургуулийн лого" className={`${className} object-contain rounded-lg`} />;
  }
  return (
    <div className={className}>
      <SchoolCrest />
    </div>
  );
}
