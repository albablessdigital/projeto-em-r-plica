# Projeto em Réplica

Vou replicar um projeto com lovablr

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0f2962b6-b499-4a05-92a8-34984408cb49).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## API do painel de participações
`GET /api/public/painel/metricas?de=AAAA-MM&ate=AAAA-MM` (sem parâmetros: últimos 12 meses; máximo 36).
Cabeçalho `Authorization: Bearer <PAINEL_API_KEY>`. Devolve só números mensais agregados (receita bruta, estornos, taxas, líquida, transações, em centavos BRL, fuso São Paulo). Sem a variável `PAINEL_API_KEY` a rota responde 503. Receita e estornos vêm de `asaas_events` (`ACCESS_GRANTED` e `ACCESS_REVOKED`) com o valor de `pix_charges`; taxas ainda não são registradas e saem 0; assinaturas saem `null`.
