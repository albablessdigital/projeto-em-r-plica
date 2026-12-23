import { Link } from "@tanstack/react-router";
import { Bookmark, House, User } from "lucide-react";
import { useUser } from "@/hooks/use-user";

// Menu inferior só no celular; no computador a navegação fica no topo (Header).
export function BottomNav() {
  const user = useUser();
  const items = [
    { to: "/", label: "Início", icon: House },
    { to: "/salvos", label: "Salvos", icon: Bookmark },
    { to: "/entrar", label: user === null ? "Entrar" : "Conta", icon: User },
  ] as const;
  return (
    <nav aria-label="Menu principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-3">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: true }}
              className="flex h-16 flex-col items-center justify-center gap-1 px-1 text-[13px] font-semibold text-muted-foreground data-[status=active]:text-primary"
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
