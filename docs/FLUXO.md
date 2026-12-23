# Fluxo do usuário

```
Vitrine mascarada ─► Categoria ou busca ─► Fornecedor ("Ver contato")
                                                 ▼
                                        /entrar (Google)
                                                 ▼
                              nome + CPF/CNPJ ─► Pix R$ 47,90 (copia e cola, QR)
                                                 ▼
             webhook do Asaas ou a própria tela confere ─► volta ao mesmo fornecedor ─► instalar o app
                                                 ▼
                        vitrine completa: nome, foto, endereço, WhatsApp
```
Estorno no Asaas ─► acesso retirado. Sem a chave do Asaas ─► a tela diz que o pagamento abre em breve.

## Telas
`/` vitrine · `/categoria/:id` · `/fornecedor/:id` · `/entrar` · `/salvos` · `/ajuda` · `/privacidade`
Admin: `/admin` (lista) · `/admin/fornecedor/:id` · `/admin/importar` · `/admin/validar`

## Fluxo da administradora
Importar planilha → revisar pendências → publicar em lote → validar contatos (abre o WhatsApp, responde "Este número funcionou?") → ocultar os que não têm número.
