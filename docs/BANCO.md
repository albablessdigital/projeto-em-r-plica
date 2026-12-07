# Esquema do banco — quem pode ler cada tabela

| Tabela | O que guarda | Visitante | Logado | Admin |
|---|---|---|---|---|
| `suppliers` | dados do fornecedor | lê só publicados, **sem endereço e sem link do mapa** | lê só publicados, com endereço | tudo |
| `supplier_phones` | telefones e WhatsApp | **nada** | lê os de publicados | tudo |
| `supplier_notes` | notas internas | nada | nada | tudo |
| `user_roles` | papel admin | nada | só o próprio | só por SQL manual |

Bucket `supplier-photos`: privado. Visitante e logado só veem fotos de fornecedores publicados (links assinados); admin sobe, troca e apaga.

Todas as tabelas têm RLS ligado. Conferido em 07/12/2026.

Endereço e link do mapa: o app já só os mostra a quem entrou. O bloqueio dentro do banco (retirar essas duas colunas do visitante) depende de rodar o SQL `esconder endereco do visitante.sql`, que a Alba aplica no Lovable Cloud. Enquanto não rodar, alguém que consulte o banco direto ainda consegue ler essas duas colunas.
