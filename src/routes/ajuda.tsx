import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { brand, supportMessage, whatsappLink } from "@/config/brand";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/ajuda")({
  head: () => pageHead("Ajuda"),
  component: HelpPage,
});

const faq = [
  { q: "Como falo com um fornecedor?", a: "Entre com a sua conta Google, abra o fornecedor e toque em “WhatsApp”. A mensagem já vai pronta." },
  { q: "Por que preciso entrar?", a: "Os telefones, o WhatsApp e o endereço dos fornecedores só aparecem para quem entrou e ativou a conta. Ver a vitrine é livre." },
  { q: "Preciso pagar para usar?", a: "Sim. O acesso custa R$ 47,90, em um único Pix, sem mensalidade. Você entra com o Google e paga na tela seguinte." },
  { q: "Onde ficam meus salvos?", a: "Neste celular. Se trocar de aparelho, salve de novo." },
  { q: "O que é “Perguntar”?", a: "É uma informação que ainda não temos. Pergunte direto ao fornecedor." },
  { q: "Como coloco o app na tela do celular?", a: "No Android (Chrome): toque nos três pontinhos e em “Instalar app”. No iPhone (Safari): toque em Compartilhar e em “Adicionar à Tela de Início”." },
];

function HelpPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Ajuda</h1>
      <a
        href={whatsappLink(brand.supportWhatsapp, supportMessage)}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-[60px] items-center justify-center gap-3 rounded-xl bg-whatsapp px-4 text-xl font-bold text-whatsapp-foreground"
      >
        <MessageCircle className="size-7" aria-hidden /> Falar no WhatsApp
      </a>
      <p>
        Ou mande um e-mail: <a className="font-bold text-primary underline" href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>
      </p>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Perguntas frequentes</h2>
        {faq.map((f) => (
          <details key={f.q} className="rounded-xl border-2 border-border bg-card">
            <summary className="flex min-h-14 cursor-pointer items-center px-4 text-lg font-bold">{f.q}</summary>
            <p className="px-4 pb-4">{f.a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}
