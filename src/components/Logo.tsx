import { Link } from "@tanstack/react-router";
import { brand } from "@/config/brand";
import { useUser } from "@/hooks/use-user";

export function Header() {
  const user = useUser();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link to="/" className="flex min-h-12 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-base font-black text-primary-foreground">
            {brand.logoText}
          </span>
          <span className="leading-tight">
            <span className="block text-xl font-bold whitespace-nowrap">{brand.name}</span>
            <span className="hidden text-sm text-muted-foreground sm:block">Fornecedores para óticas</span>
          </span>
        </Link>
        <nav aria-label="Menu principal" className="ml-6 hidden items-center gap-1 md:flex">
          <Link to="/" activeOptions={{ exact: true }} className="flex min-h-12 items-center rounded-full px-4 text-base font-bold text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-primary">
            Início
          </Link>
          <a href="/#fornecedores" className="flex min-h-12 items-center rounded-full px-4 text-base font-bold text-muted-foreground">
            Fornecedores
          </a>
          <Link to="/salvos" className="flex min-h-12 items-center rounded-full px-4 text-base font-bold text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-primary">
            Salvos
          </Link>
          <Link to="/ajuda" className="flex min-h-12 items-center rounded-full px-4 text-base font-bold text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-primary">
            Ajuda
          </Link>
        </nav>
        {user !== undefined && (
          <Link
            to="/entrar"
            className="ml-auto flex min-h-12 items-center rounded-full bg-accent px-5 text-base font-bold whitespace-nowrap text-accent-foreground"
          >
            {user ? "Conta" : "Entrar"}
          </Link>
        )}
      </div>
    </header>
  );
}
