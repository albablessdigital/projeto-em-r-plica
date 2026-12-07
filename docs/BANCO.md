# Esquema do banco — quem pode ler cada tabela

| Tabela | O que guarda | Visitante | Logado | Admin |
|---|---|---|---|---|
| `suppliers` | dados do fornecedor | lê só publicados | lê só publicados | tudo |
| `supplier_phones` | telefones e WhatsApp | **nada** | lê os de publicados | tudo |
| `supplier_notes` | notas internas | nada | nada | tudo |
| `user_roles` | papel admin | nada | só o próprio | só por SQL manual |

Bucket `supplier-photos`: privado. Visitante e logado só veem fotos de fornecedores publicados (links assinados); admin sobe, troca e apaga.

Todas as tabelas têm RLS ligado. Conferido em 07/12/2026.
