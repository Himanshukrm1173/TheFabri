-- Shared by the two public pages and Founder Desk. No contact or enquiry keys.
create table fabri_private.analytics_events (
  id uuid primary key,
  visitor uuid not null,
  channel text not null check (channel in ('FS','FG')),
  action text not null check (action in (
    'view','nav_home','nav_services','nav_gifts','nav_ai','service_view',
    'service_selected','gift_selected','occasion_selected','gift_style','whatsapp_open',
    'callback_open','enquiry_open','section_open','plan_selected','install_prompt','converted'
  )),
  choice text check (length(choice) between 1 and 32 and choice ~ '^[a-z0-9-]+$'),
  created_at timestamptz not null default now()
);
create index analytics_recent on fabri_private.analytics_events(created_at);
alter table fabri_private.analytics_events enable row level security;
revoke all on fabri_private.analytics_events from public, anon, authenticated, service_role;
grant select, insert on fabri_private.analytics_events to fabri_runtime;
create policy analytics_backend on fabri_private.analytics_events
  to fabri_runtime using (true) with check (true);

-- Scheduled retention runs with the migration owner's privileges.
create extension if not exists pg_cron;
select cron.schedule('fabri-expire-analytics','23 * * * *',
  $$delete from fabri_private.analytics_events where created_at <= now()-interval '90 days'$$);
