# Fluxo do usuário

```
Entrada (vitrine) ─► Categoria ou busca ─► Perfil do fornecedor
        │                                        │
        │                              visitante: "Ver contato"
        ▼                                        ▼
     Salvos                              /entrar (Google)
                                                 │
                                       erro? tentar de novo
                                                 ▼
                              volta ao perfil com WhatsApp e Ligar liberados
                                                 │
                              (futuro) assinatura por Pix ─► contatos liberados
```

## Telas
`/` vitrine · `/categoria/:id` · `/fornecedor/:id` · `/entrar` · `/salvos` · `/ajuda` · `/privacidade`
Admin: `/admin` (lista) · `/admin/fornecedor/:id` · `/admin/importar` · `/admin/validar`

## Fluxo da administradora
Importar planilha → revisar pendências → publicar em lote → validar contatos (abre o WhatsApp, responde "Este número funcionou?") → ocultar os que não têm número.
