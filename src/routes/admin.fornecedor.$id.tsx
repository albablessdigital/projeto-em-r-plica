import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { categories } from "@/data/categories";
import { getAdminSupplier, photoUrls, saveSupplier, uploadPhoto, type AdminSupplier } from "@/lib/admin-data";
import { paymentLabels, type PaymentKey, type PaymentMethods } from "@/lib/supplier-model";
import { ErrorState, Loading } from "@/components/States";

export const Route = createFileRoute("/admin/fornecedor/$id")({
  component: EditPage,
});

function EditPage() {
  const { id } = Route.useParams();
  const isNew = id === "novo";
  const q = useQuery({ queryKey: ["admin", "supplier", id], queryFn: () => getAdminSupplier(id), enabled: !isNew });
  if (!isNew && q.isLoading) return <Loading />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!isNew && !q.data) return <p className="text-lg">Fornecedor não encontrado.</p>;
  return <SupplierForm key={id} initial={q.data ?? null} />;
}

const field = "min-h-12 w-full rounded-xl border-2 border-input bg-card px-3";
const lines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean);

function SupplierForm({ initial }: { initial: AdminSupplier | null }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    id: initial?.id ?? "",
    name: initial?.name ?? "",
    category: initial?.category ?? "armacoes",
    subcategories: (initial?.subcategories ?? []).join("\n"),
    city: initial?.city ?? "",
    state: initial?.state ?? "",
    address: initial?.address ?? "",
    description: initial?.description ?? "",
    instagram_url: initial?.instagram_url ?? "",
    maps_url: initial?.maps_url ?? "",
    minimum_order: initial?.minimum_order ?? "",
    delivery_time: initial?.delivery_time ?? "",
    ships: initial?.ships_nationwide === true ? "sim" : initial?.ships_nationwide === false ? "nao" : "",
    display_order: String(initial?.display_order ?? 0),
    featured: initial?.featured ?? false,
    published: initial?.published ?? false,
    phones: [...(initial?.supplier_phones ?? [])].sort((a, b) => a.position - b.position).map((p) => ({ number: p.number, is_whatsapp: p.is_whatsapp })),
    pending: (initial?.supplier_notes?.pending ?? []).join("\n"),
    contact_status: initial?.supplier_notes?.contact_status ?? "",
    contact_date: initial?.supplier_notes?.contact_date ?? "",
    notes: initial?.supplier_notes?.notes ?? "",
  });
  const [payments, setPayments] = useState<PaymentMethods>((initial?.payment_methods as PaymentMethods | undefined) ?? {});
  const [photos, setPhotos] = useState<string[]>([initial?.cover_image_url, ...(initial?.gallery_urls ?? [])].filter((p): p is string => !!p));
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => { void photoUrls(photos).then(setPreviews); }, [photos]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!f.id.trim()) {
      toast.error("Preencha o id antes de enviar fotos.");
      return;
    }
    try { const path = await uploadPhoto(f.id.trim(), file); setPhotos((p) => [...p, path]); }
    catch { toast.error("Não foi possível enviar a foto."); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const id = f.id.trim();
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
      toast.error("O id só pode ter letras, números, - e _.");
      return;
    }
    setBusy(true);
    try {
      await saveSupplier(
        {
          supplier: {
            id, name: f.name.trim(), category: f.category, subcategories: lines(f.subcategories),
            city: f.city.trim(), state: f.state.trim().toUpperCase(), address: f.address.trim(), description: f.description.trim(),
            instagram_url: f.instagram_url.trim() || null, maps_url: f.maps_url.trim() || null,
            minimum_order: f.minimum_order.trim() || null, delivery_time: f.delivery_time.trim() || null,
            ships_nationwide: f.ships === "sim" ? true : f.ships === "nao" ? false : null,
            display_order: Number.parseInt(f.display_order, 10) || 0, featured: f.featured, published: f.published,
            payment_methods: payments as never, cover_image_url: photos[0] ?? null, gallery_urls: photos.slice(1),
          },
          phones: f.phones.map((p) => ({ ...p, number: p.number.replace(/\D/g, "") })).filter((p) => p.number),
          notes: { pending: lines(f.pending), contact_status: f.contact_status.trim() || null, contact_date: f.contact_date || null, notes: f.notes.trim() || null },
        },
        initial?.id,
      );
      await qc.invalidateQueries({ queryKey: ["admin"] });
      await qc.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success("Salvo.");
      await navigate({ to: "/admin" });
    } catch {
      toast.error("Não foi possível salvar. Confira se o id já existe.");
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <h1 className="text-2xl font-bold">{initial ? `Editar ${initial.name}` : "Novo fornecedor"}</h1>
      <Section title="Dados">
        <Field label="Id (usado no endereço)"><input required className={field} value={f.id} onChange={(e) => set("id", e.target.value)} /></Field>
        <Field label="Nome"><input required className={field} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Categoria principal">
          <select className={field} value={f.category} onChange={(e) => set("category", e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Subcategorias (uma por linha)"><textarea rows={3} className={field} value={f.subcategories} onChange={(e) => set("subcategories", e.target.value)} /></Field>
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
          <Field label="Cidade"><input className={field} value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
          <Field label="UF"><input maxLength={2} className={field} value={f.state} onChange={(e) => set("state", e.target.value)} /></Field>
        </div>
        <Field label="Endereço"><input className={field} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
        <Field label="Descrição"><textarea rows={4} className={field} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <Field label="Instagram (link)"><input type="url" className={field} value={f.instagram_url} onChange={(e) => set("instagram_url", e.target.value)} /></Field>
        <Field label="Mapa (link)"><input type="url" className={field} value={f.maps_url} onChange={(e) => set("maps_url", e.target.value)} /></Field>
      </Section>

      <Section title="Compra e envio">
        <Field label="Compra mínima"><input className={field} value={f.minimum_order} onChange={(e) => set("minimum_order", e.target.value)} /></Field>
        <Field label="Prazo de entrega"><input className={field} value={f.delivery_time} onChange={(e) => set("delivery_time", e.target.value)} /></Field>
        <Field label="Envia para todo o Brasil">
          <select className={field} value={f.ships} onChange={(e) => set("ships", e.target.value)}>
            <option value="">Não informado</option><option value="sim">Sim</option><option value="nao">Não</option>
          </select>
        </Field>
        <fieldset className="space-y-2">
          <legend className="font-bold">Formas de pagamento</legend>
          {(Object.keys(paymentLabels) as PaymentKey[]).map((k) => (
            <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
              <label className="flex min-h-12 items-center gap-2">
                <input type="checkbox" className="size-6" checked={payments[k]?.accepted === true}
                  onChange={(e) => setPayments((p) => ({ ...p, [k]: { ...p[k], accepted: e.target.checked } }))} />
                {paymentLabels[k]}
              </label>
              <input aria-label={`Observação ${paymentLabels[k]}`} placeholder="Observação" className={field} value={payments[k]?.note ?? ""}
                onChange={(e) => setPayments((p) => ({ ...p, [k]: { accepted: p[k]?.accepted ?? false, note: e.target.value } }))} />
            </div>
          ))}
        </fieldset>
      </Section>

      <Section title="Telefones">
        {f.phones.map((p, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
            <input aria-label="Número" placeholder="5511999990000" className={field} value={p.number}
              onChange={(e) => set("phones", f.phones.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)))} />
            <label className="flex min-h-12 items-center gap-2"><input type="checkbox" className="size-6" checked={p.is_whatsapp}
              onChange={(e) => set("phones", f.phones.map((x, j) => (j === i ? { ...x, is_whatsapp: e.target.checked } : x)))} />WhatsApp</label>
            <button type="button" className="min-h-12 px-2 font-bold text-destructive" onClick={() => set("phones", f.phones.filter((_, j) => j !== i))}>Remover</button>
          </div>
        ))}
        <button type="button" className="min-h-12 rounded-lg border-2 border-primary px-3 font-bold text-primary" onClick={() => set("phones", [...f.phones, { number: "", is_whatsapp: true }])}>Adicionar telefone</button>
      </Section>

      <Section title="Fotos (a primeira é a capa)">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div key={p} className="space-y-1">
              {previews[i] ? <img src={previews[i]} alt="" className="aspect-[4/3] w-full rounded-lg bg-muted object-cover" /> : <div className="aspect-[4/3] rounded-lg bg-muted" />}
              <div className="flex gap-1">
                {i > 0 && <button type="button" className="min-h-12 flex-1 rounded border-2 border-input text-sm font-bold" onClick={() => setPhotos([p, ...photos.filter((x) => x !== p)])}>Capa</button>}
                <button type="button" className="min-h-12 flex-1 rounded border-2 border-destructive text-sm font-bold text-destructive" onClick={() => setPhotos(photos.filter((x) => x !== p))}>Tirar</button>
              </div>
            </div>
          ))}
        </div>
        <label className="block font-bold">Enviar foto
          <input type="file" accept="image/*" className="mt-1 block min-h-12" onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </Section>

      <Section title="Publicação">
        <Field label="Ordem"><input type="number" className={field} value={f.display_order} onChange={(e) => set("display_order", e.target.value)} /></Field>
        <label className="flex min-h-12 items-center gap-2 font-bold"><input type="checkbox" className="size-6" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} />Destaque</label>
        <label className="flex min-h-12 items-center gap-2 font-bold"><input type="checkbox" className="size-6" checked={f.published} onChange={(e) => set("published", e.target.checked)} />Publicado</label>
      </Section>

      <Section title="Observações internas (só admin vê)">
        <Field label="Pendências de conferência (uma por linha)"><textarea rows={3} className={field} value={f.pending} onChange={(e) => set("pending", e.target.value)} /></Field>
        <Field label="Situação do contato"><input className={field} value={f.contact_status} onChange={(e) => set("contact_status", e.target.value)} /></Field>
        <Field label="Data do contato"><input type="date" className={field} value={f.contact_date} onChange={(e) => set("contact_date", e.target.value)} /></Field>
        <Field label="Anotações"><textarea rows={3} className={field} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      </Section>

      <button disabled={busy} className="min-h-[60px] w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-60">
        {busy ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="font-bold">{label}</span>
      {children}
    </label>
  );
}
