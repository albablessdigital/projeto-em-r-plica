import { useEffect, useState } from "react";
import { FileDown, Share2 } from "lucide-react";
import { brand } from "@/config/brand";

// Baixar o PDF comprado. O arquivo é montado aqui, então o toque de abrir vem depois de pronto
// (o iPhone só deixa abrir ou compartilhar um arquivo em resposta a um toque).
export function PdfCard() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(false);
  const [ready, setReady] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => () => (ready ? URL.revokeObjectURL(ready.url) : undefined), [ready]);

  const make = async () => {
    setError(false);
    setBusy("Preparando o PDF...");
    try {
      const { makePdf } = await import("@/lib/pdf/make");
      const file = await makePdf((n, total) => setBusy(`Preparando o PDF... ${n} de ${total}`));
      setReady({ file, url: URL.createObjectURL(file) });
    } catch (e) {
      console.error("[pdf]", e);
      setError(true);
    }
    setBusy("");
  };
  const canShare = !!ready && typeof navigator.canShare === "function" && navigator.canShare({ files: [ready.file] });
  const main = "flex min-h-[58px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-lg font-bold text-primary-foreground disabled:opacity-70";

  return (
    <section className="space-y-3 rounded-lg border-2 border-border p-4">
      <div>
        <h2 className="text-2xl">Seu PDF</h2>
        <p className="text-[15px] text-muted-foreground">{brand.pdfSuppliers} fornecedores com telefone, endereço e botão do WhatsApp.</p>
      </div>
      {ready ? (
        <>
          <a href={ready.url} download={ready.file.name} className={main}>
            <FileDown className="size-6" aria-hidden /> Baixar o PDF
          </a>
          {canShare && (
            <button
              type="button"
              onClick={() => void navigator.share({ files: [ready.file] }).catch(() => undefined)}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-secondary px-4 font-bold"
            >
              <Share2 className="size-5" aria-hidden /> Salvar ou abrir em outro app
            </button>
          )}
        </>
      ) : (
        <button type="button" onClick={() => void make()} disabled={!!busy} className={main}>
          <FileDown className="size-6" aria-hidden /> {busy || "Preparar meu PDF"}
        </button>
      )}
      {error && <p role="alert" className="font-bold text-destructive">Não deu para montar o PDF. Confira sua internet e tente de novo.</p>}
    </section>
  );
}
