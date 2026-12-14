import { useId } from "react";
import { brand } from "@/config/brand";

// Símbolo Óptica Hub (refinamento aprovado por Júnior em 2026-12-14):
// monograma OH azul com gradiente e efeito de lente sobre azul-marinho.
// O "O" é a lente (anéis concêntricos), o "H" nasce da meia-lua à direita
// ligada pela barra horizontal.
export function LogoMark({ className = "size-10" }: { className?: string }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={brand.name} className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={brand.colors.logoGradient[0]} />
          <stop offset="45%" stopColor={brand.colors.logoGradient[1]} />
          <stop offset="100%" stopColor={brand.colors.logoGradient[2]} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="26" fill={brand.colors.logoBackground} />
      <circle cx="44" cy="60" r="30" fill="none" stroke={`url(#${gradientId})`} strokeWidth="12" />
      <circle cx="44" cy="60" r="19" fill="none" stroke={brand.colors.logoLens} strokeOpacity="0.45" strokeWidth="3" />
      <circle cx="44" cy="60" r="12" fill="none" stroke={brand.colors.logoLens} strokeOpacity="0.28" strokeWidth="3" />
      <path
        d="M82 30 A34 34 0 0 1 82 90"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line x1="62" y1="60" x2="99" y2="60" stroke={brand.colors.logoGradient[1]} strokeWidth="11" strokeLinecap="round" />
    </svg>
  );
}
