# Esquema do banco — quem pode ler cada tabela

| Tabela | O que guarda | Visitante | Logado | Admin |
|---|---|---|---|---|
| `suppliers` | dados do fornecedor | lê só publicados, **sem endereço e sem link do mapa** | lê só publicados, com endereço | tudo |
| `supplier_phones` | telefones e WhatsApp | **nada** | lê os de publicados | tudo |
| `supplier_notes` | notas internas | nada | nada | tudo |
| `user_roles` | papel admin | nada | só o próprio | só por SQL manual |

Bucket `supplier-photos`: privado. Visitante e logado só veem fotos de fornecedores publicados (links assinados); admin sobe, troca e apaga.

Todas as tabelas têm RLS ligado. Conferido em 07/12/2026.

Endereço e link do mapa: só quem entrou lê. O bloqueio está no próprio banco (o visitante não tem permissão sobre as colunas `address` e `maps_url` de `suppliers`), aplicado e conferido em 07/12/2026. Ao criar coluna nova em `suppliers`, liberá-la ao visitante com `grant select (coluna) on public.suppliers to anon` se ela for pública.
