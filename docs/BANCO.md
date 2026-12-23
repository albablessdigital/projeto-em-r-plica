# Esquema do banco — quem pode ler cada tabela

| Tabela | O que guarda | Visitante | Logado sem pagar | Pagou | Admin |
|---|---|---|---|---|---|
| `suppliers` | dados do fornecedor | só Importação | só Importação | publicados | tudo |
| `supplier_phones` | telefones | nada* | só Importação | publicados | tudo |
| `supplier_places` | endereço e mapa | nada | só Importação | publicados | tudo |
| `supplier_notes` | notas internas | nada | nada | nada | tudo |
| `user_access` | quem pagou | nada | só o próprio | só o próprio | só o próprio |
| `pix_charges`, `asaas_events` | cobranças (produto, nome do comprador) e avisos do Stripe (os nomes "asaas" ficaram do provedor anterior) | nada | nada | nada | só o servidor |
| `user_roles` | papel admin | nada | só o próprio | só o próprio | só por SQL manual |

\* A vitrine roda no servidor e mostra ao visitante o telefone dos fornecedores de Importação.

Fotos: bucket privado, mesma regra de `suppliers`. Todas as tabelas têm RLS. Conferido em 23/12/2026.
