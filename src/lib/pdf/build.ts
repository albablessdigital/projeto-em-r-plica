import { jsPDF } from "jspdf";
import { brand, supplierMessage, whatsappLink } from "@/config/brand";
import { chartLayout, chartLines } from "@/lib/name-chart";
import { formatPhone, waDigits, type Phone } from "@/lib/supplier-model";

export interface PdfSupplier {
  name: string;
  category: string; // rótulo curto, já na ordem das categorias
  place: string;
  sells: string;
  description: string;
  payments: string;
  address: string;
  phones: Phone[];
  chartText?: string | null; // palavras no lugar da foto
  photo: string | null; // endereço da foto; vira imagem antes de montar
}
export interface PdfData {
  buyer: string;
  edition: string;
  total: number; // quantos existem no app
  suppliers: PdfSupplier[];
}
export interface PdfAssets {
  rokkitt: string; // base64
  inter: string;
  interBold: string;
  logo: string; // data URL
  photos: (string | null)[]; // data URL JPEG, na ordem de suppliers
}

const NAVY = brand.colors.text;
const BLUE = brand.colors.primary;
const GREEN = brand.colors.whatsapp;
const LIGHT = brand.colors.highlight;
const GRAY = "#55637A";
const RULE = "#D3DBE6";
const PALE = "#E7EDF5";
export const PER_PAGE = 5;
const W = 210;
const H = 297;

type Font = "R" | "I" | "B";

export function buildPdf(data: PdfData, assets: PdfAssets): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  for (const [file, name, b64] of [["r.ttf", "R", assets.rokkitt], ["i.ttf", "I", assets.inter], ["b.ttf", "B", assets.interBold]] as const) {
    doc.addFileToVFS(file, b64);
    doc.addFont(file, name, "normal");
  }
  doc.setProperties({ title: `${brand.name}: ${data.suppliers.length} fornecedores para ótica`, author: brand.name });

  const put = (t: string, x: number, y: number, font: Font, size: number, color: string, align: "left" | "center" | "right" = "left") => {
    doc.setFont(font, "normal").setFontSize(size).setTextColor(color);
    doc.text(t, x, y, { align });
  };
  const width = (t: string, font: Font, size: number) => doc.setFont(font, "normal").setFontSize(size).getTextWidth(t);
  const fit = (t: string, font: Font, size: number, max: number) => {
    if (width(t, font, size) <= max) return t;
    let s = t;
    while (s.length > 1 && width(`${s}…`, font, size) > max) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  };
  const wrap = (t: string, font: Font, size: number, max: number, lines: number) => {
    doc.setFont(font, "normal").setFontSize(size);
    const all = doc.splitTextToSize(t, max) as string[];
    if (all.length <= lines) return all;
    return [...all.slice(0, lines - 1), fit(all.slice(lines - 1).join(" "), font, size, max)];
  };
  const footer = (n: number) => {
    put("Exemplar de ", 14, 287, "I", 9.5, GRAY);
    put(fit(data.buyer, "B", 9.5, 90), 14 + width("Exemplar de ", "I", 9.5), 287, "B", 9.5, GRAY);
    put(brand.domain, 125, 287, "I", 9.5, GRAY, "center");
    put(String(n), 190, 287, "B", 9.5, GRAY, "right");
  };

  // ---------- capa: a tabela do exame de vista ----------
  doc.setFillColor(NAVY).rect(0, 0, W, H, "F");
  doc.addImage(assets.logo, "JPEG", 55, 12, 100, 100, "logo", "FAST");
  const chart = (n: number, t: string, y: number, size: number, space: number) => {
    const s = t.toUpperCase();
    const gap = size * 0.3528 * space;
    doc.setFont("R", "normal").setFontSize(size).setTextColor("#FFFFFF");
    const widths = [...s].map((c) => doc.getTextWidth(c));
    let x = (W - widths.reduce((a, b) => a + b, 0) - gap * (s.length - 1)) / 2;
    [...s].forEach((c, i) => {
      if (c !== " ") doc.text(c, x, y);
      x += widths[i]! + gap;
    });
    const mid = y - size * 0.09;
    put(String(n), 15, mid, "I", 10, "#8FA6C6");
    put(String(n), 195, mid, "I", 10, "#8FA6C6", "right");
  };
  const [first = "", ...rest] = brand.name.split(" ");
  chart(1, first, 144, 104, 0.07);
  chart(2, rest.join(" "), 178, 84, 0.3);
  doc.setFillColor(BLUE).rect(15, 190, 90, 1.4, "F");
  doc.setFillColor(LIGHT).rect(105, 190, 90, 1.4, "F");
  chart(3, "Quem vende", 212, 50, 0.14);
  chart(4, "para ótica num", 228, 33, 0.16);
  chart(5, "lugar só", 241, 25, 0.2);
  chart(6, `${data.suppliers.length} fornecedores`, 252.5, 17.5, 0.24);
  put("Exemplar de ", 15, 285, "I", 11.5, "#C9D8EC");
  put(fit(data.buyer, "B", 11.5, 90), 15 + width("Exemplar de ", "I", 11.5), 285, "B", 11.5, "#FFFFFF");
  put(data.edition, 195, 285, "I", 11.5, "#C9D8EC", "right");

  // ---------- índice ----------
  const cats = [...new Set(data.suppliers.map((s) => s.category))];
  const pageOf = (i: number) => 3 + Math.floor(i / PER_PAGE);
  doc.addPage();
  put("Índice", 14, 24, "R", 36, NAVY);
  put(`${data.suppliers.length} dos ${data.total} fornecedores do site. Toque no nome para ir à página.`, 14, 32, "I", 11, GRAY);
  let x = 14;
  let y = 44;
  const colW = 84;
  const bottom = 278;
  for (const c of cats) {
    if (y > 44) y += 5;
    if (y + 17 > bottom) [x, y] = [x + colW + 14, 44];
    put(c, x, y, "R", 19, NAVY);
    doc.setDrawColor(BLUE).setLineWidth(0.4).line(x, y + 2, x + colW, y + 2);
    y += 9;
    data.suppliers.forEach((s, i) => {
      if (s.category !== c) return;
      if (y > bottom) [x, y] = [x + colW + 14, 44];
      const name = fit(s.name.replace(/\s*\(.*\)\s*$/, "") || s.name, "I", 12, colW - 12);
      put(name, x, y, "I", 12, NAVY);
      const from = x + width(name, "I", 12) + 1.5;
      doc.setDrawColor("#9FB0C6").setLineWidth(0.2).setLineDashPattern([0.3, 0.7], 0).line(from, y, x + colW - 7, y).setLineDashPattern([], 0);
      put(String(pageOf(i)), x + colW, y, "B", 12, BLUE, "right");
      doc.link(x, y - 5, colW, 6.8, { pageNumber: pageOf(i) });
      y += 6.75;
    });
  }
  footer(2);

  // ---------- fornecedores ----------
  const firstPage = new Map(cats.map((c) => [c, pageOf(data.suppliers.findIndex((s) => s.category === c))]));
  for (let p = 0; p * PER_PAGE < data.suppliers.length; p++) {
    const group = data.suppliers.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
    const here = [...new Set(group.map((s) => s.category))];
    doc.addPage();
    const title = here.length > 1 ? `${here[0]}${here.slice(1, -1).map((c) => `, ${c.toLowerCase()}`).join("")} e ${here.at(-1)!.toLowerCase()}` : here[0]!;
    const size = width(title, "R", 36) > 172 ? 26 : 36;
    put(fit(title, "R", size, 176), 14, 24, "R", size, NAVY);
    const hint = "Botão verde abre o WhatsApp.";
    const used = width(title, "R", size);
    if (used + width(hint, "I", 11) < 168) put(hint, 14 + used + 5, 24, "I", 11, GRAY);
    doc.setDrawColor(BLUE).setLineWidth(0.8).line(14, 29.5, 190, 29.5);
    group.forEach((s, i) => card(s, assets.photos[p * PER_PAGE + i] ?? null, 30 + i * 50.5, i < group.length - 1, here.length > 1));
    tabs(here);
    footer(3 + p);
  }
  return doc;

  function tabs(on: string[]) {
    const h = (238 - 1.5 * (cats.length - 1)) / cats.length;
    cats.forEach((c, i) => {
      const top = 36 + i * (h + 1.5);
      const active = on.includes(c);
      doc.setFillColor(active ? NAVY : PALE).roundedRect(201, top, 14, h, 2, 2, "F");
      doc.setFont(active ? "B" : "I", "normal").setFontSize(10).setTextColor(active ? "#FFFFFF" : GRAY);
      doc.text(c, 206.7, top + h / 2 + doc.getTextWidth(c) / 2, { angle: 90 });
      doc.link(201, top, 9, h, { pageNumber: firstPage.get(c)! });
    });
  }

  function card(s: PdfSupplier, photo: string | null, top: number, line: boolean, showCategory: boolean) {
    const mid = top + 25.2;
    if (photo) doc.addImage(photo, "JPEG", 14, mid - 19, 32, 38, undefined, "FAST");
    else {
      doc.setFillColor(NAVY).rect(14, mid - 19, 32, 38, "F");
      const k = 0.32; // caixa de 100 x 100 em 32 mm
      chartLayout(chartLines(s.name, s.chartText)).forEach((r, i) => {
        const size = (r.size * k) / 0.3528;
        const gap = r.gap * k;
        const chars = [...r.text];
        let x = 30 - (chars.reduce((a, c) => a + width(c, "R", size), 0) + gap * (chars.length - 1)) / 2;
        for (const c of chars) {
          if (c !== " ") put(c, x, mid - 16 + r.y * k, "R", size, i === 0 ? "#FFFFFF" : i === 1 ? "#C9D8EC" : LIGHT);
          x += width(c, "R", size) + gap;
        }
      });
    }

    const tx = 50.5;
    const tw = 95;
    const F = 9.8;
    const LH = 4.45;
    const nameLines = wrap(s.name, "R", 17, tw, 2);
    const pairs = [["Vende: ", s.sells], ["Paga com: ", s.payments]] as const;
    const blocks = pairs.filter(([, v]) => v).map(([k, v]) => ({ k, lines: labelled(k, v, tw, F) }));
    const about = s.description ? wrap(s.description, "I", F, tw, 2) : [];
    const addr = s.address ? wrap(s.address, "I", F, tw, 2) : [];
    const n = about.length + blocks.reduce((a, b) => a + b.lines.length, 0) + addr.length;
    const parts = (about.length ? 1 : 0) + blocks.length + (addr.length ? 1 : 0);
    const total = nameLines.length * 6 + 5 + n * LH + parts * 0.8;
    let cy = mid - total / 2 + 4.6;
    for (const l of nameLines) {
      put(l, tx, cy, "R", 17, NAVY);
      cy += 6;
    }
    cy -= 0.9;
    put([s.place, showCategory ? s.category : ""].filter(Boolean).join(" · "), tx, cy, "B", 10.5, BLUE);
    cy += 5;
    for (const l of about) {
      put(l, tx, cy, "I", F, NAVY);
      cy += LH;
    }
    if (about.length) cy += 0.8;
    for (const b of blocks) {
      put(b.k, tx, cy, "B", F, NAVY);
      b.lines.forEach((l, i) => {
        put(l, i === 0 ? tx + width(b.k, "B", F) : tx, cy, "I", F, NAVY);
        cy += LH;
      });
      cy += 0.8;
    }
    if (addr.length) {
      const a0 = cy;
      for (const l of addr) {
        put(l, tx, cy, "I", F, GRAY);
        cy += LH;
      }
      doc.link(tx, a0 - 3.5, tw, addr.length * LH, { url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}` });
    }

    const phones = s.phones.slice(0, 5);
    const bh = phones.length > 4 ? 7.4 : 9.5;
    let by = mid - (phones.length * bh + (phones.length - 1) * 2) / 2;
    for (const p of phones) {
      const color = p.whatsapp ? "#FFFFFF" : NAVY;
      if (p.whatsapp) doc.setFillColor(GREEN).roundedRect(150, by, 40, bh, 1.6, 1.6, "F");
      else doc.setDrawColor("#9FB0C6").setLineWidth(0.4).roundedRect(150, by, 40, bh, 1.6, 1.6, "S");
      put(formatPhone(p.number), 170, by + bh / 2 + 1.35, "B", 11, color, "center");
      doc.link(150, by, 40, bh, { url: p.whatsapp ? whatsappLink(waDigits(p.number), supplierMessage) : `tel:+${waDigits(p.number)}` });
      by += bh + 2;
    }
    if (line) doc.setDrawColor(RULE).setLineWidth(0.25).line(14, top + 50.4, 190, top + 50.4);
  }

  // A primeira linha é mais curta: começa depois do rótulo em negrito.
  function labelled(label: string, text: string, max: number, size: number) {
    const room = max - width(label, "B", size);
    const words = text.split(" ");
    let head = "";
    while (words.length && width(head ? `${head} ${words[0]}` : words[0]!, "I", size) <= room) head = head ? `${head} ${words.shift()}` : words.shift()!;
    return words.length ? [head, fit(words.join(" "), "I", size, max)] : [head];
  }
}
