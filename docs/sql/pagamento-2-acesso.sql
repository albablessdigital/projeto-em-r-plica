-- PARTE 2 (só no dia de ligar o pagamento): tabelas de acesso e trava de contatos.
-- Depois disto, só quem pagou (ou é admin) lê telefones e endereços.
create table public.user_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  paid_at timestamptz not null default now(),
  asaas_payment_id text unique,
  amount numeric(10,2)
);
alter table public.user_access enable row level security;
revoke all on public.user_access from anon;
revoke insert, update, delete on public.user_access from authenticated;
grant select on public.user_access to authenticated;
create policy "Read own access" on public.user_access for select to authenticated
  using (user_id = (select auth.uid()));

-- Só o servidor (chave de serviço) mexe nestas duas. Sem política = ninguém mais lê.
create table public.pix_charges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  asaas_payment_id text not null unique,
  asaas_customer_id text,
  status text not null default 'PENDING',
  value numeric(10,2) not null,
  pix_payload text,
  pix_image text,
  pix_expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.pix_charges enable row level security;
revoke all on public.pix_charges from anon, authenticated;

create table public.asaas_events (
  id text primary key,
  event text not null,
  payment_id text,
  received_at timestamptz not null default now()
);
alter table public.asaas_events enable row level security;
revoke all on public.asaas_events from anon, authenticated;

create or replace function public.has_access(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_access where user_id = _uid)
      or public.has_role(_uid, 'admin');
$$;
revoke all on function public.has_access(uuid) from public, anon;
grant execute on function public.has_access(uuid) to authenticated;

-- Telefones e endereços: só com acesso.
drop policy "Signed-in read phones published or admin" on public.supplier_phones;
create policy "Paid read phones" on public.supplier_phones for select to authenticated
  using (
    (select public.has_access((select auth.uid())))
    and (supplier_id in (select id from public.suppliers where published)
         or (select public.has_role((select auth.uid()), 'admin')))
  );

drop policy "Signed-in read places" on public.supplier_places;
create policy "Paid read places" on public.supplier_places for select to authenticated
  using (
    (select public.has_access((select auth.uid())))
    and supplier_id in (select id from public.suppliers where published)
  );
