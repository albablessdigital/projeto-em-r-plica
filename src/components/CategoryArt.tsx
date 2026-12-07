import type { ReactNode } from "react";

// Ilustrações originais, uma por segmento. Usadas quando o fornecedor ainda não tem foto.
const s = { fill: "none", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const art: Record<string, ReactNode> = {
  armacoes: (
    <g {...s}>
      <circle cx="115" cy="92" r="42" />
      <circle cx="205" cy="92" r="42" />
      <path d="M157 86q3-8 6 0" />
      <path d="M73 82L50 70M247 82l23-12" />
      <path d="M100 78q8-8 20-8" opacity=".5" />
    </g>
  ),
  solares: (
    <g {...s}>
      <path d="M72 70h72q4 36-14 52-20 14-44-2-18-14-14-50z" fill="currentColor" fillOpacity=".85" />
      <path d="M176 70h72q4 36-14 52-20 14-44-2-18-14-14-50z" fill="currentColor" fillOpacity=".85" />
      <path d="M144 80q16-8 32 0" />
      <path d="M72 76L48 66M248 76l24-10" />
      <circle cx="268" cy="34" r="10" />
      <path d="M268 14v-5M268 59v-5M288 34h5M243 34h-5M282 20l4-4M250 48l-4 4M282 48l4 4M250 20l-4-4" />
    </g>
  ),
  lentes: (
    <g {...s}>
      <ellipse cx="160" cy="92" rx="70" ry="48" />
      <path d="M118 78q14-22 40-24" opacity=".6" />
      <path d="M118 110q22 24 64 14" opacity=".35" />
      <circle cx="160" cy="92" r="6" fill="currentColor" />
    </g>
  ),
  acessorios: (
    <g {...s}>
      <rect x="60" y="64" width="150" height="70" rx="34" />
      <path d="M60 99h150" />
      <rect x="125" y="92" width="20" height="14" rx="4" fill="currentColor" fillOpacity=".25" />
      <path d="M228 70l36 8-8 44-36-8z" />
      <path d="M236 86l20 4M234 98l20 4" opacity=".5" />
    </g>
  ),
  gravacao: (
    <g {...s}>
      <path d="M160 24v34" />
      <rect x="140" y="58" width="40" height="22" rx="8" />
      <path d="M122 80h76v22H122z" />
      <path d="M96 138h128" />
      <path d="M118 120l8 18M202 120l-8 18" opacity=".5" />
      <path d="M130 156h20M170 156h30" opacity=".5" />
    </g>
  ),
  maquinas: (
    <g {...s}>
      <circle cx="130" cy="96" r="40" strokeWidth="9" strokeDasharray="7.3 6" strokeLinecap="butt" />
      <circle cx="130" cy="96" r="33" />
      <circle cx="130" cy="96" r="10" />
      <circle cx="218" cy="62" r="25" strokeWidth="7" strokeDasharray="6 4.8" strokeLinecap="butt" />
      <circle cx="218" cy="62" r="20" />
      <circle cx="218" cy="62" r="6" />
    </g>
  ),
  importacao: (
    <g {...s}>
      <circle cx="205" cy="82" r="48" opacity=".45" />
      <path d="M157 82h96M205 34c20 22 20 74 0 96M205 34c-20 22-20 74 0 96" opacity=".45" />
      <path d="M72 84l44-20 44 20v50l-44 20-44-20z" fill="var(--background)" />
      <path d="M72 84l44 20 44-20M116 104v50" />
    </g>
  ),
};

export function CategoryArt({ category, className = "" }: { category: string; className?: string }) {
  return (
    <div className={`grid place-items-center bg-secondary text-primary ${className}`} aria-hidden>
      <svg viewBox="0 0 320 180" className="h-full max-h-full w-full" preserveAspectRatio="xMidYMid meet">
        {art[category] ?? art["armacoes"]}
      </svg>
    </div>
  );
}
