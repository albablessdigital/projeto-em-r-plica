import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { brand, sellMessage, supportMessage, whatsappLink } from "@/config/brand";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/ajuda")({
  head: () => pageHead("Ajuda"),
  component: HelpPage,
});

const faq = [
  { q: "Como falo com um fornecedor?", a: "Entre com a sua conta Google, ative com o Pix, abra o fornecedor e toque em “WhatsApp”. A mensagem já vai pronta." },
  { q: "Por que preciso entrar?", a: "O nome, a foto, o endereço e o contato dos fornecedores só aparecem para quem entrou e ativou a conta. Sem ativar, você vê as categorias e as condições de cada fornecedor." },
  { q: "Preciso pagar para usar?", a: `Ver as categorias e condições é grátis. O acesso completo, com nome, foto e contato dos fornecedores, custa ${brand.accessPrice}, em um único Pix, sem mensalidade, e já vem com o PDF. Também dá para comprar só o PDF, com ${brand.pdfSuppliers} fornecedores, por ${brand.pdfPrice}. Você entra com o Google e paga na tela seguinte.` },
  { q: "Qual a diferença entre o acesso e o PDF?", a: `No acesso você vê todos os fornecedores no app, com busca e números que a gente corrige quando mudam. O PDF tem ${brand.pdfSuppliers} fornecedores e fica como estava no dia em que você baixou. Quem comprou só o PDF pode completar depois por ${brand.upgradePrice}.` },
  { q: "Onde baixo o meu PDF?", a: "Na tela “Conta”, sempre que quiser. Ele sai com o seu nome e é para o seu uso." },
  { q: "Paguei e não liberou. E agora?", a: "Abra a tela “Conta” e espere alguns segundos: ela confere o pagamento sozinha. Se não liberar, fale com a gente pelo botão acima." },
  { q: "Vendo para óticas. Como entro na lista?", a: "Chame a gente no WhatsApp pelo botão acima ou mande um e-mail. A gente cadastra sua empresa com foto, cidade e o que você vende." },
  { q: "Onde ficam meus salvos?", a: "Neste celular. Se trocar de aparelho, salve de novo." },
  { q: "Como coloco o app na tela do celular?", a: "No Android (Chrome): toque nos três pontinhos e em “Instalar app”. No iPhone (Safari): toque em Compartilhar e em “Adicionar à Tela de Início”." },
];

function HelpPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-[2.4rem]">Ajuda</h1>
      <a
        href={whatsappLink(brand.supportWhatsapp, supportMessage)}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-14 items-center justify-center gap-3 rounded-xl bg-whatsapp px-4 text-base font-bold text-whatsapp-foreground"
      >
        <MessageCircle className="size-7" aria-hidden /> Falar no WhatsApp
      </a>
      <section className="space-y-3 rounded-2xl bg-secondary p-5">
        <h2 className="text-2xl">Você vende para óticas?</h2>
        <p className="text-base leading-relaxed">Entre para a lista e receba pedidos direto no seu WhatsApp.</p>
        <a
          href={whatsappLink(brand.supportWhatsapp, sellMessage)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-4 text-center text-base font-bold text-primary-foreground"
        >
          Quero cadastrar minha empresa
        </a>
      </section>
      <p>
        Ou mande um e-mail: <a className="font-bold text-primary underline" href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>
      </p>
      <section className="space-y-3">
        <h2 className="text-2xl">Perguntas frequentes</h2>
        {faq.map((f) => (
          <details key={f.q} className="rounded-xl border-2 border-border bg-card">
            <summary className="flex min-h-14 cursor-pointer items-center px-4 py-3 text-base leading-snug font-semibold">{f.q}</summary>
            <p className="px-4 pb-5 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </section>
      <Link to="/privacidade" className="flex min-h-12 items-center text-muted-foreground underline">
        Privacidade e termos de uso
      </Link>
    </div>
  );
}
