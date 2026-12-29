create table if not exists public.site_items (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.client_sites(id) on delete cascade,
  item_type text not null check (item_type in ('blog','product','gallery')),
  title text not null,
  slug text not null,
  summary text not null default '',
  body text not null default '',
  image_url text not null default '',
  price numeric(12,2),
  status text not null default 'draft' check (status in ('draft','published')),
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, item_type, slug)
);
create index if not exists site_items_public_feed_idx on public.site_items (site_id, item_type, status, sort_order, created_at desc);
alter table public.site_items enable row level security;
revoke all on table public.site_items from anon, authenticated;
grant select on table public.site_items to anon;
grant select, insert, update, delete on table public.site_items to authenticated;
create policy "Public can read published site items" on public.site_items for select to anon
using (status = 'published' and exists (select 1 from public.client_sites s where s.id = site_items.site_id and s.status = 'active'));
create policy "Site owners and admins read site items" on public.site_items for select to authenticated
using (exists (select 1 from public.client_sites s where s.id = site_items.site_id and (s.owner_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'cws_admin')));
create policy "Site owners and admins insert site items" on public.site_items for insert to authenticated
with check (created_by = (select auth.uid()) and exists (select 1 from public.client_sites s where s.id = site_items.site_id and (s.owner_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'cws_admin')));
create policy "Site owners and admins update site items" on public.site_items for update to authenticated
using (exists (select 1 from public.client_sites s where s.id = site_items.site_id and (s.owner_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'cws_admin')))
with check (created_by = (select auth.uid()) and exists (select 1 from public.client_sites s where s.id = site_items.site_id and (s.owner_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'cws_admin')));
create policy "Site owners and admins delete site items" on public.site_items for delete to authenticated
using (exists (select 1 from public.client_sites s where s.id = site_items.site_id and (s.owner_id = (select auth.uid()) or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'cws_admin')));
create or replace function public.set_site_items_updated_at() returns trigger language plpgsql set search_path = pg_catalog as $
begin new.updated_at = pg_catalog.now(); return new; end; $;
create trigger set_site_items_updated_at before update on public.site_items for each row execute function public.set_site_items_updated_at();
