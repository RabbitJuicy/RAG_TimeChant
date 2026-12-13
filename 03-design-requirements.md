# 設計版面需求

> 文件衝突時：視覺以本文件為準，技術以 `02` 為準。同 `PROGRESS.md` 最新決定有衝突時，跟 `PROGRESS.md`。冇寫的版面唔准自己畫，要停低問。

## 1. 設計原則

- **極簡約**：大量留白、唔多裝飾、內容為主
- 參考 Claude (claude.ai) 嘅設計語言：溫暖米白背景 + 深灰文字 + 橙褐色點綴
- 內部工具，**效率優先**：資訊密度適中，常用操作一撳就到
- Mobile-first（同事會用手機 PWA 為主）

## 2. 顏色系統（跟 Claude 風格）

```css
:root {
  /* 主背景：溫暖米白（Claude 招牌色）*/
  --bg-primary: #FAF9F5;
  /* 卡片 / 浮層背景 */
  --bg-card: #FFFFFF;
  /* hover / 選中態背景 */
  --bg-hover: #F5F4ED;

  /* 主文字：深炭灰（唔用純黑，柔和啲）*/
  --text-primary: #1F1E1D;
  /* 次要文字 */
  --text-secondary: #6B6966;
  /* 弱化文字（時間、提示）*/
  --text-tertiary: #A3A19C;

  /* 品牌主色：Claude 橙褐 */
  --accent: #D97757;
  /* accent hover 深色 */
  --accent-hover: #C15F3C;
  /* accent 淺色背景（badge、選中態）*/
  --accent-subtle: #F5E6DF;

  /* 邊框：極淺灰 */
  --border: #E8E6E1;

  /* 狀態色（盡量少用，柔和版本）*/
  --success: #6B9E78;
  --warning: #C9A227;
  --danger: #C2544A;
}
```

### 使用規則
- 背景**唔好用純白**做底，用 `--bg-primary` 米白
- Accent 橙**只**用喺：主要 CTA 按鈕、重要 badge、選中態、focus ring
- 成版最多 1-2 個 accent 元素，保持簡約
- 狀態色只用細字/badge，唔好大範圍用

## 3. 字體

```css
/* 標題：serif（Claude 風格）*/
--font-heading: "Tiempos", Georgia, "Times New Roman", serif;
/* 內文 + UI：sans-serif */
--font-body: "Söhne", -apple-system, "Segoe UI", "PingFang HK",
             "Microsoft JhengHei", sans-serif;
/* 中文 fallback 必須有（系統會有中文 email）*/
```

- H1：24px serif / 頁面標題
- H2：18px serif / 區塊標題
- Body：15px sans
- 次要資訊（時間、摘要）：13px，`--text-secondary`
- Email 內容：15px，行高 1.7（易讀）

## 4. 間距與佈局

- 基礎間距單位：4px（用 Tailwind 預設 spacing）
- 卡片 padding：16-20px
- 區塊之間：24-32px
- 卡片圓角：12px（`rounded-xl`）
- 按鈕圓角：8px
- 陰影：**極輕**或冇，用 1px `--border` 邊框代替陰影
  - 如必須用：`box-shadow: 0 1px 2px rgba(0,0,0,0.04)`

## 5. 版面結構

> 2026-11-28 項目擁有人：擺位跟 Help Scout。收件箱總覽用卡片加表格；進入某個收件箱後，左邊係資料夾，中間係信件表。顏色唔改，繼續用 §2。唔做 Help Scout 的 Spam、Scout、Customers。畫面資料夾名用英文：Unassigned、Mine、Drafts、Assigned、Closed。下面的線框為準。
>
> 2026-12-01 項目擁有人：登入頁唔再用 `main_.png`。改為左上名稱、Welcome back、電郵、密碼、Remember for 30 days、Forgot password、Sign in。顏色仍然用 §2，唔用外來圖的紫色。冇 Sign in with GitHub，冇 Sign up。同日其後刪除橫額首頁，`/` 同 `/login` 都用這個登入表。`main_.png` 唔再出現。
>
> 2026-12-13 項目擁有人：登入頁左上、頁首同瀏覽器分頁的名稱改為「RAG Email System」。

### Desktop（≥1024px）
```
┌──────────────────────────────────────────────────────────┐
│  Top bar：RAG Email System · Inboxes · Settings          │
├──────────┬───────────────────────────────────────────────┤
│ Folders  │  Customer · Conversation · Number · Staff · Waiting │
│ Unassigned│                                               │
│ Mine     │                                               │
│ Drafts   │                                               │
│ Assigned │                                               │
│ Closed   │                                               │
└──────────┴───────────────────────────────────────────────┘
```

`/dashboard` 是 Inbox overview：每個啟用信箱一張卡，下面同一組數字的表。欄位是 Inbox、Address、Unassigned、Mine、Assigned。

### Mobile（<768px，PWA 主要場景）
- 冇 sidebar，改 bottom tab：Inboxes、Mine、Settings
- Top bar 精簡：名稱 + 通知 icon
- 列表每一行夠大（min-height 64px）方便手指撳
- 詳情的 Hand to a colleague 同 Send 在信件下面，窄畫面可以固定在底部

## 6. 各頁面設計規格

### 6.1 `/login`
- 米白全頁，登入表放畫面中間，欄內文字仍然靠左。唔用 `main_.png`
- 頂部：橙色小標記 +「RAG Email System」
- 標題「Welcome back」，下面一行「Please enter your details」
- 輸入框：白色底、1px border、focus 時 border 變 accent。標籤係 Email address、Password
- 同一行：Remember for 30 days，右邊 Forgot password（accent 字）。撳 Forgot password 只顯示「Please contact an administrator to request a new password」，唔寄重設信
- 主按鈕：accent 實色、白字、全寬。冇 Sign in with GitHub，冇 Sign up，冇 Google
- 錯誤提示：`--danger` 細字放按鈕上方，唔好用彈窗

### 6.2 `/inbox`（列表頁）
- 左邊資料夾，中間是表，不是一封一張卡。標題是該資料夾的英文名，例如 Unassigned
- Unassigned 標題下有一行：New mail arrives here. Open a message to read it, then hand it to a colleague.
- 表頭：Customer、Conversation、Number、Staff、Waiting
- Customer 用 semibold。Conversation 第一行是主旨，未讀用 semibold；第二行是摘要，13px、`--text-secondary`、一行 truncate
- Staff 未有人跟時寫 Unassigned，有人跟時寫該同事的名字
- 空列表：置中 icon +「No conversations yet」
- 分類值在資料庫是繁體，畫面翻譯成英文，不用中文卡片樣式

### 6.3 `/inbox/[id]`（詳情頁）
- 頂部：Back to list + 主旨
- Thread：每封 email 一張白卡，寄件人名 semibold + 時間 secondary
  - 客戶的 email：靠左
  - 公司回覆：微淡 `--bg-hover` 底色區分
- **Junk mail**：信的下方有 Block as junk。先問一次，確認掣用 danger 色。擋住的是這個寄件地址，之後同一地址不再入收件箱
- **Hand to a colleague**：accent 細字標題。下面一行 Followed by，未有人跟就寫 nobody yet。每位在職同事一個名掣。撳名先交這一封。打開這頁不會把閱讀的人變成跟進人。冇「接手」或「放手」掣
- **RAG draft**：accent 細字標題，左邊用項目擁有人提供的對話框「Ai」圖（右上兩粒星，唔用 emoji，唔用手畫代替）。內容可編輯。人睇完先撳 Send。Send 是 accent 主按鈕。未撳 Send 不會寄出
- Email 頁用項目擁有人 2026-12-05 提供的收件總覽：每個啟用信箱一張卡，下面是 Inbox Name、Address、Unassigned、Mine、Assigned。顏色仍用 `03` §2。數字是本系統已入庫的信，唔抄舊系統的數字
- **知識庫頁** `/admin/knowledge`（2026-12-05 項目擁有人要代理自己定版面）：只限 Admin。標題 Knowledge。上面一張白卡「Add a source」：來源名稱、貼上文字、`.txt` 或 `.md` 檔（最大 2 MB）、accent 掣 Add to knowledge。有檔就用檔，不用貼上的文字。下面一張表：Source、Added、Sections。Delete 先問一次，確認掣先用 danger。空列表置中「No sources yet」。統計 Dashboard 的其他版面仍然等版面

### 6.4 `/admin/staff`
- 簡單表格：名稱 / Email / Role / 狀態 / 操作
- 頂部右邊「+ 新增同事」accent 按鈕 → 開 modal（email + 名 + role）
- 停用：文字連結「停用」→ confirm modal（`--danger` 色確認掣）
- Modal：置中白卡、背後半透明黑罩（rgba(0,0,0,0.3)）
- Admin 的 Settings 有 Junk keywords。加入的字如果出現在新信的主旨或內文，該信不入收件箱

### 6.5 `/settings/notifications`
- 兩個 toggle switch：New conversation、Reply on a conversation I follow
- Toggle 風格：簡約 pill switch，開啟時 accent 色
- iOS 未安裝 PWA：頂部顯示提示卡（`--accent-subtle` 底）：
  「想收到通知？請用 Safari 分享 → 加至主畫面」

## 7. 元件規範

| 元件 | 規格 |
|---|---|
| 主按鈕 | accent 實底白字，h-10，rounded-lg，hover 變 `--accent-hover` |
| 次按鈕 | 白底 + 1px border + primary 字，hover 變 `--bg-hover` |
| 危險按鈕 | `--danger` 實底白字（只喺 confirm modal 用）|
| 輸入框 | 白底、1px `--border`、rounded-lg、h-10、focus: border-accent + 2px accent ring (20% opacity) |
| Badge | pill、12px 字、px-2.5 py-0.5 |
| 卡片 | 白底、rounded-xl、1px `--border`、p-4 |
| 空狀態 | 置中：淺灰 icon + secondary 色一句說話（如「暫時冇新查詢」）|
| Loading | 骨架屏（`--bg-hover` 色閃爍塊），唔好用 spinner 轉圈 |
| Toast | 底部置中浮出，深灰底白字，3 秒消失 |

## 8. Dark Mode

- **第一版唔做**，只做 light mode（跟 Claude 主題）
- 但顏色全部用 CSS variables 定義，之後加 dark mode 容易

## 9. PWA 視覺

- App icon：2026-12-06 項目擁有人提供的橙色圓角方塊同筆。檔案係 `public/icons/icon-192.png`、`icon-512.png`，以及米白底的 `icon-maskable-512.png`。唔用 `main_.png`
- Splash screen 背景色 = `--bg-primary` (#FAF9F5)
- theme_color = #FAF9F5（令手機 status bar 融入）
- 「加至主畫面」教學 banner：底部浮出卡，附簡單圖示步驟，可關閉（localStorage 記住）

## 10. 設計忌諱

- ❌ 唔好用純黑 (#000) 文字
- ❌ 唔好用純白 (#FFF) 做頁面大背景
- ❌ 唔好用重陰影、漸變色、玻璃擬態
- ❌ 唔好超過兩種 accent 色喺同一版
- ❌ 唔好用 emoji 當 icon（用 lucide-react icons）
- ❌ 按鈕唔好用全大寫英文字