create schema if not exists cws_private;
revoke all on schema cws_private from public, anon, authenticated;
grant usage on schema cws_private to service_role;
create table if not exists cws_private.bootstrap_tokens (
  token text primary key,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
revoke all on table cws_private.bootstrap_tokens from public, anon, authenticated;
grant select, update on table cws_private.bootstrap_tokens to service_role;
-- The one-time bootstrap key is provisioned separately and is never committed to this file.
