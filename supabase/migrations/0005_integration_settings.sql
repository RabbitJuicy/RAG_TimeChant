create table if not exists public.integration_settings (
  id integer primary key default 1 check (id = 1),
  resend_api_key text not null default '',
  resend_webhook_secret text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.integration_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.integration_settings enable row level security;

grant all privileges on table public.integration_settings to service_role;
