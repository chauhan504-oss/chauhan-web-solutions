alter table public.profiles add column if not exists email text;
create index if not exists profiles_email_lower_idx on public.profiles (lower(email)) where email is not null;
