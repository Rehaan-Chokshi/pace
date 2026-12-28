begin;
create table if not exists public.pace_google_links(
 user_id uuid primary key references auth.users(id) on delete cascade,
 sealed text not null,
 calendar_id text,
 lease_until timestamptz not null default 'epoch',
 lease_id uuid
);
alter table public.pace_google_links enable row level security;
revoke all on public.pace_google_links from public, anon, authenticated;
grant select, insert, update, delete on public.pace_google_links to service_role;
commit;
