import { Link } from "@tanstack/react-router";
import { brand } from "@/config/brand";
import { useUser } from "@/hooks/use-user";
import { LogoMark } from "./LogoMark";

const item =
  "flex min-h-12 items-center rounded-lg px-4 text-[15px] font-semibold text-white/80 data-[status=active]:bg-white/10 data-[status=active]:text-white";

// O fundo é o mesmo azul-marinho da imagem do logo, por isso ele aparece sem moldura.
export function Header() {
  const user = useUser();
  const [first, ...rest] = brand.name.split(" ");
  return (
    <header className="sticky top-0 z-30 bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <Link to="/" className="flex min-h-12 items-center gap-1.5" aria-label={`${brand.name}, início`}>
          <LogoMark className="-ml-1 size-12 shrink-0" />
          <span className="pt-1 font-display text-[1.6rem] leading-none tracking-[.05em] whitespace-nowrap uppercase">
            {first} <span className="text-[.66em] tracking-[.14em]">{rest.join(" ")}</span>
          </span>
        </Link>
        <nav aria-label="Menu principal" className="ml-auto hidden items-center gap-1 md:flex">
          <Link to="/" activeOptions={{ exact: true }} className={item}>Início</Link>
          <Link to="/salvos" className={item}>Salvos</Link>
          <Link to="/ajuda" className={item}>Ajuda</Link>
          <Link to="/entrar" className={item}>{user === null ? "Entrar" : "Conta"}</Link>
        </nav>
      </div>
    </header>
  );
}
