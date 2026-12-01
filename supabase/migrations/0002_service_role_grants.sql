-- 新 Supabase project 用 SQL 建表之後，service_role 未必有表權限。
-- App 只用 service role 讀寫資料表，所以要明確授權。
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;

select email, role, is_active
from public.profiles
where email = 'timechantasia@gmail.com';
