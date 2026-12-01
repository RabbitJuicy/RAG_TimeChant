-- 02 §5。之後改動開新 migration，唔准改呢份。
-- pg_cron / pg_net 喺 dashboard 開。cron.schedule 放 supabase/cron.sql。

create extension if not exists vector;
create extension if not exists pg_trgm;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  is_active boolean not null default true,
  notify_new_conversation boolean not null default true,
  notify_customer_reply boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- role 一律 'staff'，唔准讀 user metadata 決定 role（防止有人自己升做 admin）
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.mailboxes (
  id uuid primary key default gen_random_uuid(),
  address text not null unique check (address = lower(address)),
  display_name text not null,
  signature text not null default '',
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index uq_mailboxes_one_default on public.mailboxes(is_default) where is_default;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  mailbox_id uuid not null references public.mailboxes(id),
  customer_email text not null,
  customer_name text,
  subject text not null default '',
  status text not null default 'unassigned'
    check (status in ('unassigned', 'in_progress', 'closed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  category text check (category in ('產品查詢', '報價請求', '投訴', '技術支援', '其他')),
  snippet text,
  is_read boolean not null default false,
  last_message_at timestamptz not null default now(),
  last_message_direction text not null default 'inbound'
    check (last_message_direction in ('inbound', 'outbound')),
  first_response_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_in_progress_has_assignee
    check (status <> 'in_progress' or assigned_to is not null)
);
create trigger trg_conversations_updated before update on public.conversations
  for each row execute function public.set_updated_at();

create index idx_conv_status_last on public.conversations(status, last_message_at desc);
create index idx_conv_assigned on public.conversations(assigned_to, status);
create index idx_conv_category on public.conversations(category);
create index idx_conv_customer on public.conversations(customer_email);
create index idx_conv_subject_trgm on public.conversations using gin (subject gin_trgm_ops);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  direction text not null check (direction in ('inbound', 'outbound')),
  resend_email_id text unique,
  message_id text unique,
  in_reply_to text,
  references_ids text[] not null default '{}',
  from_address text not null,
  from_name text,
  to_addresses text[] not null default '{}',
  cc_addresses text[] not null default '{}',
  subject text not null default '',
  body_text text,
  body_html text,
  sent_by uuid references public.profiles(id),
  send_status text check (send_status in ('sending', 'sent', 'failed')),
  send_error text,
  ai_status text not null default 'pending'
    check (ai_status in ('pending', 'done', 'failed', 'skipped')),
  created_at timestamptz not null default now()
);
create index idx_msg_conv on public.messages(conversation_id, created_at);
create index idx_msg_body_trgm on public.messages using gin (body_text gin_trgm_ops);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  resend_attachment_id text,
  filename text not null,
  content_type text,
  size_bytes bigint,
  storage_path text,
  status text not null default 'pending'
    check (status in ('pending', 'stored', 'skipped', 'failed')),
  created_at timestamptz not null default now(),
  unique (message_id, resend_attachment_id)
);

create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  reply_to_message_id uuid references public.messages(id) on delete set null,
  body text not null,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'discarded')),
  is_ai_generated boolean not null default false,
  edited_by_human boolean not null default false,
  created_by uuid references public.profiles(id),
  sent_message_id uuid references public.messages(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_drafts_updated before update on public.drafts
  for each row execute function public.set_updated_at();

create unique index uq_drafts_one_active on public.drafts(conversation_id)
  where status in ('pending', 'sending');

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);
create index idx_notes_conv on public.notes(conversation_id, created_at);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  action text not null check (action in
    ('claimed', 'released', 'reassigned', 'closed', 'reopened', 'reply_sent', 'note_added', 'category_changed')),
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index idx_activity_conv on public.activity_logs(conversation_id, created_at);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.knowledge_sources(id) on delete cascade,
  chunk_index int not null,
  content text not null,
  embedding vector(1024) not null,
  embedding_model text not null,
  created_at timestamptz not null default now()
);
create index idx_knowledge_embedding on public.knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('ai_process', 'push_notify', 'fetch_attachments')),
  payload jsonb not null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'done', 'failed')),
  attempts int not null default 0,
  max_attempts int not null default 5,
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_jobs_updated before update on public.jobs
  for each row execute function public.set_updated_at();
create index idx_jobs_pending on public.jobs(run_after) where status in ('queued', 'running');

create table public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  task text not null check (task in ('process', 'regenerate', 'embed_query', 'embed_document', 'health')),
  model text not null,
  success boolean not null,
  error_message text,
  prompt_tokens int,
  completion_tokens int,
  latency_ms int,
  message_id uuid references public.messages(id) on delete set null,
  triggered_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index idx_ai_logs_created on public.ai_logs(created_at desc);

create or replace function public.ingest_inbound_message(p jsonb)
returns table (out_message_id uuid, out_conversation_id uuid, out_is_new boolean)
language plpgsql as $$
declare
  v_msg uuid;
  v_conv uuid;
  v_new_conv boolean := false;
  v_received timestamptz := coalesce((p->>'received_at')::timestamptz, now());
  v_row public.conversations%rowtype;
begin
  select m.id, m.conversation_id into v_msg, v_conv
  from public.messages m
  where m.resend_email_id = p->>'resend_email_id'
     or (p->>'message_id' is not null and m.message_id = p->>'message_id')
  limit 1;
  if v_msg is not null then
    return query select v_msg, v_conv, false;
    return;
  end if;

  if p->>'conversation_hint' is not null then
    select c.id into v_conv from public.conversations c
    where c.id = (p->>'conversation_hint')::uuid;
  end if;

  if v_conv is null then
    select m.conversation_id into v_conv
    from public.messages m
    where m.message_id in (select jsonb_array_elements_text(coalesce(p->'thread_message_ids', '[]'::jsonb)))
    order by m.created_at desc
    limit 1;
  end if;

  if v_conv is null then
    insert into public.conversations (mailbox_id, customer_email, customer_name, subject, last_message_at)
    values ((p->>'mailbox_id')::uuid, lower(p->>'from_address'), p->>'from_name',
            coalesce(p->>'subject', ''), v_received)
    returning id into v_conv;
    v_new_conv := true;
  end if;

  insert into public.messages (
    conversation_id, direction, resend_email_id, message_id, in_reply_to, references_ids,
    from_address, from_name, to_addresses, cc_addresses, subject, body_text, body_html, created_at)
  values (
    v_conv, 'inbound', p->>'resend_email_id', p->>'message_id', p->>'in_reply_to',
    array(select jsonb_array_elements_text(coalesce(p->'references_ids', '[]'::jsonb))),
    lower(p->>'from_address'), p->>'from_name',
    array(select jsonb_array_elements_text(coalesce(p->'to_addresses', '[]'::jsonb))),
    array(select jsonb_array_elements_text(coalesce(p->'cc_addresses', '[]'::jsonb))),
    coalesce(p->>'subject', ''), p->>'body_text', p->>'body_html', v_received)
  returning id into v_msg;

  if not v_new_conv then
    select * into v_row from public.conversations where id = v_conv for update;
    if v_row.status = 'closed' then
      if v_row.assigned_to is not null and exists
         (select 1 from public.profiles where id = v_row.assigned_to and is_active) then
        update public.conversations set status = 'in_progress', closed_at = null where id = v_conv;
      else
        update public.conversations set status = 'unassigned', assigned_to = null, closed_at = null where id = v_conv;
      end if;
      insert into public.activity_logs (conversation_id, actor_id, action) values (v_conv, null, 'reopened');
    end if;
    update public.conversations
       set last_message_at = greatest(last_message_at, v_received),
           last_message_direction = 'inbound',
           is_read = false
     where id = v_conv;
  end if;

  insert into public.jobs (type, payload) values
    ('push_notify', jsonb_build_object('message_id', v_msg, 'is_new_conversation', v_new_conv)),
    ('ai_process',  jsonb_build_object('message_id', v_msg));
  if coalesce((p->>'has_attachments')::boolean, false) then
    insert into public.jobs (type, payload)
    values ('fetch_attachments', jsonb_build_object('message_id', v_msg));
  end if;

  return query select v_msg, v_conv, true;
end $$;

create or replace function public.claim_jobs(batch_size int default 5)
returns setof public.jobs language sql as $$
  update public.jobs
     set status = 'running', locked_at = now(), attempts = attempts + 1
   where id in (
     select id from public.jobs
      where (status = 'queued' and run_after <= now())
         or (status = 'running' and locked_at < now() - interval '10 minutes')
      order by run_after
      limit batch_size
      for update skip locked
   )
  returning *;
$$;

create or replace function public.match_knowledge_chunks(
  query_embedding vector(1024),
  match_count int default 5,
  match_threshold float default 0.5
)
returns table (id uuid, content text, source_name text, similarity float)
language sql stable as $$
  select k.id, k.content, s.name,
         1 - (k.embedding <=> query_embedding) as similarity
  from public.knowledge_chunks k
  join public.knowledge_sources s on s.id = k.source_id
  where 1 - (k.embedding <=> query_embedding) > match_threshold
  order by k.embedding <=> query_embedding
  limit match_count;
$$;

alter table public.profiles            enable row level security;
alter table public.mailboxes           enable row level security;
alter table public.conversations       enable row level security;
alter table public.messages            enable row level security;
alter table public.attachments         enable row level security;
alter table public.drafts              enable row level security;
alter table public.notes               enable row level security;
alter table public.activity_logs       enable row level security;
alter table public.push_subscriptions  enable row level security;
alter table public.knowledge_sources   enable row level security;
alter table public.knowledge_chunks    enable row level security;
alter table public.jobs                enable row level security;
alter table public.ai_logs             enable row level security;

revoke execute on function public.ingest_inbound_message(jsonb) from public, anon, authenticated;
revoke execute on function public.claim_jobs(int) from public, anon, authenticated;
revoke execute on function public.match_knowledge_chunks(vector, int, float) from public, anon, authenticated;

-- 伺服器只用 service role 呼叫呢三個 function。revoke public 之後要明確授權。
grant execute on function public.ingest_inbound_message(jsonb) to service_role;
grant execute on function public.claim_jobs(int) to service_role;
grant execute on function public.match_knowledge_chunks(vector, int, float) to service_role;
