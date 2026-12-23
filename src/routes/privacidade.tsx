import { createFileRoute } from "@tanstack/react-router";
import { brand } from "@/config/brand";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/privacidade")({
  head: () => pageHead("Privacidade e termos"),
  component: Privacy,
});

function Privacy() {
  return (
    <div className="space-y-5 pb-4">
      <h1 className="text-3xl font-bold">Privacidade e termos</h1>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">O que guardamos</h2>
        <p className="text-lg">Ao entrar com o Google, guardamos o seu nome e e-mail para identificar a sua conta. Para gerar o Pix, pedimos seu nome e CPF ou CNPJ, que são enviados ao Stripe (a empresa que processa o pagamento) e não aparecem para outras pessoas. No cartão, você digita os dados direto na página do Stripe: nós não vemos nem guardamos o número do cartão. O CPF ou CNPJ não fica guardado com a gente: guardamos só o seu nome, o código do Pix e o registro do pagamento. Se você comprar, o seu nome aparece nas páginas do seu PDF. Os fornecedores que você salva ficam só no seu celular.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Para que usamos</h2>
        <p className="text-lg">Para liberar o acesso aos contatos dos fornecedores e falar com você sobre o {brand.name}. Não vendemos os seus dados.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Contatos dos fornecedores</h2>
        <p className="text-lg">Os telefones são informações comerciais dos fornecedores e podem estar desatualizados. Se um número mudou, use o botão "Avise" no perfil.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Seus direitos</h2>
        <p className="text-lg">Você pode pedir para ver, corrigir ou apagar os seus dados a qualquer momento, pelo e-mail {brand.supportEmail}.</p>
      </section>
      <p className="text-sm text-muted-foreground">Texto provisório. Deve ser revisado antes do lançamento.</p>
    </div>
  );
}
