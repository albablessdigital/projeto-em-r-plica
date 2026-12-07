-- PARTE 1: tira endereço e mapa da tabela suppliers e guarda numa tabela própria.
-- Não muda quem enxerga o quê (por enquanto, qualquer pessoa logada lê). Seguro de rodar já.
create table if not exists public.supplier_places (
  supplier_id text primary key references public.suppliers(id) on delete cascade on update cascade,
  address text not null default '',
  maps_url text
);
alter table public.supplier_places enable row level security;
revoke all on public.supplier_places from anon;
grant select, insert, update, delete on public.supplier_places to authenticated;

create policy "Admins manage places" on public.supplier_places for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Signed-in read places" on public.supplier_places for select to authenticated
  using (supplier_id in (select id from public.suppliers where published));

insert into public.supplier_places (supplier_id, address, maps_url)
select id, coalesce(address, ''), maps_url from public.suppliers
on conflict (supplier_id) do nothing;

update public.suppliers set address = '', maps_url = null;
