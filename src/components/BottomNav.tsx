import { Link } from "@tanstack/react-router";
import { Bookmark, CircleHelp, House } from "lucide-react";

const items = [
  { to: "/", label: "Início", icon: House },
  { to: "/salvos", label: "Salvos", icon: Bookmark },
  { to: "/ajuda", label: "Ajuda", icon: CircleHelp },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-border bg-card"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-3">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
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
