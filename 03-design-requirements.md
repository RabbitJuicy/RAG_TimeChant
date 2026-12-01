# 設計版面需求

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

> 2026-11-28 項目擁有人：擺位跟 Help Scout。收件箱總覽用卡片加表格；進入某個收件箱後，左邊係資料夾（待接手 / 我的 / 草稿 / 跟進中 / 已完成），中間係信件表，詳情係中間信件加右邊概況。顏色唔改，繼續用 §2。唔做 Help Scout 的 Spam、Scout、Customers。
>
> 2026-12-01 項目擁有人：登入頁唔再用 `main_.png`。改為左上名稱「TimeChant RAG System」、Welcome back、電郵、密碼、Remember for 30 days、Forgot password、Sign in。顏色仍然用 §2，唔用外來圖的紫色。冇 Sign in with GitHub，冇 Sign up。同日其後刪除橫額首頁，`/` 同 `/login` 都用這個登入表。`main_.png` 唔再出現。

### Desktop（≥1024px）
```
┌────────────────────────────────────────────┐
│  Top Bar (56px，米白)：名稱 · 收件箱 · 設定 │
├──────────┬─────────────────────────────────┤
│ 資料夾    │  信件表：客戶 · 對話 · 編號 · 等待 │
│ 220px    │                                 │
│ 待接手    │                                 │
│ 我的      │                                 │
│ 草稿      │                                 │
│ 跟進中    │                                 │
│ 已完成    │                                 │
└──────────┴─────────────────────────────────┘
```

### Mobile（<768px，PWA 主要場景）
- 冇 sidebar，改 bottom tab bar（Inbox / 跟進中 / 設定）
- Top bar 精簡：Logo + 通知 icon
- 所有列表 item 夠大（min-height 64px）方便手指撳
- Email 詳情頁嘅操作按鈕（接手/回覆/完成）固定喺底部

## 6. 各頁面設計規格

### 6.1 `/login`
- 米白全頁，登入表放畫面中間，欄內文字仍然靠左。唔用 `main_.png`
- 頂部：橙色小標記 +「TimeChant RAG System」
- 標題「Welcome back」，下面一行「Please enter your details」
- 輸入框：白色底、1px border、focus 時 border 變 accent。標籤係 Email address、Password
- 同一行：Remember for 30 days，右邊 Forgot password（accent 字）。撳 Forgot password 只顯示「Please contact an administrator to request a new password」，唔寄重設信
- 主按鈕：accent 實色、白字、全寬。冇 Sign in with GitHub，冇 Sign up，冇 Google
- 錯誤提示：`--danger` 細字放按鈕上方，唔好用彈窗

### 6.2 `/inbox`（列表頁）
- 頂部：頁面標題（serif H1「收件箱」）+ filter tabs
- Filter tabs：`全部 / 待接手(n) / 我跟進中 / 已完成`
  - 選中 tab：accent 字 + 底部 2px accent 線；未選中：secondary 色
- Email card（每封一張，白色底、12px 圓角、1px border）：
  ```
  ┌─────────────────────────────────────────┐
  │ [分類 badge]          未讀●   2小時前    │
  │ 陳大文 — ABC 公司（semibold）            │
  │ 查詢產品報價（主旨）                      │
  │ AI 摘要：想了解 X100 型號嘅批量價格…      │
  │ (secondary 色，一行 truncate)            │
  │                        [跟進中：阿明]    │
  └─────────────────────────────────────────┘
  ```
- 未讀：主旨 semibold + 右上一個 accent 色圓點
- 分類 badge：圓角 pill、`--accent-subtle` 底 + `--accent-hover` 字
- 狀態 badge：
  - 待接手：無 badge（預設態）
  - 跟進中：灰底 pill「跟進中：XX」
  - 已完成：`--success` 色細字「✓ 已完成」，成卡 opacity 0.6

### 6.3 `/inbox/[id]`（詳情頁）
- 頂部：返回掣 + 主旨（H2 serif）
- Thread：每封 email 一張白卡，寄件人名 semibold + 時間 secondary
  - 客戶嘅 email：靠左
  - 公司回覆：微淡 `--bg-hover` 底色區分
- **AI 草擬區**（重點區域）：
  - 卡片頂部有細字標籤「✦ AI 草擬」（accent 色）
  - 內容可編輯（textarea / contenteditable）
  - 下方按鈕：「重新草擬」（secondary 按鈕）+「寄出回覆」（accent 主按鈕）
- **操作列**（mobile 固定底部，desktop 放頂部右邊）：
  - 未接手：「✋ 接手呢個查詢」accent 主按鈕
  - 自己跟進中：顯示「你正在跟進中」+「放手」文字連結
  - 他人跟進中：灰字「XX 跟進中」（Admin 多個「改派」連結）
  - 「標記完成」：secondary 按鈕

### 6.4 `/admin/staff`
- 簡單表格：名稱 / Email / Role / 狀態 / 操作
- 頂部右邊「+ 新增同事」accent 按鈕 → 開 modal（email + 名 + role）
- 停用：文字連結「停用」→ confirm modal（`--danger` 色確認掣）
- Modal：置中白卡、背後半透明黑罩（rgba(0,0,0,0.3)）

### 6.5 `/settings/notifications`
- 兩個 toggle switch：「新查詢通知」、「跟進中客戶回覆通知」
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

- App icon：米白底 + 公司 logo / accent 色簡約圖案（提供 192 / 512 / maskable）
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