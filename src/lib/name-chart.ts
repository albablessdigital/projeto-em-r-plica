// Fornecedor sem foto: o nome vira uma mini tabela de exame de vista, em até 3 linhas.
export const CHART_LINES = 3;
export const CHART_MAX = 14; // letras por linha

const skip = new Set(["de", "da", "do", "das", "dos", "e", "a", "o", "fornecedor"]);

/** Sugestão automática: a primeira letra e as duas primeiras palavras do nome, inteiras. */
export function defaultChart(name: string): string[] {
  const words = name
    .replace(/\(.*?\)/g, " ")
    .split(/[\s\-–—/]+/)
    .filter((w) => /[\p{L}\d]/u.test(w) && !skip.has(w.toLowerCase()));
  const list = words.length ? words : [name.trim() || "?"];
  const first = [...list[0]!].find((c) => /[\p{L}\d]/u.test(c));
  if (!first) return ["?"];
  const lines = [...list[0]!].length === 1 ? list.slice(0, CHART_LINES) : [first, ...list.slice(0, CHART_LINES - 1)];
  return lines.map(clean);
}

const clean = (t: string) => [...t.trim().toUpperCase()].slice(0, CHART_MAX).join("");

/** O que a administradora escreveu, uma linha por palavra. Vazio = usa a sugestão. */
export function chartLines(name: string, custom?: string | null): string[] {
  const lines = (custom ?? "").split("\n").map(clean).filter(Boolean).slice(0, CHART_LINES);
  return lines.length ? lines : defaultChart(name);
}

// Largura aproximada de cada letra na Rokkitt, em relação ao tamanho.
const em = (c: string) => (/[MW]/.test(c) ? 0.95 : /[IJ.,'’]/.test(c) ? 0.42 : c === " " ? 0.28 : 0.72);

export interface ChartRow {
  text: string;
  size: number;
  y: number; // linha de base
  gap: number; // espaço entre letras
}

/** Coloca as linhas numa caixa de 100 x 100: cada uma menor que a de cima, e nenhuma passa da borda. */
export function chartLayout(lines: string[]): ChartRow[] {
  const base = [62, 32, 21];
  let above = Infinity;
  const rows = lines.slice(0, CHART_LINES).map((text, i) => {
    const chars = [...text];
    const spacing = chars.length > 1 ? 0.09 : 0;
    const wide = chars.reduce((a, c) => a + em(c), 0) + spacing * (chars.length - 1);
    const size = Math.min(base[i]!, 84 / wide, above * 0.88);
    above = size;
    return { text, size, gap: size * spacing };
  });
  const cap = 0.62; // altura da maiúscula
  const space = 9;
  const total = rows.reduce((a, r) => a + r.size * cap, 0) + space * (rows.length - 1);
  let y = (100 - total) / 2;
  return rows.map((r) => {
    y += r.size * cap;
    const row = { ...r, y };
    y += space;
    return row;
  });
}
