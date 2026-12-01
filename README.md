# TimeChant RAG

內部 CS / Sales 用。規格見 `01-project-overview.md`、`02-technical-requirements.md`、`03-design-requirements.md`。未填的資料見 `PROGRESS.md`。

## 本地跑

1. 安裝 [Docker](https://www.docker.com/) 同 Node.js 22。
2. 抄環境變數：`copy .env.example .env`，填 Supabase 三條 key。`NEXT_PUBLIC_APP_URL` 本地用 `http://localhost:3000`。
3. 在 Supabase SQL editor 跑 `supabase/migrations/0001_init.sql`。
4. Supabase Auth 關閉「Allow new users to sign up」。Site URL 同 Redirect URLs 加 `http://localhost:3000/auth/callback`。登入只用電郵同密碼。
5. 在 Supabase dashboard 手動建第一個 user，然後跑：

```sql
update profiles set role = 'admin' where email = '你的email@rabbitjuicy.com';
```

6. `npm install`
7. `npm run dev`，開 <http://localhost:3000>
8. 或者用 Docker：`docker compose up --build`（`.env` 要已填 `NEXT_PUBLIC_*`，build 時會寫入）

`npm run build` 用 webpack，唔加 `--turbopack`。

## 之後先做

- 推上 GitHub（repo 帳號未定，見 `PROGRESS.md`）
- AWS 用同一個 Docker image。M1 未接 AWS
- Resend、收信 subdomain、pg_cron：M2。`supabase/cron.sql` 要等 Vault secret 先跑
- 主 domain `rabbitjuicy.com` 的 MX 唔改

## 密鑰

`.env` 唔好 commit。Service role key 只可以在 server 用。
