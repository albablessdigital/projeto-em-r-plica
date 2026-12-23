-- Mascaramento da vitrine (pedido do Bruno, 14/12/2026).
-- Fecha a leitura DIRETA no banco/API: sem isto, quem não pagou continua
-- lendo nome/foto/cidade de todos os fornecedores publicados pela API do
-- Supabase, mesmo com a tela mascarada.
--
-- ORDEM: publicar primeiro o código do mascaramento (o servidor passa a ler
-- com a chave de serviço e mascara antes de responder) e rodar este SQL logo
-- em seguida. Rodar antes do código esconde os fornecedores do site atual.
--
-- Categoria gratuita (isca): 'importacao'. Para mudar, trocar aqui e em
-- src/config/masking.ts (FREE_CATEGORY_IDS), sempre os dois juntos.
--
-- Inclui o pré-requisito do pagamento (user_access, pix_charges, asaas_events),
-- que ainda não estava aplicado em 14/12/2026: sem user_access/has_access,
-- qualquer pessoa logada lia telefones e endereços.

-- 1) Acesso pago ------------------------------------------------------------
create table if not exists public.user_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  paid_at timestamptz not null default now(),
  asaas_payment_id text unique,
  amount numeric(10,2)
);
alter table public.user_access enable row level security;
revoke all on public.user_access from anon;
revoke insert, update, delete on public.user_access from authenticated;
grant select on public.user_access to authenticated;
drop policy if exists "Read own access" on public.user_access;
create policy "Read own access" on public.user_access for select to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.pix_charges (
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

create table if not exists public.asaas_events (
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

-- Telefones e endereços: só quem pagou (ou categoria gratuita, no telefone).
drop policy if exists "Signed-in read phones published or admin" on public.supplier_phones;
drop policy if exists "Paid read phones" on public.supplier_phones;
create policy "Paid read phones" on public.supplier_phones for select to authenticated
  using (
    supplier_id in (
      select id from public.suppliers
      where published
        and (category = 'importacao' or (select public.has_access((select auth.uid()))))
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  );

drop policy if exists "Signed-in read places" on public.supplier_places;
drop policy if exists "Paid read places" on public.supplier_places;
create policy "Paid read places" on public.supplier_places for select to authenticated
  using (
    supplier_id in (
      select id from public.suppliers
      where published
        and (category = 'importacao' or (select public.has_access((select auth.uid()))))
    )
  );

-- 2) Fornecedores: leitura direta só da categoria gratuita ou de quem pagou --
drop policy if exists "Public reads published suppliers" on public.suppliers;
drop policy if exists "Signed-in read published or admin all" on public.suppliers;
drop policy if exists "Free category read suppliers" on public.suppliers;
drop policy if exists "Paid read suppliers" on public.suppliers;
create policy "Free category read suppliers" on public.suppliers
  for select to anon, authenticated
  using (published and category = 'importacao');
create policy "Paid read suppliers" on public.suppliers
  for select to authenticated
  using (
    (published and (select public.has_access((select auth.uid()))))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- 3) Fotos: idem no bucket privado ------------------------------------------
create or replace function public.free_photo_paths() returns setof text
language sql stable security definer set search_path = public as $$
  select cover_image_url from public.suppliers
   where published and category = 'importacao' and cover_image_url is not null
  union
  select unnest(gallery_urls) from public.suppliers
   where published and category = 'importacao'
$$;
revoke all on function public.free_photo_paths() from public;
grant execute on function public.free_photo_paths() to anon, authenticated;

drop policy if exists "Public reads photos of published suppliers" on storage.objects;
drop policy if exists "Signed-in read published photos or admin all" on storage.objects;
drop policy if exists "Free category read photos" on storage.objects;
drop policy if exists "Paid read photos" on storage.objects;
create policy "Free category read photos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'supplier-photos' and name in (select public.free_photo_paths()));
create policy "Paid read photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'supplier-photos'
    and (
      ((select public.has_access((select auth.uid())))
        and name in (select public.published_photo_paths()))
      or (select public.has_role((select auth.uid()), 'admin'))
    )
  );
