import { Link } from "@tanstack/react-router";
import { Bookmark, CircleHelp, House, Store } from "lucide-react";

const items = [
  { to: "/", label: "Início", icon: House },
  { to: "/salvos", label: "Salvos", icon: Bookmark },
  { to: "/ajuda", label: "Ajuda", icon: CircleHelp },
] as const;

// Menu inferior só no celular; no computador a navegação fica no topo (Header).
export function BottomNav() {
  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-border bg-card md:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-4">
        <li>
          <Link
            to="/"
            activeOptions={{ exact: true }}
            className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-base font-bold text-muted-foreground data-[status=active]:text-primary"
          >
            <House className="size-7" aria-hidden />
            Início
          </Link>
        </li>
        <li>
          <a
            href="/#fornecedores"
            className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-base font-bold text-muted-foreground"
          >
            <Store className="size-7" aria-hidden />
            Fornecedores
          </a>
        </li>
        {items.slice(1).map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-base font-bold text-muted-foreground data-[status=active]:text-primary"
            >
              <Icon className="size-7" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
