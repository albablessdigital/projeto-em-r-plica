# Checklist de segurança (antes de publicar)

Conferido em 07/12/2026 e revisto em 23/12/2026 no banco real. ✅ ok · ⚠️ atenção · ➖ não se aplica

| Teste | Situação |
|---|---|
| RLS ausente | ✅ todas as tabelas têm RLS |
| RLS permissivo | ✅ quem não pagou só lê Importação; notas só admin |
| Armazenamento público | ✅ bucket privado, fotos por link assinado, só de publicados |
| Vazamento de segredos / credenciais no código | ✅ só a chave pública no navegador; segredos ficam no Lovable |
| Contornar login / admin | ✅ ninguém se promove: `user_roles` não aceita escrita pelo app |
| IDOR (ler dado de outro) | ✅ não há dado privado por usuário; "Salvos" fica no aparelho |
| API sem login | ✅ só leitura pública de publicados, sem telefone |
| Permissões de tabela (GRANT) | ⚠️ `authenticated` ainda tem permissão ampla; quem protege é o RLS. O visitante (`anon`) agora só lê as colunas públicas de `suppliers` |
| Raspagem de telefones | ✅ só quem pagou lê (Importação é aberta de propósito) |
| Webhook do pagamento | ✅ exige a assinatura do Stripe e confere o pagamento direto lá |
| Limite de requisições / DDoS | ⚠️ não configurado; depende do Lovable/Supabase |
| Dependências (supply chain) | ✅ `bun audit` (07/12/2026): o aviso alto (`ws`) foi corrigido. Restam 2 (médio em `esbuild` via drizzle-kit, baixo em `minimatch` via eslint), ambos só de ferramentas de desenvolvimento, que não vão para o app publicado |
| Prompt injection / IA | ➖ o app não usa IA |
| Cache / middleware | ➖ sem cache de dados autenticados |
