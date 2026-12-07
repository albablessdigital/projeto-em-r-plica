import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { useUser } from "@/hooks/use-user";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { supportMessage, whatsappLink, brand } from "@/config/brand";

export const Route = createFileRoute("/entrar")({
  head: () => pageHead("Entrar"),
  component: Entrar,
});

function Entrar() {
  const user = useUser();
  if (user) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Você está dentro</h1>
        <p className="text-lg text-muted-foreground">{user.email}</p>
        <Link to="/" className="flex min-h-[60px] items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground">
          Ver fornecedores
        </Link>
        <button type="button" onClick={() => void supabase.auth.signOut()} className="min-h-12 w-full font-bold text-primary">
          Sair
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Entre para ver todos os contatos</h1>
      <p className="text-lg text-muted-foreground">Use sua conta Google. Não precisa criar senha.</p>
      <ul className="space-y-2 text-lg">
        <li className="flex gap-3"><Check className="mt-1 size-6 shrink-0 text-primary" aria-hidden /> Veja o WhatsApp e o telefone de cada fornecedor</li>
        <li className="flex gap-3"><Check className="mt-1 size-6 shrink-0 text-primary" aria-hidden /> Chame direto, com a mensagem já pronta</li>
        <li className="flex gap-3"><Check className="mt-1 size-6 shrink-0 text-primary" aria-hidden /> Guarde seus fornecedores favoritos</li>
      </ul>
      <GoogleButton redirectTo="/entrar" />
      <div className="rounded-xl bg-secondary p-4 text-lg">O acesso completo é pago. Depois de entrar, mostramos como liberar.</div>
      <a
        href={whatsappLink(brand.supportWhatsapp, supportMessage)}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-12 items-center font-bold text-primary underline"
      >
        Precisa de ajuda? Fale com a gente
      </a>
      <Link to="/privacidade" className="flex min-h-12 items-center text-muted-foreground underline">
        Privacidade e termos de uso
      </Link>
    </div>
  );
}
