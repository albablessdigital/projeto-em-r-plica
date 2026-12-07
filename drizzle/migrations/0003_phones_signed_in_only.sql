-- Telefones só para quem entrou. Visitantes (anon) deixam de ler supplier_phones.
drop policy if exists "Public reads phones of published" on public.supplier_phones;
revoke select on public.supplier_phones from anon;
