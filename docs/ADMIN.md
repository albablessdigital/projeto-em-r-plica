# Painel /admin

## Como dar acesso de administrador

1. Abra `/admin`, toque em "Primeiro acesso? Criar conta" e confirme o e-mail.
   Criar a conta **não** dá acesso.
2. Conceda o papel manualmente, rodando no banco (Lovable Cloud → Database → SQL):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'SEU-EMAIL@exemplo.com'
on conflict do nothing;
```

Para remover: `delete from public.user_roles where role = 'admin' and user_id = (select id from auth.users where email = '...');`

Ninguém consegue se promover pelo app: a tabela `user_roles` só permite leitura do próprio papel e não aceita escrita pelo app.

## Fornecedor sem foto
Em Sem foto, escreva até 3 linhas para aparecer no lugar da imagem (app e PDF). Vazio usa a sugestão feita com o nome.

## Contatos
Telefones ficam em `supplier_phones` e endereços em `supplier_places`. Só lê quem pagou (`user_access`) ou é admin; a categoria Importação é aberta.

Para liberar alguém sem pagamento: `insert into public.user_access (user_id, amount) select id, 0 from auth.users where email = '...';`
