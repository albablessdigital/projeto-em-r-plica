import { Link } from "@tanstack/react-router";
import type { Supplier } from "@/lib/supplier-model";
import { ASK, shipsText } from "@/lib/supplier-text";

export function SupplierCard({ supplier }: { supplier: Supplier }) {
  return (
    <article className="overflow-hidden rounded-xl border-2 border-border bg-card">
      {supplier.photos[0] ? (
      <img
        src={supplier.photos[0]}
        alt=""
        loading="lazy"
        width={720}
        height={400}
        className="aspect-[16/9] w-full bg-muted object-cover"
      />
      ) : null}
      <div className="space-y-3 p-4">
        <div>
          <h2 className="text-xl font-bold">{supplier.name}</h2>
          <p className="text-muted-foreground">
            {supplier.city}/{supplier.state}
          </p>
        </div>
        <dl className="space-y-1">
          <Row label="Compra mínima" value={supplier.minimumOrder ?? ASK} />
          <Row label="Envia para sua cidade" value={shipsText(supplier)} />
          <Row
            label="Paga com"
            value={supplier.paymentMethods.length ? supplier.paymentMethods.join(", ") : ASK}
          />
        </dl>
        <Link
          to="/fornecedor/$id"
          params={{ id: supplier.id }}
          className="flex min-h-[60px] items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground"
        >
          Ver fornecedor
        </Link>
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="inline font-bold">{label}: </dt>
      <dd className="inline">{value}</dd>
    </div>
  );
}
