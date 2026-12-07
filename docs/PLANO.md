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

## Pagamento (Asaas, R$ 47,90 Pix único)
- [x] Código: /entrar (boas-vindas, Pix, conta liberada), servidor Asaas, webhook `/api/asaas-webhook`, `has_access`.
- [ ] Rodar `docs/sql/pagamento-1-enderecos.sql` (endereço e mapa numa tabela própria).
- [ ] Criar conta Asaas, guardar `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` (e `ASAAS_ENV=production`) como segredos no Lovable.
- [ ] Cadastrar o webhook no Asaas: URL `/api/asaas-webhook`, eventos de cobrança, mesmo token.
- [ ] Testar no sandbox, depois rodar `docs/sql/pagamento-2-acesso.sql` e ligar de verdade.
