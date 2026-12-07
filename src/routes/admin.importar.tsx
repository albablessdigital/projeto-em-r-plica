import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { csvToObjects } from "@/lib/csv";
import { buildImport, type ImportPreview } from "@/lib/supplier-import";
import { importSupplier, setPhotos } from "@/lib/admin-data";
import { copyPhotos } from "@/lib/admin.functions";
import { isStoredPath } from "@/lib/supplier-model";

export const Route = createFileRoute("/admin/importar")({
  component: ImportPage,
});

interface Report { saved: number; failedRows: { id: string; message: string }[]; failedPhotos: { id: string; url: string; reason: string }[] }

function ImportPage() {
  const qc = useQueryClient();
  const copy = useServerFn(copyPhotos);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  const onFile = async (file: File | undefined) => {
    setReport(null);
    if (!file) return setPreview(null);
    setFileName(file.name);
    const text = new TextDecoder("utf-8").decode(await file.arrayBuffer());
    setPreview(buildImport(csvToObjects(text, ";")));
  };

  const run = async () => {
    if (!preview) return;
    const r: Report = { saved: 0, failedRows: [], failedPhotos: [] };
    let n = 0;
    for (const item of preview.items) {
      n++;
      setProgress(`Gravando ${n} de ${preview.items.length}: ${item.name}`);
      try {
        await importSupplier(item);
        r.saved++;
      } catch {
        r.failedRows.push({ id: item.id, message: "não foi possível gravar" });
        continue;
      }
      const urls = [item.cover_image_url, ...item.gallery_urls].filter((u): u is string => !!u && !isStoredPath(u));
      if (!urls.length) continue;
      setProgress(`Copiando fotos ${n} de ${preview.items.length}: ${item.name}`);
      try {
        const results = await copy({ data: { supplierId: item.id, urls } });
        const byUrl = new Map(results.map((x) => [x.url, x]));
        for (const x of results) if (!x.path) r.failedPhotos.push({ id: item.id, url: x.url, reason: x.error ?? "erro" });
        const resolve = (u: string | null) => (u ? (isStoredPath(u) ? u : byUrl.get(u)?.path ?? null) : null);
        const all = [resolve(item.cover_image_url), ...item.gallery_urls.map(resolve)].filter((p): p is string => !!p);
        await setPhotos(item.id, all[0] ?? null, all.slice(1));
      } catch {
        for (const u of urls) r.failedPhotos.push({ id: item.id, url: u, reason: "erro ao copiar" });
        await setPhotos(item.id, null, []).catch(() => undefined);
      }
    }
    setProgress(null);
    setReport(r);
    setPreview(null);
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await qc.invalidateQueries({ queryKey: ["suppliers"] });
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Importar CSV</h1>
      <p>Separador “;”, UTF-8. O mesmo id atualiza o fornecedor existente. Tudo entra como <b>não publicado</b>.</p>
      <label className="block font-bold">
        Arquivo CSV
        <input type="file" accept=".csv,text/csv" disabled={!!progress} className="mt-1 block min-h-12 w-full max-w-full text-base" onChange={(e) => void onFile(e.target.files?.[0])} />
      </label>

      {preview && !progress && (
        <div className="space-y-4 rounded-xl border-2 border-border bg-card p-4">
          <h2 className="text-xl font-bold">Prévia de {fileName}</h2>
          <p className="text-lg"><b>{preview.items.length}</b> fornecedores prontos · <b>{preview.errors.length}</b> linhas com erro (não serão gravadas)</p>
          {preview.errors.length > 0 && (
            <ul className="max-h-64 space-y-1 overflow-auto text-destructive">
              {preview.errors.map((e) => <li key={e.line}>Linha {e.line}{e.id ? ` (${e.id})` : ""}: {e.message}</li>)}
            </ul>
          )}
          {preview.items.length > 0 && (
            <ul className="max-h-64 overflow-auto text-muted-foreground">
              {preview.items.map((i) => <li key={i.id}>{i.id} — {i.name} ({i.phones.length} tel., {[i.cover_image_url, ...i.gallery_urls].filter(Boolean).length} fotos{i.pending.length ? `, ${i.pending.length} pendências` : ""})</li>)}
            </ul>
          )}
          <button disabled={!preview.items.length} onClick={() => void run()} className="min-h-[60px] w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-60">
            Gravar {preview.items.length} fornecedores
          </button>
        </div>
      )}

      {progress && <p role="status" className="text-lg font-bold">{progress}</p>}

      {report && (
        <div className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
          <h2 className="text-xl font-bold">Importação concluída</h2>
          <p className="text-lg">{report.saved} fornecedores gravados (ocultos até você publicar).</p>
          {report.failedRows.length > 0 && <ul className="text-destructive">{report.failedRows.map((f) => <li key={f.id}>{f.id}: {f.message}</li>)}</ul>}
          {report.failedPhotos.length > 0 ? (
            <div>
              <p className="font-bold">Fotos que não foram copiadas ({report.failedPhotos.length}):</p>
              <ul className="max-h-64 overflow-auto break-all text-destructive">
                {report.failedPhotos.map((f, i) => <li key={i}>{f.id}: {f.url} — {f.reason}</li>)}
              </ul>
            </div>
          ) : <p>Todas as fotos foram copiadas.</p>}
        </div>
      )}
    </div>
  );
}
