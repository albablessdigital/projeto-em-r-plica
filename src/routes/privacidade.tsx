import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/privacidade")({
  head: () => pageHead("Privacidade e termos"),
  component: Privacy,
});

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-lg">{children}</p>
    </section>
  );
}

function Privacy() {
  return (
    <div className="space-y-5 pb-4 md:max-w-2xl">
      <h1 className="text-3xl font-bold">Privacidade e termos</h1>

      <h2 className="text-2xl">Termos de uso</h2>
      <Part title="O que é">
        O {brand.name} é uma lista de fornecedores para óticas. Nós não vendemos os produtos deles e não participamos da negociação: preço, pagamento, entrega e
        garantia são combinados entre você e o fornecedor.
      </Part>
      <Part title="O que você compra">
        O acesso libera no site os contatos dos fornecedores e inclui o PDF. Você também pode comprar só o PDF, com {brand.pdfSuppliers} fornecedores. O pagamento é
        feito uma vez só, sem mensalidade, e o acesso vale enquanto o {brand.name} estiver no ar.
      </Part>
      <Part title="Uso pessoal">
        A conta e o PDF são para você usar na sua ótica ou no seu negócio. Não é permitido revender, publicar ou repassar a lista, o PDF ou o seu acesso.
      </Part>
      <Part title="Informações dos fornecedores">
        São dados comerciais e podem mudar sem aviso. Fornecedores podem entrar ou sair da lista. Confira as informações antes de fechar um negócio. Se um número
        mudou, use o botão “Avise” no perfil.
      </Part>

      <h2 className="text-2xl">Privacidade</h2>
      <Part title="O que guardamos">
        Ao entrar com o Google, recebemos o seu nome, e-mail e foto do perfil para identificar a sua conta. Para gerar o Pix, pedimos o seu nome e CPF ou CNPJ, que
        são enviados ao Stripe (a empresa que processa o pagamento). O CPF ou CNPJ não fica guardado com a gente: guardamos o seu nome, o código do Pix e o registro
        do pagamento. No cartão, você digita os dados direto na página do Stripe: nós não vemos nem guardamos o número do cartão. Se você comprar, o seu nome aparece
        nas páginas do seu PDF. Os fornecedores que você salva ficam só no seu celular.
      </Part>
      <Part title="Para que usamos">
        Para liberar o que você comprou e falar com você sobre o {brand.name}. Não vendemos os seus dados. Eles passam apenas pelos serviços que fazem o site
        funcionar, como o Google, o Stripe e a hospedagem.
      </Part>
      <Part title="Seus direitos">
        Você pode pedir para ver, corrigir ou apagar os seus dados a qualquer momento, pelo e-mail {brand.supportEmail}.
      </Part>

      <p className="text-sm text-muted-foreground">Atualizado em 24 de dezembro de 2026.</p>
    </div>
  );
}
