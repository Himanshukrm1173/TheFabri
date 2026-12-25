-- Run once in a dedicated project. The server login is provisioned separately.
create role fabri_runtime nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create schema fabri_private;
revoke all on schema fabri_private from public, anon, authenticated, service_role;
grant usage on schema fabri_private to fabri_runtime;
create table fabri_private.enquiries (
  channel text not null check (channel in ('FS','FG')),
  request_id uuid not null,
  receipt text not null unique check (receipt ~ '^(FS|FG)-[0-9A-F]{16}$' and left(receipt,2)=channel),
  created_at timestamptz not null default now(),
  email_copy text not null check (email_copy in ('pending','unavailable','accepted','failed')),
  details jsonb not null check (jsonb_typeof(details)='object'),
  primary key(channel,request_id)
);
create index enquiries_recent on fabri_private.enquiries(channel,created_at desc);
create table fabri_private.portfolio (
  id text primary key,
  state text not null check (state in ('draft','published','bin','purged')),
  sort bigint not null, revision integer not null check (revision>0),
  project jsonb, updated_at timestamptz not null default now(), expires_at timestamptz,
  check ((state='purged' and project is null) or (state<>'purged' and project is not null and project ? 'id' and project->>'id'=id))
);
create index portfolio_display on fabri_private.portfolio(state,sort);
create table fabri_private.media (
  id uuid primary key, url text unique not null,
  resource text not null check(resource in ('image','video')), mime text not null,
  cloud_id text unique, version bigint, created_at timestamptz not null default now(),
  remove_if_unused boolean not null default false
);
create table fabri_private.activity (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  actor text not null check(actor in ('himanshu','anmol','system')),
  action text not null, item text not null default ''
);
create index activity_recent on fabri_private.activity(at desc);
revoke all on all tables in schema fabri_private from public, anon, authenticated, service_role;
grant select, insert on all tables in schema fabri_private to fabri_runtime;
grant update(email_copy) on fabri_private.enquiries to fabri_runtime;
grant update on fabri_private.portfolio to fabri_runtime;
grant update(remove_if_unused), delete on fabri_private.media to fabri_runtime;
alter table fabri_private.enquiries enable row level security;
alter table fabri_private.portfolio enable row level security;
alter table fabri_private.media enable row level security;
alter table fabri_private.activity enable row level security;
create policy studio_backend on fabri_private.enquiries to fabri_runtime using (true) with check (true);
create policy studio_backend on fabri_private.portfolio to fabri_runtime using (true) with check (true);
create policy studio_backend on fabri_private.media to fabri_runtime using (true) with check (true);
create policy studio_backend on fabri_private.activity to fabri_runtime using (true) with check (true);
