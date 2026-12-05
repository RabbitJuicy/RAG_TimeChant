 # PROGRESS.md — 開發進度記錄

> 最後更新：2026-12-05
> 每一日開工之前先讀完 `01-project-overview.md`、`02-technical-requirements.md`、`03-design-requirements.md`，再讀這份檔。先看「目前狀態」、「已決定」、工作日誌最新一日、「下一步」，再做下一日的工作。當日有新決定或做完的功能，同一日寫返呢度。唔好把 API key、密碼、webhook secret 寫入這份檔。

## 目前狀態
- 進行中：RAG 知識庫。代碼已推上 `RabbitJuicy/RAG_TimeChant` 的 `main`，提交 `b0a9801`。真信測試仍然押後。未上 AWS
- 系統名：TimeChant RAG。本地網址 `http://localhost:3000`，而家由 Docker 開住登入頁。之前的 `npm run dev` 已停，因為 3000 只可以一個用。上線網址 `https://www.rabbitjuicy.com`（2026-12-01 改為用 www。`n8n` 同 `freescout` 唔改）。未上 AWS
- 已用 `timechantasia@gmail.com` 登入，睇過收件箱同 Email 頁
- 示範同事 Ada Chen、Ben Wong、Chloe Lam 已可登入。密碼在 Supabase Auth，原文冇寫入呢份文件。Admin 密碼未改
- 啟用中的信箱有 11 個。原本三個仍然在：`timechantasia@gmail.com`（Timechant，預設）、`sales@cs.rabbitjuicy.com`（Sales）、`support@cs.rabbitjuicy.com`（Support）。2026-12-05 按項目擁有人的總覽圖加入：`davidam836344@gmail.com`、`daveecomus@gmail.com`、`support@timechant.com`、`davideu836344@gmail.com`、`support@daweecom.com`、`er3@timechant.helpscoutapp.com`、`info@nyswwatch.com`、`davidebay836344@gmail.com`。Email 頁會列出全部，包括 `@cs.rabbitjuicy.com`。五封示範信已在收件箱。Gmail 仍未轉寄，新地址的數字是 0
- Resend API key 已在 Email 頁，狀態 Set。名稱係 `TimeChant RAG send`，權限係 Sending access，只限 `cs.rabbitjuicy.com`。Webhook secret 仍然 Not set。Webhook 網址係 `http://localhost:3000/api/webhooks/resend`，外面送唔入來
- `cs.rabbitjuicy.com` 已在 Resend，區域 `ap-northeast-1`，狀態 verified。DKIM、SPF、`rsend.cs`、收信 MX 都已核實。`freescout`、`n8n`、`@`、`www` 四條 A 未改。`rabbitjuicy.com` 的 MX 未動
- 真信測試未做。Gmail 未轉寄去 Resend。項目擁有人 2026-12-01 把 GitHub 同真信測試押後，先做 RAG 知識庫
- RAG 知識庫的上載、列表、刪除已接上。回覆草稿已接上知識庫。2026-12-02 已放入 Google Drive「AI agent」的 15 份產品說明。頁面未做，等版面。`OPENROUTER_API_KEY` 已填。試過一次 embedding，回傳 1024 維。原文冇寫入呢份文件
- 回覆頁已有 Write 同 Insert。「RAG draft」左邊用項目擁有人提供的對話框「Ai」圖，右上兩粒星。同事寫想點改草稿，結果先放入草稿，仍然要撳 Send 先寄出。搜尋鎖住 Qwen embedding。寫信先用 DeepSeek v4。每週一讀 Google Drive 的路徑已加，app 未有 Google Drive 登入，所以未讀到資料夾
- 同事睇完一封信可以撳 Block as junk，擋住那個寄件地址。Admin 可以在 Settings 設定 junk keywords。新信含有任何一個 keyword 都不入收件箱

## 里程碑總覽
- [ ] M1 初始化 + DB + Auth + Docker + GitHub（進行中）
- [ ] M2 收發信 + Queue
- [ ] M3 UI + 協作 + PWA/Push
- [ ] M4 AI
- [ ] M5 RAG + Dashboard（知識庫上載、列表、刪除已接上；兩封英文信的草稿檢查已過；頁面同 Dashboard 未做）
- [ ] M6 上線 AWS

## 已決定
- 網域：`rabbitjuicy.com`（已購買）
- 系統名：TimeChant RAG。唔用 Rabbit Juicy，亦唔用 TimeChain Mail。原因：項目擁有人 2026-11-28 指定
- 登入後版面跟 Help Scout 的擺位，顏色維持 `03` §2 米白同橙色。原因：項目擁有人 2026-11-28 指定
- 網站介面改為英文。原因：項目擁有人 2026-11-28 指定。分類值在資料庫仍然係繁體，畫面先翻譯
- 收信開始用 Resend webhook。社交媒體、中文同宣傳信都唔入庫。Send mail 係寫新信。回覆頁先出 RAG 草稿，人睇完先撳 Send。原因：項目擁有人 2026-11-28 指定，宣傳信其後改為唔收
- Resend 要驗證嘅收信域係 `cs.rabbitjuicy.com`。`rabbitjuicy.com` 的 MX 唔改。寄件人唔鎖死一個地址，之後喺 Email 頁加邊個已驗證域名上的地址就用邊個寄。原因：項目擁有人 2026-11-29 確認
- Inbox overview 會有四至五個收件地址。同一個地址可以有幾位同事跟。睇完一封信之後，用同事名掣交畀另一位同事跟進。睇信嘅人唔會自動變成跟進人。原因：項目擁有人 2026-11-28 更正
- 寫信同回覆可以直接上載附件。執行檔同超過 15 MB 嘅檔會擋住。檔案放 private bucket `attachments`，開啟用 5 分鐘 signed URL。原因：項目擁有人 2026-11-28 指定，附件係基本功能
- 代碼放 GitHub，用 Docker 行 app，之後同一個 image 上 AWS
- 郵件收寄仍然用 Resend webhook。資料庫仍然用 Supabase。Resend API key 同 webhook secret 在 Email 頁儲存，畫面只顯示 Set 或 Not set，唔再顯示原文。其他密鑰仍然只放 `.env`
- `rabbitjuicy.com` 的 MX 唔改。收信用 subdomain
- 信箱由 Admin 喺 Email 頁自己加，唔再寫死某一種域名。Gmail、`@timechant.com` 同其他地址都可以加。原因：項目擁有人 2026-11-28 指定，避免每加一種 email 都要改程式
- Resend API key 同 webhook secret 在 Email 頁儲存，收信同寄信讀呢度。空白再儲存會保留舊值。原因：項目擁有人 2026-11-28 指定，避免每次改程式
- 測試信箱用 `timechantasia@gmail.com`，唔係 `gmal.com`。由這個地址自己寄出的信會丟掉，除非內文解析到客人原本的 From。原因：項目擁有人 2026-11-28 要用這個 Gmail 做第一次收信測試
- 每一日開工之前先讀完 `01`、`02`、`03` 同 `PROGRESS.md`。工作途中可能改過之前的決定，每日要跟返最新情況。原因：項目擁有人 2026-11-28 指定
- 現時畫面設計 OK，照住繼續。顏色用 `03` §2。擺位係而家這個 TimeChant RAG 畫面：英文、Help Scout 式收件箱、同事名掣交信、Email 頁寫信同 Resend。原因：項目擁有人 2026-11-28 確認
- 客人信集中在 TimeChant RAG 回覆，同事不要在 Gmail 裡直接回。原因：項目擁有人 2026-11-29 指定，要在同一個平台睇同事回覆效率同埋管理
- 唔使加裝 Cursor skill
- Next.js 鎖 `15.5.29`，唔升 16
- 收件箱、同事頁跟 `03`。2026-12-01 項目擁有人刪除橫額首頁，`/` 同 `/login` 都係 Welcome back 登入表，並放在畫面中間。欄內文字仍然靠左。`main_.png` 唔再做首頁。顏色仍然用 `03` §2
- 登入只用電郵同密碼。登入頁唔再顯示 Sign in with GitHub。公開註冊保持關閉。原因：項目擁有人 2026-12-01 要刪除 GitHub 登入掣。代碼仍然放 GitHub
- 當日有進展必須寫入 `PROGRESS.md`，唔好等再提醒。原因：項目擁有人 2026-12-01 指定。收工時 hook 會再提醒一次。密鑰只寫已填或未填
- App 公開網址係 `https://www.rabbitjuicy.com`。收信域仍然係 `cs.rabbitjuicy.com`。本地開發仍然用 `http://localhost:3000`。`n8n` 同 `freescout` 唔改。原因：項目擁有人 2026-12-01 先揀 `app.rabbitjuicy.com`，同日改為 www，因為 n8n 每日要用
- 上 AWS 之前先做好 RAG。原因：項目擁有人 2026-12-01 指定。同日再決定：客人信可以經 OpenRouter 交國產模型；聊天用 DeepSeek，失敗再試 Qwen 同 GLM；搜尋用 Qwen embedding；而家先做知識庫，GitHub 同真信測試押後；知識庫頁面等版面，先做上載、列表、刪除
- `01`、`02`、`03` 同 `PROGRESS.md` 衝突時跟 `PROGRESS.md`。畫面用英文，分類值在資料庫用繁體。交收用同事名掣，睇信不自動變成跟進人。中文信不入庫，沒有中文回覆流程。寄出未跟進的信會不會自動接手，仍未決定。原因：2026-12-01 對齊三份文件，避免代理估錯
- 項目文件備份放 Google Drive 資料夾「AI agent」：`https://drive.google.com/drive/folders/1kjSBae0f4Yl74tKmhLt4dMrYql4hZYEq`。只放 `01`、`02`、`03`、`PROGRESS.md`。密鑰不放上去。原因：項目擁有人 2026-12-01 指定這個連結
- 每封入庫的信先對 Google Drive 放進知識庫的產品說明。一段都對唔到時，唔再呼叫聊天模型，草稿只可以寫 `This question is not related to our current matters. Please contact customer service. A customer service member will review it.` 不准加字。已對到說明但缺少價錢、規格、交貨期或政策，仍然用 `[需確認]`。草稿仍然要人撳 Send 先寄出。原因：項目擁有人 2026-12-04 指定，避免客人叫 AI 做其他事。2026-12-03 的舊英文句已取代
- 公司不賣果汁。Google Drive「AI agent」的 RAG 資料是產品說明，沒有果汁。收件箱那句 3 days 來自之前加的測試句，不是 Drive。原因：項目擁有人 2026-12-03 更正
- Settings 只在已經係 Admin 時顯示 Staff 連結，去 `/admin/staff`。唔加第二個登入表。Staff 角色睇唔到這個連結，直接開 `/admin/staff` 仍然送回收件箱。原因：項目擁有人 2026-12-03 揀呢個做法
- RAG 搜尋只用 OpenRouter 的 Qwen embedding：`qwen/qwen3-embedding-8b`。程式會拒絕其他 embedding。香港時間每週一自動讀 Google Drive「AI agent」的產品說明，有更新先重新嵌入。`01`、`02`、`03`、`PROGRESS` 唔入知識庫。每週一路徑已加，但 app 未有 Google Drive 登入，所以未讀到資料夾。原因：項目擁有人 2026-12-05 指定
- 寫回覆之前，AI 要讀該封信的寫法同內容，以及這段對話已有的信。這句已寫入寫回覆指示。寫回覆用 `deepseek/deepseek-v4-flash` 或更新的 DeepSeek，失敗先先試後備模型。原因：項目擁有人 2026-12-05 指定
- 回覆頁已有 AI agent：同事寫想點改草稿，撳 Write，再 Insert 入草稿。人仍然要撳 Send 先寄出。顏色用 `03` §2，唔用外來樣例的紫色。「RAG draft」左邊用項目擁有人提供的對話框「Ai」圖，右上兩粒星，唔用手畫代替。原因：項目擁有人 2026-12-05 指定
- 垃圾郵件有兩個擋法。同事睇完一封信可以撳 Block as junk，之後同一個寄件地址不再入收件箱。Admin 在 Settings 設定 junk keywords，新信的主旨或內文含有任何一個 keyword 都不入庫。原因：項目擁有人 2026-12-05 指定
- Email 頁顯示全部啟用信箱，每個一張卡，下面有 Inbox Name、Address、Unassigned、Mine、Assigned。顏色用 `03` §2。數字是本系統已入庫的信，唔抄舊系統的數字。圖入面八個地址已加入，連同原本三個，共 11 個。原因：項目擁有人 2026-12-05 指定這頁要讓那些 email 可以入系統

## 缺漏資料（要項目擁有人填）

未填都唔阻擋已做完的畫面。真信測試之前要有 Resend、公網網址同 Gmail 轉寄。M4 AI 之前要有私隱決定。Resend 兩條密鑰在 Email 頁儲存。其他密鑰只放 `.env`，唔好寫入呢份文件。

- [x] App 公開網址：`https://www.rabbitjuicy.com`（2026-12-01 確認，同日由 `app.rabbitjuicy.com` 改過嚟。本地仍然係 `http://localhost:3000`。`www` 已有 A 紀錄 `47.128.240.101`，HTTPS 打唔通，TimeChant RAG 未放上去）
- [x] 收信 subdomain：`cs.rabbitjuicy.com`（2026-11-29 確認）
- [ ] 收件地址清單：每個地址的 email、寄出顯示名、簽名、邊個 `is_default`
- [x] 系統名：TimeChant RAG
- [ ] Logo 檔（唔用 `main_.png`）
- [ ] 客戶寫簡體時，回覆用繁體（文件預設）定跟簡體
- [x] 是否接受客戶信件內容經 OpenRouter 交國產模型處理：接受（2026-12-01）。聊天用 DeepSeek，失敗再試 Qwen 同 GLM。搜尋用 Qwen embedding
- [x] 2026-11-28 的模型問題：不用另找「天文」。沿用上面的 DeepSeek、Qwen、GLM。知識庫頁面仍然等版面
- [x] 第一個 Admin 的 email：`timechantasia@gmail.com`
- [x] GitHub：帳號 RabbitJuicy，倉庫 `RAG_TimeChant`（2026-12-01 項目擁有人選定，並要取代倉庫內的代碼）
- [x] Supabase project：`https://lgohxszuzwaxetjvfwgh.supabase.co`（Lesson8RAG）。API key 只放 `.env`
- [ ] AWS 帳號開咗未（M1 未用，Docker 本地跑通先接）

## 工作日誌

### 2026-12-05
**完成咗：**
- 項目擁有人指定四項，已寫入 `01` 同本檔。RAG 搜尋確認已經用 OpenRouter 的 `qwen/qwen3-embedding-8b`。香港時間每週一要自動讀 Google Drive「AI agent」的產品說明，有更新先重新嵌入。`01`、`02`、`03`、`PROGRESS` 唔入知識庫。每週檢查未做。寫回覆之前要讀該封信的寫法同內容。寫回覆用 `deepseek/deepseek-v4-flash` 或更新的 DeepSeek。回覆頁要有 AI agent：同事寫想點改，撳 Write，再 Insert 入草稿。人仍然要撳 Send。顏色用 `03` §2，唔用外來樣例的紫色。這個 agent 畫面未做
- 已做回覆頁 agent。同事寫想點改，撳 Write，再 Insert 入草稿。寫回覆指示已要求先讀該封信的寫法同內容。寫信先用 DeepSeek v4 或更新版本，失敗先先試後備模型。搜尋鎖住 `qwen/qwen3-embedding-8b`。在太陽能手錶充電器示範信試過：Write 回 `With very best regards,`，Insert 放入草稿，未撳 Send。回覆規則同每週一日期測試通過。`reply+` 測試仍然失敗，未改。每週一路徑已加，app 未有 Google Drive 登入，所以未讀到產品說明，亦未重新嵌入
- 「RAG draft」左邊已加 accent 色 Sparkles icon。在太陽能手錶充電器示範信睇過，圖示同標題並排，顏色係 `#D97757`
- 項目擁有人改為指定對話框「Ai」、右上兩粒星的 icon。已取代 Sparkles。在太陽能手錶充電器示範信睇過，圖示在「RAG draft」左邊，入面寫住 Ai
- 項目擁有人再提供同一款圖的清晰版本。已用這張圖換走手畫版本，淺色底已去掉。在太陽能手錶充電器示範信睇過，圖示在「RAG draft」左邊，對話框、Ai 同右上的星都睇到
- 項目擁有人確認「john mail」係指垃圾郵件 junk mail。關鍵字名單未給。垃圾郵件數量同寄件 email address 要顯示喺邊，未決定。未改收信規則
- 已加兩個垃圾郵件擋法。信下方有 Block as junk，確認後擋住那個寄件地址，之後同一地址不再入收件箱。Admin 的 Settings 可以加入 junk keywords，新信含有任何一個 keyword 都不入庫。試過加入再刪除測試 keyword。果汁示範信只開過確認，未真的擋住。關鍵字測試 3 項通過
- Email 頁改成收件總覽，並加入圖入面八個地址。連同原本三個，11 個信箱都是啟用。`@cs.rabbitjuicy.com` 不再被這頁藏起。撳 1-Amazon US (TimeChant) 會開到該信箱的 Unassigned，而家是 0 封。舊系統那些大數字沒有抄過來。Gmail 仍未轉寄，webhook secret 仍然 Not set
- 已檢查並推上 GitHub `main`，提交 `b0a9801`。26 項測試通過。回信 `reply+` 測試仍然失敗，未改。`.env` 沒有推上

**下一步：**
- [ ] 修回信的 `reply+` 地址，令對話 id 保留。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [x] 同事可以擋寄件地址，Admin 可以設定 junk keywords。未決定前不准新做統計頁
- [ ] 項目擁有人把 Google Drive 登入接上 app 之後，每週一先讀「AI agent」產品說明，有更新先用 Qwen embedding 重新放入知識庫。`01`、`02`、`03`、`PROGRESS` 唔入知識庫
- [x] 在回覆頁加 AI agent：Write 同 Insert。顏色用 `03` §2。人仍然要撳 Send
- [ ] 項目擁有人提供知識庫頁版面，再做畫面。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人確認：寄出一封仍是 Unassigned 的信，會不會把寄件人變成跟進人。未確認前不准新寫自動接手

### 2026-12-04
**完成咗：**
- 項目擁有人要求每封入來的信自動對一次 Google Drive 的產品說明。對唔到就只答一句，唔好再叫 AI 做其他事。已改處理流程：搜尋結果冇產品說明時，唔呼叫聊天模型，草稿只寫 `This question is not related to our current matters. Please contact customer service. A customer service member will review it.` 入庫的信同草稿仍然用英文。果汁測試句唔算 Google Drive 的說明。已對到說明但缺資料仍然用 `[需確認]`。草稿仍然要人撳 Send。回覆規則測試 5 項通過。未寄真信

**下一步：**
- [ ] 修回信的 `reply+` 地址，令對話 id 保留。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人提供知識庫頁版面，再做畫面。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人確認：寄出一封仍是 Unassigned 的信，會不會把寄件人變成跟進人。未確認前不准新寫自動接手

### 2026-12-03
**完成咗：**
- 項目擁有人指定：問題同知識庫無關時，草稿只可以寫 `I'm unable to answer this question. A member of our team will follow up with you.` 已寫入回覆規則，並試過一句無關問題，草稿原樣回這句。本地 Docker 已重新建成。產品問題未有資料仍然用 `[需確認]`
- 項目擁有人要全面自動化測試，測試完先決定下一步。`npm test` 19 項入面 18 項通過，1 項失敗：`reply+{對話 id}` 的回信地址會被去掉加號，對話提示變成空，客戶回信未必回到同一對話。`npx tsc --noEmit` 同 eslint 通過。本地系統檢查 13 項通過：登入頁、未登入被擋住、知識庫 16 個來源、embedding 1024 維、3 個啟用信箱、入庫信冇漢字、冇失敗 job。未寄真信。`/api/jobs/run` 因為 `JOBS_SECRET` 未填而回 503
- 項目擁有人要用假資料測試 RAG 能否答對。8 條假問題全部通過，冇寄信，亦冇寫入收件箱。計步器電池答 CR2032 / CR2023，手機程式答 CoolFire PD，語音錶型號答 STK63，太陽能充電座答 SC2A，杯墊答 CTC02，開瓶果汁答 3 days。500 件計步器冇售價，草稿有 [需確認]，冇作價。無關問題只回指定英文句
- 項目擁有人話到此為止，明日繼續。未修回信的 `reply+` 地址
- 項目擁有人指公司不賣果汁，並問果汁草稿有無來自 Google Drive。已再列「AI agent」資料夾：15 份是計步器、語音錶、飲水提醒、鬧鐘、杯墊、充電座、震動手環同床墊震動鬧鐘，沒有果汁。`01`、`02`、`03`、`PROGRESS` 仍然不是知識庫。畫面「3 days」來自之前加的測試句，不是這些檔案
- 項目擁有人要用 Google Drive 的資料答「點用太陽能手錶充電器」。已加一封未寄出的英文示範信「Sample: How do I use the solar watch charger?」，客人 Lena Brooks，`lena.brooks@example.com`，信箱 Support，未有人跟。知識庫五段都對到 CoolFire Solar Watch Charger (Model SC2A)，相似度 0.744 至 0.802。草稿寫 USB Type-C、5V、矽膠帽、錶面朝下。充電時間寫 4 至 8 小時，這句來自同一份說明的低電量情況，一般補充係 2 至 3 小時
- 項目擁有人要 Settings 的管理員入口，並揀：只加 Staff 連結，唔加第二個登入表。已做。Ada Chen 的 Settings 冇這個連結。直接開 `/admin/staff` 仍然送回收件箱。Admin 登入後 Settings 先有 Staff，去同事管理

**下一步：**
- [ ] 明日先修回信的 `reply+` 地址，令對話 id 保留。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人提供知識庫頁版面，再做畫面。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人確認：寄出一封仍是 Unassigned 的信，會不會把寄件人變成跟進人。未確認前不准新寫自動接手

### 2026-12-02
**完成咗：**
- 項目擁有人指 Google Drive 資料夾「AI agent」的資料係畀 RAG 用。已放入 15 份產品說明，包括 CoolFire 計步器、Five Senses 語音錶、HandySpring 飲水提醒、HearEsy 鬧鐘、太陽能充電座、震動手環同床墊震動鬧鐘。試過搜尋 CoolFire 計步器電池，對到正確說明，相似度高過 0.5。`01`、`02`、`03`、`PROGRESS` 冇放進知識庫。之前的果汁存放示範仍然留低

**下一步：**
- [ ] 項目擁有人提供知識庫頁版面，再做畫面。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人確認：寄出一封仍是 Unassigned 的信，會不會把寄件人變成跟進人。未確認前不准新寫自動接手

### 2026-12-01
**完成咗：**
- 項目擁有人建立寄信 API key `TimeChant RAG send`（Sending access，只限 `cs.rabbitjuicy.com`），並已存入 Email 頁。狀態頁顯示 API key Set、Webhook secret Not set。原文冇寫入呢份文件
- 項目擁有人指定 App 公開網址 `https://app.rabbitjuicy.com`，同日改為 `https://www.rabbitjuicy.com`。`n8n` 每日要用，唔改。`freescout` 唔改。收信域仍然係 `cs.rabbitjuicy.com`。未建立 webhook
- 登入頁拆走舊橫額卡。新版左上係 TimeChant RAG System，跟附圖的 Welcome back 排法，顏色用米白同橙色。冇 Sign up。項目擁有人其後要刪除 Sign in with GitHub。撳 Forgot password 顯示「Please contact an administrator to request a new password」，唔再寄重設信
- 項目擁有人指定：當日有進展必須自動寫入 `PROGRESS.md`。規則同收工 hook 已加上。冇新事實唔寫空日誌。密鑰仍然只寫已填或未填
- Docker image 已建成，容器開住。瀏覽器開到 `http://localhost:3000/login`，見到 TimeChant RAG System、Welcome back、Sign in。冇 GitHub 登入掣。代碼未推上 GitHub：這部電腦未裝 `gh`，repo 帳號同名稱仍未定
- 項目擁有人 23:00 再繼續，要求先保存全部更新。已在這部電腦留低一個版本。`.env` 同 `.data` 冇放進去。Cursor 的網上私人備份在 Windows 未支援，未做。GitHub 仍然等帳號同 repo 名
- `http://localhost:3000` 一度打唔開，因為 Docker Desktop 已停，3000 冇程式聽。已重新開 Docker，登入頁再回應
- 項目擁有人要刪除橫額首頁。`/` 改為同 `/login` 的 Welcome back 登入表。已登入再開首頁會去 dashboard。`main_.png` 唔再顯示
- 項目擁有人要將登入表移到畫面中間。欄內文字仍然靠左
- 項目擁有人要為示範帳號設定密碼。Ada Chen、Ben Wong、Chloe Lam 已在 Supabase Auth 設定密碼，並已試登入成功。原文冇寫入呢份文件。Admin 密碼未改
- 項目擁有人要用示範資料測試系統。已重新啟用 Sales 同 Support。收件箱見到 Assigned 三封、Unassigned 一封。已打開「Sample: How should we store the juice?」。Email 頁仍然不列出這兩個地址。預設信箱仍然係 Gmail
- 項目擁有人要在上 AWS 之前先做好 RAG，並選擇：接受客人信經 OpenRouter 交國產模型；模型用文件的 DeepSeek、Qwen、GLM 同 Qwen embedding；而家先做知識庫，GitHub 同真信測試押後；知識庫頁面等版面
- 已加上知識庫上載、列表、刪除。文字會切成約 500 字一段再計算 embedding。回覆草稿的搜尋改為用同一個 embedding。未做知識庫頁面。`OPENROUTER_API_KEY` 未填
- 項目擁有人已在 `.env` 填 `OPENROUTER_API_KEY` 並儲存。容器已重新載入。試過一次 embedding，狀態成功，維度 1024。原文冇寫入呢份文件
- 項目擁有人要開始放 GitHub，並出示帳號 RabbitJuicy 的主頁。其後選定 `RAG_TimeChant`，要求用這份程式取代倉庫內的代碼。倉庫原本只有 `.gitattributes`。`.env` 沒有放進去
- 三份規格按 harness 對齊，只改文件，未改程式。衝突時跟 `PROGRESS.md`。收件箱線框改為現有英文表。知識庫頁、統計頁、Email 頁仍然等版面。M2、M5 的完成標準改成可重複的檢查。寄出未跟進的信會不會自動接手，仍未決定
- 項目擁有人指定 Google Drive 資料夾「AI agent」存放項目文件。已把 `01`、`02`、`03`、`PROGRESS.md` 存成 Google 文件。`.env` 沒有上傳
- 項目擁有人要開始做 RAG。已接上回覆草稿：用知識庫搜尋，再交 DeepSeek，失敗再試 Qwen 同 GLM。知識庫加入「Opened juice keeps for 3 days in the fridge.」。存放天數的示範信草稿寫 3 days，冇其他數字。500 瓶售價的示範信草稿包含 [需確認：unit price and lead time]，冇寫價格。本地 Docker 已重新建成，收件箱睇到這兩份草稿。知識庫頁仍然等版面

**下一步：**
- [x] 在 `.env` 填 `OPENROUTER_API_KEY`。已填，embedding 回傳 1024 維
- [x] 代碼放上 `RabbitJuicy/RAG_TimeChant`。倉庫原本只有一個空的初始提交
- [x] 兩封英文示範信的 RAG 草稿已檢查。存放天數寫 3 days。500 瓶售價包含「[需確認」，冇寫價格
- [ ] 項目擁有人提供知識庫頁版面，再做畫面。真信測試同 Gmail 轉寄仍然押後。AWS 仍然在 RAG 之後
- [ ] 項目擁有人確認：寄出一封仍是 Unassigned 的信，會不會把寄件人變成跟進人。未確認前不准新寫自動接手

### 2026-11-30
**完成咗：**
- 項目擁有人在聚域（juyu.com）為 `rabbitjuicy.com` 加咗六條解析，線路類型全部預設。公開 DNS 已對上：DKIM TXT、`send.cs` MX 同 SPF TXT、`rsend.cs` CNAME、`cs` MX、`_dmarc.cs` TXT
- 原有四條 A 未改：`freescout`、`n8n`、`@`、`www`。`rabbitjuicy.com` 根域仍然冇 MX
- Resend 狀態已是 `verified`。DKIM、SPF TXT、SPF MX、`rsend.cs`、收信 MX 都已核實

**下一步：**
- [ ] 建一條只可以寄 `cs.rabbitjuicy.com` 的 API key，存入 Email 頁。公網網址未定，webhook 仍然打唔到 `localhost`

### 2026-11-29
**完成咗：**
- ✅ 重新讀 `01`、`02`、`03`、`PROGRESS.md`。畫面設計維持 2026-11-28 確認的版本
- ✅ 瀏覽器打開 `/api/webhooks/resend` 不再空白。GET 顯示狀態頁，收信仍然只接受 Resend 的 POST。頁面顯示 Resend API key 同 webhook secret 都係 Not set
- 項目擁有人 2026-11-29 先去 Gmail 設定轉寄，用 `timechantasia@gmail.com` 做測試
- 項目擁有人 2026-11-29 指定：客人信集中在 TimeChant RAG 回覆，用來睇同事回覆效率。社交媒體、中文、宣傳信仍然不入庫
- ✅ 同一決定已寫入 `01-project-overview.md` v2.2
- 項目擁有人 2026-11-29 確認 Resend：收件箱同程式寄信（回覆、邀請、重設密碼），唔做通訊。收信域 `cs.rabbitjuicy.com`。寄件人唔鎖死 `support@cs.rabbitjuicy.com`，之後多個地址拉入系統
- Cursor 已裝 Resend plugin，並已用 Full access 登入 team `ricky9929992`（畫面只得呢個 team；項目擁有人打過 `ricky9229992`）。MCP 已連上。誤裝咗 Mailgun，未卸
- 已在 Resend 建立 `cs.rabbitjuicy.com`，區域 `ap-northeast-1`（建咗改唔到），收信同寄信都開，開信同點擊追蹤關住。狀態未驗證。DNS 未改，`rabbitjuicy.com` 的 MX 未動

**下一步：**
- [ ] 跟 2026-11-28 的下一步：先填 Resend、有公網網址、Gmail 轉寄，再寄一封英文測試信

### 2026-11-28
**完成咗：**
- ✅ 第一個 Admin `timechantasia@gmail.com` 已核實 `role = admin`、`is_active = true`
- ✅ 跑 `0002_service_role_grants.sql`。之前 service role 讀 `profiles` 會 403
- ✅ 一個 Next.js app，冇拆開 frontend / backend
- ✅ 登入後版面跟 Help Scout 的擺位，顏色維持米白同橙色。首頁同登入頁用 `main_.png`
- ✅ 介面英文。資料庫分類值仍然係繁體
- ✅ 收件箱總覽、信件列表、打開一封信、交畀同事、寫新信、回覆
- ✅ 交畀同事係每位在職同事一個名掣。睇信唔會自動變成跟進人。同一個地址可以交畀不同同事，一次只交一封信
- ✅ 示範同事：Ada Chen、Ben Wong、Chloe Lam。密碼冇保存，登入唔到
- ✅ 寫信同回覆可以上載附件。執行檔同超過 15 MB 擋住。Private bucket `attachments`，下載用 5 分鐘 signed URL
- ✅ 社交媒體、中文（主旨或內文有漢字）、宣傳信都唔入庫。Promotions 資料夾已移除
- ✅ Send mail 係寫新信，唔係宣傳清單
- ✅ 回覆頁預留 RAG 草稿。人睇完先撳 Send。`OPENROUTER_API_KEY` 未填，所以而家要自己寫回覆，唔會自動寄出
- ✅ Email 頁可以加任何有效電郵地址，冇寫死域名
- ✅ Email 頁可以貼 Resend API key 同 webhook secret，有 Save Resend。收信、寫信、回覆都讀這裡
- ✅ 窄畫面收件箱改為先顯示資料夾，再顯示信件，信件唔再被推到畫面外面
- ✅ 頁首同瀏覽器分頁改成 TimeChant RAG。已在 Email 頁睇到

**改動咗嘅檔案：**
- `components/app-shell.tsx`、`app/layout.tsx`、`app/page.tsx`、`app/login/page.tsx` — 系統名 TimeChant RAG
- `lib/ai/draft-reply.ts` — 草稿身份改為 TimeChant RAG
- `app/(main)/admin/email/email-setup.tsx`、`page.tsx`、`compose/` — Email 頁的 Resend 同 webhook 欄位
- `app/api/admin/email/resend/route.ts`、`lib/email/resend-config.ts` — 儲存同讀取 Resend 設定
- `app/api/webhooks/resend/route.ts`、`app/api/admin/email/send/route.ts`、`app/api/conversations/[id]/reply/route.ts` — 改為讀 Email 頁的設定
- `supabase/migrations/0005_integration_settings.sql` — 已寫，未在 Supabase 跑。未跑之前，設定會存在伺服器的 `.data/integration-settings.json`，這個檔已 gitignore
- `PROGRESS.md`、`README.md`

**測試結果：**
- Email 頁見到 Resend API key、Webhook secret、Save Resend、webhook 網址。兩項都係 Not set
- 頁首同分頁標題係 TimeChant RAG
- 信箱查詢：`timechantasia@gmail.com` 啟用而且係預設。兩個 `@cs.rabbitjuicy.com` 已停用
- 真信未測到。Resend 未填，程式在 `localhost`，Gmail 未轉寄

**同文件唔同嘅地方（必須列明原因）：**
- 系統名由 Rabbit Juicy 改為 TimeChant RAG。原因：項目擁有人 2026-11-28 指定
- 信箱唔再限定 `@cs.rabbitjuicy.com` 或某幾個域名。原因：項目擁有人要在 Admin 自己加 Gmail、`@timechant.com` 或其他地址
- Resend 兩條密鑰可以由 Email 頁儲存，唔再只靠改 `.env`。原因：項目擁有人唔想每次改程式
- 宣傳信由「入庫後放資料夾」改為「偵測到就唔入庫，資料夾移除」。原因：項目擁有人其後說宣傳信唔准入來
- 一個信箱唔再預先指定一位同事。原因：項目擁有人更正，要睇完內容先交一封信
- `0004_mailbox_assignee.sql` 已刪除，唔再加信箱層的負責人

**發現嘅問題 / 注意事項：**
- 在系統加地址，不等於 Gmail 已經駁通。Gmail 要在 Gmail 設定轉寄去 Resend 收得到的地址。`rabbitjuicy.com` 的 MX 唔改
- 測試信要用另一個英文電郵寄去 `timechantasia@gmail.com`。唔好由這個 Gmail 自己寄俾自己，亦唔好有中文
- 示範信件綁在已停用的 rabbitjuicy 信箱，所以而家的收件箱總覽睇唔到那些示範信
- 公開註冊上次檢查仍然開住，未確認關閉
- GitHub 登入的 OAuth 設定未做完
- 入信附件的下載工作、jobs worker 未做。唔好在 webhook 入面下載附件或呼叫 AI
- 項目擁有人要求收信後由 AI 教點寫，並用阿里巴巴「天文」做 RAG。`01` §5.4 / `02` §9 已有分類、摘要、草稿，RAG 在知識庫而且排在 M5。文件沒有叫「天文」的 model，聊天預設係 DeepSeek，Qwen 係後備。未確認前不改 model id，亦不加新 agent

**下一步：**
- [ ] 在 Email 頁貼 Resend API key 同 webhook secret，撳 Save Resend，確認兩項變成 Set
- [ ] 系統要有公網網址，Resend 先打到 webhook。`localhost` 收唔到
- [ ] 在 Resend 設定收信域名。Gmail 轉寄去那個收件地址。唔改 `rabbitjuicy.com` 的 MX
- [ ] 用另一個英文電郵寄一封測試信去 `timechantasia@gmail.com`，確認出現在 Unassigned
- [ ] 打開那封信，用同事名掣交給一位同事，再試回覆同附件
- [ ] 真信測試通過之後先繼續 M2

### 2026-11-25
**完成咗：**
- ✅ 讀完 `01` / `02` / `03`，三份方向一致
- ✅ 按項目擁有人修訂部署同網域，寫返 `01`、`02`
- ✅ 開呢份缺漏備註
- ✅ M1：Next.js 15.5.29、Tailwind v4、`0001_init.sql`、`cron.sql`、登入 / 重設密碼 / 設定密碼、邀請同事、空收件箱、Dockerfile

**改動咗嘅檔案：**
- `01-project-overview.md` — v2.1：網域、部署、M1 完成標準
- `02-technical-requirements.md` — v2.1：Docker / GitHub / AWS、環境變數例子、月費
- `PROGRESS.md` — 新增
- `supabase/migrations/0001_init.sql` — 新增
- `supabase/cron.sql` — 新增
- `app/`、`lib/`、`components/`、`middleware.ts` — M1 程式
- `Dockerfile`、`docker-compose.yml`、`.env.example`、`README.md` — 新增

**測試結果：**
- `npm run build`（Next.js 15.5.29，webpack）通過，冇 TypeScript error
- 未填 Supabase，未做真實登入
- 未跑 Docker image（要有 `.env` 先 build）

**同文件唔同嘅地方（必須列明原因）：**
- 部署由 Vercel Pro 改為 GitHub + Docker + AWS。原因：項目擁有人 2026-11-25 指定，並且已購買 `rabbitjuicy.com`
- `supabase/cron.sql` 同 `0001_init.sql` 分開。原因：`02` §17；Vault secret 未建立之前，cron 唔可以跟第一次 migration 一齊跑
- 寄出訊息 `ai_status` 用 `skipped`。原因：`messages` 欄位註解寫明 outbound 一律 skipped
- Sidebar「跟進中」= 全部 `in_progress`。列表 tab「我跟進中」= 自己接手。原因：`03` 兩個字眼唔同
- Icon 用 lucide-react。原因：`02` 同 `03` §10；線框入面的符號只係示意
- 字體用 `03` 已寫的 fallback（Georgia、PingFang HK、Microsoft JhengHei）。原因：Tiempos / Söhne 係專有字體
- `qwen/qwen3-max` 自 2026-11-08 起 OpenRouter 冇 provider。環境變數例子照抄，M4 前先換
- `0001_init.sql` 在 revoke 之後 `grant execute` 畀 `service_role`。原因：伺服器只用 service role 呼叫 RPC，revoke public 之後要明確授權

**發現嘅問題 / 注意事項：**
- M3 先問：備註同處理記錄放邊、開詳情會唔會設已讀、已完成的對話可唔可以寄信。Dashboard、知識庫、收件地址頁 `03` 冇版面
- M2 要實測 Resend 會唔會覆蓋自訂 Message-ID

**下一步（當日）：**
- [x] 填 `.env` 的 Supabase，跑 `0001_init.sql`，建用戶 `timechantasia@gmail.com`
- [x] 跑 `0002_service_role_grants.sql`，核實 `role = admin`（2026-11-28，1 row）
- [x] 本地 `npm run dev` 試登入（2026-11-28 已登入）
- [ ] 下一日的工作看 2026-11-28 的下一步
