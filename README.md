# 早安三分鐘 · Morning Brief

每日台灣時間 `06:30` 自動更新的「台灣 5 則 + 世界 5 則」質感晨報 PWA，專為手機通勤三分鐘閱讀體驗設計。

**正式網址：** <https://kerkerlai.github.io/morning-brief/>

## 核心特色

- **防 AI 幻覺的真實性架構**
  1. 僅從 [config/sources.json](config/sources.json) 定義的白名單媒體 RSS 抓取候選文章（中央社、公視新聞、經濟日報、科技新報、BBC News、The Guardian、NPR、NHK）。
  2. 程式端先清理追蹤參數（`utm_*`、`fbclid`、`from` 等）、驗證網域白名單與 **HTTP 200 直連可用性**，並指派唯一 `refId`。
  3. 透過 `@google/genai`（預設 `gemini-3.8-flash` Structured Output，支援以環境變數 `GEMINI_MODEL` 覆寫）進行跨媒體事件聚類、繁體中文條列摘要與「背景脈絡」撰寫；**Schema 嚴格不含 URL 欄位，AI 僅能回傳 `sourceRefIds`**。
  4. 程式端由 `refId` 映射表反查並回填真實原媒體 URL（優先並列 2–3 家不同媒體做交叉查證），通過共用 [src/types/news.ts](src/types/news.ts) Zod Schema 驗證後以原子寫入更新 `public/data/latest.json`。任一步驟失敗均不覆蓋既有晨報。
- **質感編輯晨報閱讀體驗**
  - 溫潤米白紙底（`#F8F5EF`）＋深墨字（`#1B1917`）＋報刊朱紅點綴（`#B5432A`），`Noto Serif TC` 標題搭配 `Noto Sans TC` 內文，支援深色護眼模式切換與跟隨系統。
  - 頂部「台灣 5 / 世界 5」雙分頁切換、單手左右滑動手勢、頂部捲動閱讀進度線。
  - 卡片預設顯示標題、重點摘要與多家媒體查證連結（附媒體名稱與台灣時間），點擊平滑展開「背景脈絡」與原始報導標題。
- **PWA 離線閱讀支援**
  - 支援加入手機主畫面，`data/latest.json` 採 Workbox `NetworkFirst` 離線快取策略，斷網時自動顯示「離線閱讀模式」提示條。

## 每日自動更新設定（GitHub Actions）

專案已內建單一整合 workflow [.github/workflows/morning-brief.yml](.github/workflows/morning-brief.yml)：

- 每日 **台灣時間 06:30（UTC 22:30）** 自動執行抓取、驗證、摘要、寫回 `main` 並直接部署至 GitHub Pages。
- 亦支援 push `main` 與手動 `workflow_dispatch` 觸發。

請於 GitHub 儲存庫的 **Settings → Secrets and variables → Actions** 新增以下 Secret 以啟用每日自動 Gemini 摘要：

- `GEMINI_API_KEY`：Google AI Studio Gemini API Key

## 本地開發與指令

```bash
npm install
npm run dev                  # 啟動開發伺服器
npm run typecheck            # TypeScript 嚴格型別檢查
npm run build                # 建置正式 PWA（含 sw.js 與 manifest）
npm run validate-data        # 驗證 public/data/latest.json（可加 -- --check-urls 檢查 HTTP 200）
GEMINI_API_KEY=... npm run update-news  # 手動執行完整 RSS 抓取 + Gemini 聚類摘要
```
