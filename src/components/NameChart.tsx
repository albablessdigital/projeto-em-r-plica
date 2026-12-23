import { chartLayout, chartLines } from "@/lib/name-chart";

const colors = ["#FFFFFF", "#C9D8EC", "var(--brand-highlight)"];

// Fornecedor sem foto. text = palavras escritas no admin (Sem foto); sem elas, usa o nome.
export function NameChart({ name, text, className = "" }: { name: string; text?: string | null | undefined; className?: string }) {
  return (
    <div className={`bg-navy ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" className="size-full">
        {chartLayout(chartLines(name, text)).map((r, i) => (
          // O espaço extra entre letras também entra depois da última: metade dele recentraliza.
          <text key={i} x={50 + r.gap / 2} y={r.y} textAnchor="middle" fill={colors[i]} fontSize={r.size} letterSpacing={r.gap} className="font-display">
            {r.text}
          </text>
        ))}
      </svg>
    </div>
  );
}
