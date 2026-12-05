create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

create table public.suppliers (
  id text primary key,
  name text not null,
  category text not null,
  subcategories text[] not null default '{}',
  city text not null default '',
  state text not null default '',
  address text not null default '',
  description text not null default '',
  cover_image_url text,
  gallery_urls text[] not null default '{}',
  payment_methods jsonb not null default '{}'::jsonb,
  instagram_url text,
  maps_url text,
  minimum_order text,
  delivery_time text,
  ships_nationwide boolean,
  display_order integer not null default 0,
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index suppliers_list_idx on public.suppliers (published, category, featured desc, display_order);

create table public.supplier_phones (
  id uuid primary key default gen_random_uuid(),
  supplier_id text not null references public.suppliers(id) on delete cascade on update cascade,
  number text not null,
  is_whatsapp boolean not null default false,
  position integer not null default 0
);
create index supplier_phones_supplier_idx on public.supplier_phones (supplier_id, position);

create table public.supplier_notes (
  supplier_id text primary key references public.suppliers(id) on delete cascade on update cascade,
  pending text[] not null default '{}',
  contact_status text,
  contact_date date,
  notes text,
  updated_at timestamptz not null default now()
);

grant select on public.suppliers, public.supplier_phones to anon;
grant select, insert, update, delete on public.suppliers, public.supplier_phones, public.supplier_notes to authenticated;
grant all on public.suppliers, public.supplier_phones, public.supplier_notes to service_role;
alter table public.suppliers enable row level security;
alter table public.supplier_phones enable row level security;
alter table public.supplier_notes enable row level security;

create policy "Public reads published suppliers" on public.suppliers for select to anon using (published);
create policy "Signed-in read published or admin all" on public.suppliers for select to authenticated
  using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert suppliers" on public.suppliers for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update suppliers" on public.suppliers for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete suppliers" on public.suppliers for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Contact access lives only here: to restrict to paying users later, change these two policies.
create policy "Public reads phones of published" on public.supplier_phones for select to anon
  using (supplier_id in (select id from public.suppliers where published));
create policy "Signed-in read phones published or admin" on public.supplier_phones for select to authenticated
  using (supplier_id in (select id from public.suppliers where published) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert phones" on public.supplier_phones for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update phones" on public.supplier_phones for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete phones" on public.supplier_phones for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins read notes" on public.supplier_notes for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert notes" on public.supplier_notes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update notes" on public.supplier_notes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete notes" on public.supplier_notes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end $$;
create trigger suppliers_touch before update on public.suppliers for each row execute function public.touch_updated_at();
create trigger supplier_notes_touch before update on public.supplier_notes for each row execute function public.touch_updated_at();