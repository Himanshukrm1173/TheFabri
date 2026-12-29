-- One counter per site and India calendar day. No individual request rows.
create table fabri_private.page_totals (
  day date not null,
  channel text not null check (channel in ('FS','FG')),
  total bigint not null check (total > 0),
  primary key (day,channel)
);
alter table fabri_private.page_totals enable row level security;
revoke all on fabri_private.page_totals from public, anon, authenticated, service_role;
grant select, insert, update (total) on fabri_private.page_totals to fabri_runtime;
create policy daily_pages_backend on fabri_private.page_totals
  to fabri_runtime using (true) with check (true);

-- Scheduled retention uses the pg_cron extension from the analytics migration.
select cron.schedule('fabri-expire-page-totals','33 18 * * *',
  $$delete from fabri_private.page_totals where day <= (now() at time zone 'Asia/Kolkata')::date - 90$$);
