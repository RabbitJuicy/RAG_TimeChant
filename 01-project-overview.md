# 01 — Project Overview
## Smart Email System（客戶郵件管理系統）

> 版本：v2.2（2026-11-29 項目擁有人修訂：回覆集中在平台）
> 文件組：`01-project-overview.md`（本文件）/ `02-technical-requirements.md` / `03-design-requirements.md` / `PROGRESS.md`（缺漏同進度）
>
> v2.1 修訂：網域用 `rabbitjuicy.com`。代碼放 GitHub，用 Docker 行 app，之後同一個 image 上 AWS。取代 v2.0 的 Vercel。郵件仍用 Resend，資料庫仍用 Supabase。未填項目見 `PROGRESS.md`。
>
> v2.2 修訂：系統名 **TimeChant RAG**。保留下來的客人信全部在本平台回覆，用來睇同事回覆效率，亦方便大家共用一個平台管理。Gmail 只負責把信轉寄入來，同事不要在 Gmail 回覆。寄件人必須是 Resend 已驗證的域名，`gmail.com` 不能做寄件人。社交媒體、中文、宣傳信不入庫。
>
> v2.3 修訂：畫面標題同系統名改為 **RAG Email System**（2026-12-13）。登入頁左上、頁首同瀏覽器分頁都用這個名。

> ## ⚠️ 畀 Cursor / Claude Code 嘅最高指令
> 1. **嚴格按照文件執行。** 文件之間如有衝突：技術細節以 `02` 為準，視覺以 `03` 為準。同 `PROGRESS.md` 最新決定有衝突時，跟 `PROGRESS.md`。
> 2. **遇到文件冇寫、寫得唔清楚、或者你覺得文件有錯，必須停低問項目擁有人，唔准自己估。**
> 3. 一次只做一個 Milestone（§7）。做完要等項目擁有人檢查，先可以開始下一個。
> 4. 唔准加文件冇要求嘅功能（見 §9「範圍外」）。
> 5. 每次 session 完結前必須更新 `PROGRESS.md`（見 §8）。

---

## 1. 項目目標

建立一個內部客戶郵件管理系統，畀 CS / Sales 團隊用嚟：

- 集中接收同管理客戶 email（支援多個收件地址，例如 Gmail、`@timechant.com`，或其他地址）
- 保留下來的客人信全部在 RAG Email System 回覆。同事不要在 Gmail 或其他郵箱直接回覆
- AI 自動分類、摘要、草擬回覆
- 團隊協作：睇完一封信再交給一位同事、內部備註、狀態追蹤
- 統計回覆時效同工作量。只計算在本平台寄出的回覆

**核心原則（優先次序由高至低）：**
1. **Email 收發穩定**：email 唔可以甩、唔可以重複入庫、唔可以寄重複
2. **AI 係輔助，唔係必需**：AI 壞咗，收信、睇信、回覆都要照常運作
3. **人手把關**：AI 草稿**永遠唔可以自動寄出**，一定要同事撳「寄出」
4. **成本可控**：用低成本方案（實際月費見 `02` §15）

---

## 2. 用戶角色

| 角色 | DB 值 | 權限 |
|---|---|---|
| **Admin** | `admin` | Staff 全部權限 + 同事管理 + 收件地址管理 + 知識庫管理 + 統計 + AI 健康檢查 + 改派他人跟進中嘅對話 |
| **Staff**（CS / Sales） | `staff` | 睇所有對話、用同事名掣交一封信、回覆、改草稿、加備註、標記完成、改自己嘅通知設定 |

- 冇公開註冊。所有帳戶由 Admin 邀請建立。
- 只用電郵密碼登入。登入頁冇 GitHub 掣。公開註冊保持關閉。
- 第一個 Admin 用 SQL 手動設定（見 `02` README 步驟）。

---

## 3. 技術棧（總覽）

| 層 | 技術 |
|---|---|
| 前端 + 後端 | Next.js 15（App Router）+ TypeScript strict |
| DB | Supabase Postgres（用 `@supabase/supabase-js`，SQL migration 管理，**唔用 Prisma**） |
| 認證 | Supabase Auth（email + password） |
| Email 收信 | Resend Inbound → 自建 webhook `/api/webhooks/resend` |
| Email 寄信 | Resend API |
| AI | OpenRouter + 國產模型（DeepSeek 預設） |
| Queue | Postgres `jobs` 表 + Supabase pg_cron 每分鐘觸發 |
| 檔案 | Supabase Storage（附件） |
| 部署 | GitHub（代碼）+ Docker（行 app）+ AWS（上線）。唔用 Vercel |

版本、原因同細節**全部以 `02-technical-requirements.md` 為準**。本表只係總覽。

> ⚠️ **地區限制（鐵則）**：香港用唔到 Anthropic / OpenAI 官方 API；
> 就算經 OpenRouter，Claude / GPT / Gemini 嘅 upstream 都會 block 香港 IP。
> **所有 AI 功能只可以用國產模型**（DeepSeek / Qwen / GLM / Kimi），
> model id 全部由環境變數控制，詳見 `02` §9。

---

## 4. 核心概念（開發前必須理解）

### 4.1 對話（Conversation）同訊息（Message）
- **對話** = 同一位客戶嘅同一件事，等同一張 ticket。列表頁每一行係一個對話。
- **訊息** = 一封真實 email。客戶寄入嚟嘅係 `inbound`，公司寄出去嘅係 `outbound`。
- 一個對話有多封訊息，按時間排列就係詳情頁嘅 thread。
- 狀態、負責人、分類、摘要都屬於**對話**，唔屬於訊息。

### 4.2 對話狀態（全系統只有呢三個）

| DB 值 | 畫面（英文） | 意思 |
|---|---|---|
| `unassigned` | Unassigned | 新對話，未有人跟 |
| `in_progress` | Assigned | 有同事跟（`assigned_to` 必須有值） |
| `closed` | Closed | 處理完 |

分類值在資料庫用繁體：產品查詢、報價請求、投訴、技術支援、其他。畫面顯示英文：Product enquiry、Quote request、Complaint、Technical support、Other。

**狀態變化規則：**
- 新 email 開新對話 → `unassigned`
- 睇信、打開詳情，都唔會把睇的人變成跟進人
- 用該封信上的同事名掣交給一位在職同事 → `in_progress`，`assigned_to` = 該同事。一次只交一封信
- 別人已經跟進時，只有 Admin 可以再交給另一位同事
- 「標記完成」→ `closed`
- 寄出一封仍是 `unassigned` 的信，寄件人變成跟進人：`in_progress`，`assigned_to` 係撳 Send 的同事。睇信仍然唔會自動變成跟進人。原因：項目擁有人 2026-12-05 確認。寄信路徑已經係咁做
- **已完成嘅對話收到客戶新回覆 → 自動重開**：原負責人仲在職就變 `in_progress`，否則變 `unassigned`
- 「已回覆 / 等客戶回覆」唔係狀態，係由最後一封訊息嘅方向（`last_message_direction`）推算出嚟

---

## 5. 核心功能

### 5.1 收信（Inbound）
- 客戶寄信去公司嘅收件地址 → Resend 收信 → call 我哋嘅 webhook
- 公司已有的 Gmail 或其他郵箱，用轉寄把信交入 Resend。程式不登入那個郵箱，也不用 POP3
- 社交媒體、中文（主旨或內文有漢字）、宣傳信不入庫
- 同事睇完一封信，可以撳 Block as junk，擋住那個寄件地址之後再寄來的信。Admin 可以在 Settings 設定 junk keywords。新信的主旨或內文含有任何一個 keyword，都不入庫
- Webhook 要快：驗證簽名、拎內文、入庫、排 job，然後即刻回 200
- 去重：用 Resend `email_id` 同 RFC `Message-ID`，兩樣都有 unique constraint
- 自動歸入對話：靠回覆地址入面嘅對話 ID，或者 `In-Reply-To` / `References` header；都對唔上就開新對話
- 附件：webhook 只記錄有附件，下載同存去 Supabase Storage 交畀背景 job 做

### 5.2 寄信（Outbound）
- 經 Resend 由對應嘅公司收件地址寄出
- 寄件人必須是 Resend 已驗證域名上的地址。`gmail.com` 可以收信，不能做寄件人
- 同事只在 RAG Email System 撳寄出。在 Gmail 回覆的信不會進入平台，也不計入回覆效率
- 設定正確嘅 threading header，客戶回覆會自動返入同一個對話
- 寄出嘅信存入 `messages`（`direction = outbound`）
- 唔可以重複寄：撳兩下、網絡 retry 都只會寄一次

### 5.3 列表 / 詳情
- 畫面用英文。列表欄位：Customer、Conversation、Number、Staff、Waiting
- 資料夾：Unassigned、Mine、Drafts、Assigned、Closed
- 詳情：完整 thread、附件、RAG draft（可編輯，人撳 Send 先寄）、同事名掣

### 5.4 AI 功能（OpenRouter + 國產模型）
- **分類**：產品查詢 / 報價請求 / 投訴 / 技術支援 / 其他
- **摘要**：一至兩句，顯示喺列表
- **草擬回覆**：參考知識庫（RAG），存入 `drafts` 表，等同事修改後先寄。入庫的信是英文，草稿用英文
- **RAG 搜尋模型**：只用 OpenRouter 的 Qwen embedding，`qwen/qwen3-embedding-8b`。唔用其他 embedding 搜尋知識庫
- **每週一更新知識庫**（2026-12-05 項目擁有人指定，並要標在本檔）：香港時間每一個星期一，AI 要返 Google Drive 資料夾「AI agent」睇產品說明有冇更新。有更新先用 `qwen/qwen3-embedding-8b` 重新嵌入。冇更新就唔好重新嵌入。`01`、`02`、`03`、`PROGRESS` 唔入知識庫。檢查已寫入 app：第一次只記錄修改時間，不會把全部說明再嵌入；之後只嵌入修改時間有變的檔。2026-12-05 已用 TimeChant RAG 專案 `timechant-rag` 的服務帳戶 Monday Drive 接上，只讀。資料夾「AI agent」已共用給這個帳戶作檢視者。第一次檢查已記錄 15 份產品說明的修改時間，沒有重新嵌入。n8n 專案沒有使用
- **知識庫頁**：`/admin/knowledge`，只限 Admin。上面加來源（名稱、貼上文字，或 `.txt` / `.md`，最大 2 MB），下面列表顯示來源名稱、加入日期、段數，刪除前先確認。顏色用 `03` §2。2026-12-05 項目擁有人要代理自己定這個版面
- **讀信的寫法同內容**：寫回覆之前，AI 要讀這一封信的寫法同內容，以及這段對話裡已有的信
- **寫回覆的模型**：用平價的 `deepseek/deepseek-v4-flash`，或更新的 DeepSeek。這個模型失敗，先先試後備模型
- **回覆頁 AI agent**：同事可以寫想點改這份草稿，撳 Write。結果可以 Insert 入草稿，例如一句 `With very best regards,`。人仍然要撳 Send 先寄出。顏色用 `03` §2，唔用外來樣例的紫色。2026-12-05 已放在回覆頁
- **中文信不入庫**，所以沒有中文回覆流程。2026-12-06 項目擁有人決定：客戶寫簡體時，回覆用繁體同英文，不用簡體。中文信仍然不入庫，所以仍未寫中文回覆程式
- **唔准作資料**：知識庫冇嘅資料，草稿入面要標「[需確認]」
- **唔准做其他工作**：每封入庫的信先對 Google Drive 的產品說明。對唔到時，草稿只可以寫 `This question is not related to our current matters. Please contact customer service. A customer service member will review it.` 唔再呼叫聊天模型
- **失敗處理**：AI 失敗唔影響入庫。系統自動試下一個後備 model；全部失敗就由 queue 自動 retry（最多 5 次）。Admin 可以用 `/api/ai/health` 檢查

### 5.5 團隊協作
- 睇完一封信之後，用同事名掣把該封信交給一位同事。睇信的人不會自動變成跟進人
- 同一個收件地址可以有不同同事跟不同的信
- 別人已跟進時，只有 Admin 可以再交。標記完成仍在
- 內部備註（客戶睇唔到）
- 處理記錄：邊個幾時做咗乜

### 5.6 通知（PWA Push）
- 有新對話 → 通知有開「新查詢通知」嘅同事
- 跟進中嘅對話有客戶回覆 → 通知負責人（佢要開咗「跟進中客戶回覆通知」）
- 通知唔等 AI，收到信就即刻發

### 5.7 統計 Dashboard（只限 Admin）
- 每日新對話數、回覆率、平均首次回覆時間
- 回覆效率只計算在 RAG Email System 寄出的回覆。在 Gmail 直接回覆的信不計算
- 分類分佈、各同事處理量
- 時區一律用 `Asia/Hong_Kong`

---

## 6. 開工前項目擁有人要決定（AI 唔准自己決定）

- [x] **公司網域**：`rabbitjuicy.com`（已購買）。App 公開網址係 `https://www.rabbitjuicy.com`（2026-12-01 確認，同日由 `app.rabbitjuicy.com` 改為 www）。本地開發仍然用 `http://localhost:3000`。`n8n` 同 `freescout` 唔改。
- [x] **收件 domain**：主 domain 的 MX 唔改。收信用 subdomain，MX 指去 Resend。App 若在 `rabbitjuicy.com` 或 `app.rabbitjuicy.com`，收信域係 `cs.rabbitjuicy.com`；App 若在 `cs.rabbitjuicy.com`，收信域係 `mail.rabbitjuicy.com`。
- [ ] **收件地址清單**：例如 `support@cs.rabbitjuicy.com`。地址、顯示名、簽名、default 未提供。
- [x] **客戶用簡體中文寫信**：回覆用繁體同英文，不用簡體。中文信仍然不入庫，所以仍未寫中文回覆程式。原因：項目擁有人 2026-12-06 指定
- [x] **私隱**：接受。客戶 email 內容可以經 OpenRouter 傳去文件寫明的國產模型處理。聊天用 DeepSeek，失敗再試 Qwen 同 GLM。搜尋用 Qwen embedding。原因：項目擁有人 2026-12-01 選擇。知識庫頁面等版面，未做畫面。
- [x] **月費方向**：唔用 Vercel。用 AWS + Resend + Supabase + OpenRouter（見 `02` §15）。AWS 帳號未接入。
- [x] **回覆集中在平台**：系統名 RAG Email System（2026-12-13 由 TimeChant RAG 改名）。客人信在本平台回覆，用來睇同事效率同埋共用管理。Gmail 只轉寄入來。原因：項目擁有人 2026-11-29 指定集中回覆，2026-12-13 指定這個名。

---

## 7. 開發順序（Milestones）

| 階段 | 內容 | 完成標準 |
|---|---|---|
| **M1** | 專案初始化 + DB migration + Supabase Auth + 邀請同事 + Docker 本地跑 + 代碼放 GitHub | 可以登入，Admin 可以邀請同事，見到空列表。AWS 上線等 image 跑通 |
| **M2** | 收信 + 寄信 + Queue + threading + 附件（冇 AI） | 同一個 webhook 送兩次只入庫一次。主旨或內文有漢字的信不入庫。客戶回覆回到同一個對話 |
| **M3** | 列表 / 詳情 / filter / 同事名掣交收 / 備註 / 處理記錄 + PWA + Push | 可以打開一封信，交給一位同事，再在手機收到通知。打開信不會把自己變成跟進人 |
| **M4** | AI 分類 + 摘要 + 草稿 | 新 email 自動出分類同草稿；故意整壞 API key，email 照入 |
| **M5** | RAG 知識庫 + 統計 Dashboard | 知識庫有「開瓶後冷藏 3 日」時，草稿使用這句，不准改數字。知識庫沒有售價時，草稿寫「[需確認]」，不准自己作價。統計頁同知識庫頁等版面，未給之前不算這兩頁完成 |
| **M6** | 上線 + 監控 + 優化 | Production 上線，`/api/ai/health` 正常，jobs 冇長期 failed |

每個 milestone 嘅細 task 同次序見 `02` §16。

---

## 8. 開發進度記錄（強制要求）📋

每次 session 完結前**必須更新 repo 根目錄嘅 `PROGRESS.md`**。

```markdown
# PROGRESS.md — 開發進度記錄

> 最後更新：YYYY-MM-DD

## 目前狀態
- 進行中嘅 Milestone：Mx
- 整體完成度：約 xx%

## 里程碑總覽
- [x] M1 初始化 + DB + Auth（完成：YYYY-MM-DD）
- [ ] M2 收發信 + Queue（進行中，約 60%）
- [ ] M3 UI + 協作 + PWA/Push
- [ ] M4 AI
- [ ] M5 RAG + Dashboard
- [ ] M6 上線

## 待項目擁有人決定 / 回答
- [例如：客戶用簡體中文時，草稿用繁體定簡體？]

## 工作日誌

### YYYY-MM-DD
**完成咗：**
- ✅ [例如：supabase/migrations/0001_init.sql — 全部表 + RLS]
- ✅ [例如：POST /api/webhooks/resend + 簽名驗證 + 去重]

**改動咗嘅檔案：**
- `supabase/migrations/0001_init.sql` — 新增
- `app/api/webhooks/resend/route.ts` — 新增

**測試結果：**
- [例如：同一個 webhook 送兩次，只入庫一次 ✅]

**同文件唔同嘅地方（必須列明原因）：**
- [冇就寫「冇」]

**發現嘅問題 / 注意事項：**
- [例如：Resend 會覆蓋自訂 Message-ID，已改用 email.sent webhook 記錄]

**下一步：**
- [ ] ...
```

---

## 9. 範圍外（第一版唔做，唔准自己加）

- Dark mode
- Google / Microsoft OAuth 登入
- AI 自動寄信、自動回覆
- 群發 / marketing email
- Native mobile app（只做 PWA）
- 多過一種介面語言（畫面只用英文。分類值在資料庫用繁體，畫面先翻譯）
- 客戶入口 / 客戶登入
- Realtime 即時更新（第一版用 refetch 就夠）