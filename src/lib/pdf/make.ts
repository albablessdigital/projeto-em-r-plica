import { brand } from "@/config/brand";
import { buildPdf } from "./build";
import { getPdfData } from "./pdf.functions";

async function base64(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Falha ao baixar ${url}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

/** Cor dos quatro cantos, se forem praticamente iguais. */
function cornerColor(img: HTMLImageElement): string | null {
  const n = 40;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(img, 0, 0, n, n);
  const px = [[1, 1], [n - 2, 1], [1, n - 2], [n - 2, n - 2], [n / 2, 1], [n / 2, n - 2]].map(([x, y]) => [...c.getImageData(x!, y!, 1, 1).data]);
  const first = px[0]!;
  const same = px.every((p) => [0, 1, 2].every((i) => Math.abs(p[i]! - first[i]!) < 14));
  return same ? `rgb(${first[0]},${first[1]},${first[2]})` : null;
}

// Recorta a foto no formato do PDF (32 x 38), pequena, para o arquivo não pesar.
async function photo(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const [w, h] = [384, 456];
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d")!;
    // Logo (cantos da mesma cor) entra inteiro, com margem; foto de loja preenche o espaço.
    const flat = cornerColor(img);
    c.fillStyle = flat ?? "#FFFFFF";
    c.fillRect(0, 0, w, h);
    const kw = w / img.naturalWidth;
    const kh = h / img.naturalHeight;
    const k = flat ? Math.min(kw, kh) * 0.94 : Math.max(kw, kh);
    c.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch {
    return null; // sem a foto, entra a inicial do nome
  }
}

/** Monta no próprio aparelho o PDF de quem comprou, com os contatos de agora. */
export async function makePdf(onProgress: (done: number, total: number) => void): Promise<File> {
  const [data, rokkitt, inter, interBold, logo] = await Promise.all([
    getPdfData(),
    base64("/fonts/rokkitt-700.ttf"),
    base64("/fonts/inter-400.ttf"),
    base64("/fonts/inter-700.ttf"),
    base64("/logo-pdf.jpg"),
  ]);
  const photos: (string | null)[] = [];
  const list = data.suppliers;
  for (let i = 0; i < list.length; i += 5) {
    photos.push(...(await Promise.all(list.slice(i, i + 5).map((s) => photo(s.photo)))));
    onProgress(photos.length, list.length);
  }
  const doc = buildPdf(data, { rokkitt, inter, interBold, logo: `data:image/jpeg;base64,${logo}`, photos });
  const name = `${brand.name} - ${list.length} fornecedores.pdf`.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return new File([doc.output("arraybuffer")], name, { type: "application/pdf" });
}
