# TRD — Requisitos técnicos

| Parte | Escolha |
|---|---|
| App | TanStack Start + React 19 + Vite, Tailwind 4, shadcn/ui |
| Banco, login, arquivos | Supabase via Lovable Cloud |
| Login | Google (e e-mail/senha no admin) |
| Hospedagem | Lovable (preview e publicação) |
| Código | GitHub `albablessdigital/projeto-em-r-plica`, sincronizado com o Lovable nos dois sentidos |
| Testes | Vitest |
| Pagamento (futuro) | Pix, provedor a definir (provável Asaas) |

## Regras de arquitetura
- Marca (nome, cores, contatos) só em `src/config/brand.ts`.
- Leituras públicas passam por `src/lib/public-suppliers.functions.ts`; o admin roda no navegador sob RLS.
- Telefones ficam em `supplier_phones` e só são lidos no navegador por quem está logado.
- Fotos num bucket privado (`supplier-photos`), com links assinados.
- Mudanças no banco: SQL rodado pela Alba no Lovable Cloud (o Lovable não aplica migrations vindas do GitHub).
- Não reescrever o histórico do Git (força o Lovable a perder o histórico).
- Manifest, robots, llms.txt e favicon são gerados da marca. Os ícones PNG não (ver `ICONES.md`).
