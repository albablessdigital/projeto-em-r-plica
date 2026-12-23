import { nameChart } from "@/lib/supplier-text";

// Fornecedor sem foto: o nome vira uma mini tabela de exame de vista. O tamanho acompanha a caixa.
export function NameChart({ name, className = "" }: { name: string; className?: string }) {
  const rows = [
    { size: 62, y: 50, color: "#FFFFFF" },
    { size: 32, y: 74, color: "#C9D8EC" },
    { size: 18, y: 91, color: "var(--brand-highlight)" },
  ];
  return (
    <div className={`bg-navy ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" className="size-full">
        {nameChart(name).map((t, i) => (
          <text key={i} x="50" y={rows[i]!.y} textAnchor="middle" fill={rows[i]!.color} fontSize={rows[i]!.size} letterSpacing={i ? 3 : 0} className="font-display">
            {t}
          </text>
        ))}
      </svg>
    </div>
  );
}
