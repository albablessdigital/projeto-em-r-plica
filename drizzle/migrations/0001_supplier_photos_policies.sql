create policy "Anyone reads supplier photos" on storage.objects for select to anon
  using (bucket_id = 'supplier-photos');
create policy "Signed-in read supplier photos" on storage.objects for select to authenticated
  using (bucket_id = 'supplier-photos');
create policy "Admins upload supplier photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'supplier-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update supplier photos" on storage.objects for update to authenticated
  using (bucket_id = 'supplier-photos' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'supplier-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete supplier photos" on storage.objects for delete to authenticated
  using (bucket_id = 'supplier-photos' and (select public.has_role((select auth.uid()), 'admin')));