-- 人手跑，唔好放進 0001_init.sql。
-- 先在 Supabase dashboard 開 pg_cron、pg_net，再建 Vault secret：
--   select vault.create_secret('<JOBS_SECRET>', 'jobs_secret');
--   select vault.create_secret('<NEXT_PUBLIC_APP_URL>', 'app_url');

select cron.schedule('run-jobs', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') || '/api/jobs/run',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'jobs_secret')
    ),
    body := '{}'::jsonb
  );
$$);

-- 每日清理：done 超過 14 日嘅 job
select cron.schedule('cleanup-jobs', '0 4 * * *', $$
  delete from public.jobs where status = 'done' and updated_at < now() - interval '14 days';
$$);
