import { Link } from "@tanstack/react-router";
import { brand } from "@/config/brand";

export function Header() {
  return (
    <header className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex min-h-12 items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-accent text-lg font-bold text-accent-foreground">
            {brand.logoText}
          </span>
          <span className="text-xl font-bold">{brand.name}</span>
        </Link>
      </div>
    </header>
  );
}
