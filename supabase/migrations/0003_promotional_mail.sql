-- 宣傳信會入庫，但同客戶查詢分開。Email 頁用 Send mail 選取。
alter table public.conversations
  add column if not exists is_promotional boolean not null default false;

create index if not exists idx_conv_promotional
  on public.conversations (is_promotional, last_message_at desc);
