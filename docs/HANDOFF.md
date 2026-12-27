# in-indiapost-size 接手紀錄

## 專案定位與地區標記
- **產品名稱**：印度郵政 Speed Post 運費試算（India Post Speed Post Rate）
- **Slug / Repo**：`in-indiapost-size` / `peterkuo/in-indiapost-size`（待建倉）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`IN`**（公開清單 `webApps` 標記 `data-region="IN"`）。
- **語系政策**：產品內文 UI 支援 `hi` + `en`（其餘首選語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並標註印度地區（India / IN）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並建置 `offline.html`。
- `offline.html` 為單檔零 CDN 離線包，僅保留 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`）精確外部白名單連結，含完整 MIT License。
- 雙導流按鈕配置：依 R053 將 `#share` 置於「？」彈窗頂端，將 `#moreApps` 置於「？」彈窗底部（`#feedback` 旁），主頁保持極簡 80/20。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs in-indiapost-size --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs in-indiapost-size
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **目前發布狀態**：**已完成本機開發、驗收與 `main` 分支初始提交；尚未建立 GitHub 儲存庫，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`（`data-region="IN"`、`Beta` 標籤）。**
- **預期正式網址**：`https://peterkuo.github.io/in-indiapost-size/`（`main` `/` 根目錄部署，HTTPS 強制）
- **Local 測試清單**：已透過 `catalog.mjs --add in-indiapost-size "India Post Speed Post Rate"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`v001`，同步產出零 CDN 單檔 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` Speed Post 6 級距與續重 / Registered Parcel / 體積重 `/6000` / 超材上限 / 18% GST 單元測試、`(A)` 類 `hi`+`en` 語系回退、18 語 `directory-names.json`、`#moreApps` 與 `#feedback` 白名單、SW 預快取一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs in-indiapost-size --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs in-indiapost-size`（於 `concurrency-gate` 保護下）：PASS（5/5 gates）
- 無頭 Edge 深度互動與 Hit-Test（`1280x800` 與 `390x844`、全部可見按鈕 ≥ 44×44px、0 溢位與 0 遮擋、體積重覆蓋、Reset + Undo、`hi` 切換不溢位、`?` 彈窗含 `#share` / `#moreApps` / `#feedback`、`file://offline.html`）：PASS（0 console/page errors）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／郵政意見」。
- 模型依據：India Post Gazette Notification No. 4256（2025 年 10 月 1 日生效國內 Speed Post 費率：≤50g ₹19/₹47、51–250g ₹24–₹77、251–500g ₹28–₹93、續重每 500g ₹10/₹15/₹30/₹40/₹50，選配 OTP ₹5 / Registration ₹5 / 學生 9 折）、Registered Parcel（₹19 ≤500g + ₹16/500g + ₹17 掛號費）、體積重公式 `(L×B×H)/6000` kg、最大單邊 150 cm 與長+周長 300 cm 限制，以及 **18% GST**。

## 已知限制與下一步
- 2025–2026 年 India Post 亦推出分區計價之「India Post Parcel (Retail)」，實際交寄時仍以當地郵局或 `indiapost.gov.in` 依 Pincode 試算為準。
- 待「GH 發布員」依單線排隊完成建倉、推送 `main`、啟用 Pages 並投遞 `directory-queue`。
- 日後由 `Beta` 轉正式版前，需補齊 18 語系 UI（若取消豁免）並通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T02:45:16.583Z
- **GitHub 儲存庫**：https://github.com/peterkuo/in-indiapost-size（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/in-indiapost-size/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs in-indiapost-size --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
