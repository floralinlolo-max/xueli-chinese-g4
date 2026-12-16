# 四年級國語學力檢測題庫

110～115 年縣市學生學力檢測國語文四年級正式施測題本，共 180 題。

網站：<https://floralinlolo-max.github.io/xueli-chinese-g4/>

- 依施測年度、類別（語文知識／閱讀理解）、18 個主題、關鍵字篩選題目
- 勾選題目、隨機抽題，列印練習卷（可附答案與解析）
- 每題可展開看答案與解析；閱讀測驗附原試卷文章頁面
- 「用勾選的題目建立線上測驗」會帶著勾好的題目打開 Google Apps Script 老師後台，
  在那裡建立測驗、投影 QR Code，學生點座號作答，成績存在學校的 Google 試算表

答案依官方答案卷；主題分類與解析為 AI 整理，僅供參考。

## 檔案

- `index.html`、`app.js`、`style.css`：網站
- `data/questions.json`：題目、答案、解析、主題與閱讀文章對照
- `img/`：閱讀測驗的原試卷文章頁面、標題橫幅圖 `header.jpg`

標題橫幅圖由 ChatGPT 繪製（`img/header.jpg`）。`img/header-l.jpg`、`img/header-r.jpg` 是同一張圖的左右兩塊，給 Google 老師後台和學生作答頁的標題使用，請勿刪除。
