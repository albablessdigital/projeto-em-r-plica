# Plano de implementação

- [x] 1. Marca em um lugar só e identidade visual (branco e verde-azulado)
- [x] 2. Importar os 115 fornecedores, fotos e categorias
- [x] 3. Login com Google e contatos só para quem entrou
- [x] 4. Perfil no estilo WhatsApp Business, mobile first
- [x] 5. Admin: publicar em lote e validar contatos
- [x] 6. App instalável (ícones, manifest) e Ajuda atualizada
- [ ] 7. Validar os 159 telefones (Alba, no admin)
- [ ] 8. WhatsApp e e-mail reais de suporte; nome e domínio oficiais
- [ ] 9. Texto de privacidade e termos revisado por profissional
- [ ] 10. Pagamento por Pix (preço, prazo, provedor, tabela de pagamentos com RLS)
- [ ] 11. Testes do login, da regra dos telefones e do pagamento
- [ ] 12. Publicar em domínio próprio

## Pagamento (Stripe: Pix com R$ 5 de desconto, ou cartão)
- [x] Código: /entrar (boas-vindas, Pix, conta liberada), servidor Stripe, webhook `/api/stripe-webhook`, `has_access`.
- [x] Rodar `docs/sql/pagamento-1-enderecos.sql` (endereço e mapa numa tabela própria; coluna antiga zerada em 23/12).
- [ ] Criar conta Stripe, ativar o Pix, guardar `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` como segredos no Lovable.
- [ ] Cadastrar o webhook no Stripe: URL `/api/stripe-webhook`, eventos listados no AGENTS.md.
- [x] Trava de acesso no banco aplicada (via mascaramento-1-trava.sql, inclui o pagamento-2).
- [ ] Teste real de Pix (sem sandbox, direto em produção) e estorno do teste.
