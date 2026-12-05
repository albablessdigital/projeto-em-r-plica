drop policy "Anyone reads supplier photos" on storage.objects;
drop policy "Signed-in read supplier photos" on storage.objects;

create or replace function public.published_photo_paths()
returns setof text language sql stable security definer set search_path = public
as $$
  select cover_image_url from public.suppliers where published and cover_image_url is not null
  union
  select unnest(gallery_urls) from public.suppliers where published
$$;
revoke execute on function public.published_photo_paths() from public;
grant execute on function public.published_photo_paths() to anon, authenticated, service_role;

create policy "Public reads photos of published suppliers" on storage.objects for select to anon
  using (bucket_id = 'supplier-photos' and name in (select public.published_photo_paths()));
create policy "Signed-in read published photos or admin all" on storage.objects for select to authenticated
  using (bucket_id = 'supplier-photos' and (
    name in (select public.published_photo_paths())
    or (select public.has_role((select auth.uid()), 'admin'))
  ));