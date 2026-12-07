import { Link } from "@tanstack/react-router";
import { brand } from "@/config/brand";
import { useUser } from "@/hooks/use-user";

export function Header() {
  const user = useUser();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-2.5">
        <Link to="/" className="flex min-h-12 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">
            {brand.logoText}
          </span>
          <span className="text-xl font-bold whitespace-nowrap">{brand.name}</span>
        </Link>
        {user !== undefined && (
          <Link
            to="/entrar"
            className="ml-auto flex min-h-11 items-center rounded-full border-2 border-foreground px-4 text-base font-bold whitespace-nowrap"
          >
            {user ? "Conta" : "Entrar"}
          </Link>
        )}
      </div>
    </header>
  );
}
