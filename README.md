# Tiny Park Tycoon

繁體中文單人遊樂園沙盒。目前版本 M02 可在 32×32 格微縮園區中鋪路、配置設施與管理建造預算。

## 啟動及驗證

使用 Node.js 24，在專案根目錄執行：

```sh
npm ci
npm run dev
```

執行 `npm run check` 檢查 TypeScript，`npm run build` 產生 dist，`npm run preview` 預覽正式版本。重現瀏覽器測試時以 `npm run preview -- --base /test/` 啟動，再於另一個終端執行 `node tests/browser.mjs`。測試預設使用 /usr/bin/chromium，可用 CHROMIUM_PATH 指定瀏覽器，TEST_URL 指定測試網址。

## 操作

以左鍵或手指點選地格。使用 WASD、中鍵拖曳或單指拖曳平移。使用滾輪或雙指縮放，右鍵拖曳或雙指扭轉旋轉。右側工具依序為格線、重置視角及顯示設定。

## GitHub Pages

將本目錄作為 Repository 根目錄。目前沿用 gh-pages 分支發布，同時由 Actions 建置部署。提交前執行 npm run build，將產生的根目錄 index.html 與 assets 一併提交。推送至 gh-pages 或從 Actions 手動執行 Deploy Tiny Park。完成後從 github-pages environment 開啟網址。Vite 使用相對 base，所有模型與紋理在瀏覽器生成。GitHub 部署無需後端或 API 金鑰。

## 素材

本專案以程式生成草地、植栽、入口、欄杆、招牌及基座，字體使用系統字型。未引用外部美術資源。

## M01 驗收紀錄

Node 24.22.3、Chromium 156、Linux 無頭模式、SwiftShader 軟體 WebGL。TypeScript 與 production build 通過。Playwright 已在 /test/ 預覽驗證桌面與觸控模擬、格線關閉後選取、拖曳與多指操作後保留選取、重置、畫質切換、效能資訊及版面寬度。未觀察到資源 404 或未處理的 JavaScript 錯誤。另執行 `node tests/picking.mjs` 驗證三個已知座標及界外點擊。

|尺寸|高畫質 FPS|低畫質 FPS|
|---|---:|---:|
|1280×800|2|3|
|390×844|7|7|
|844×390|5|6|

以上為短時間取樣，穩定視圖為 18 draw calls、90,916 triangles。截圖存於 screenshots。iOS Safari、Android 真機與硬體 GPU 效能待驗證。Vite 對單一約 512 kB 的未壓縮 JS bundle 發出大小提示，gzip 約 130 kB。

## 線上試玩

[開啟 Tiny Park Tycoon](https://lucypigr.github.io/test/)。後續變更請提交至本專案 gh-pages 分支，Actions 會自動更新同一網址。[原 Parkside 版本](https://lucypigr.github.io/test/parkside/)。

## M02 自由建造

從畫面底部選擇分類與設施，點選土地預覽。綠色表示可建造，紅色表示無法放置，原因顯示於工具列。淡黃色方格標出設施出入口。可先旋轉再確認；確認前不會扣款。選取道路後可連續鋪設，下一次選在同列或同行，即可預覽並確認整段道路及總價。

入口內側四塊石板為固定通道（X 14–17、Y 31）。從通道往園內鋪路到設施出入口，橙色驚嘆號便會消失。點選已建設施可查看道路狀態、免費移動或拆除；確認拆除後退還原價的一半。重新整理頁面會回到初始園區。

執行 `npm test` 可驗證建造資料、四向旋轉、占地、資金及道路連通。依上文啟動 /test/ production preview 後，執行 `node tests/build-ui.mjs` 重現桌面、手機直向及橫向模擬的放置、連鋪、移動與拆除流程。

M02 已在 Node.js 24 通過 TypeScript、production build 及九種設施的資料與模型測試。Chromium 在 1280×800 桌面、390×844 與 844×390 觸控模擬尺寸完成旋轉、重疊阻擋、建造、移動、道路連鋪與拆除退款測試；截圖位於 screenshots/m02-*.png。手機真機與大型園區壓力測試尚待驗證。

## M03 遊客測試模式

在固定入口旁鋪路，將道路接到旋轉木馬、摩天輪或海盜船的出入口。開啟「顯示設定 → 遊客測試模式」。例如在 X 15、Y 30 鋪一格道路，再將未旋轉的旋轉木馬放在 X 14、Y 26，即可看到遊客。按頂部遊客人數再點選人物，可查看編號、行為、目的地及參觀數量。關閉測試模式後遊客會沿路返回入口。

遊客每 2 秒嘗試入園，上限 50 人，速度每秒 1.2–1.8 格，每次參觀停留 2–4 秒。每人目標為 2–4 個不同設施，沒有新目的地時會提前離園。道路遭切斷時會改道、改選設施或等待修復。連續受困 30 秒後會清除該遊客。所有時間均為前景模擬時間。

執行 `npm test` 驗證 A*、參觀與離園、動態改道、等待修復及超時。依上文啟動 /test/ 預覽後，執行 `node tests/visitor-live.mjs` 從空地驗證建造、生成與離園。執行 `node tests/visitor-browser.mjs` 會啟動暫時的 production 測試版本，以固定布局、隨機種子及加快的生成速率量測 10、25、50 人，並產生桌面與手機直向截圖。正式遊戲沿用空白園區與正常生成速率。

M03 實測使用 Linux Chromium 156、SwiftShader、DPR 1、高畫質及固定三座遊樂設施。每組至少量測 6 秒，Draw Calls 和 Triangles 為整個畫面。

|尺寸與人數|平均 FPS|Draw Calls|Triangles|
|---|---:|---:|---:|
|1280×800，10 人|1.7|159|119,950|
|1280×800，25 人|1.6|159|138,850|
|1280×800，50 人|1.5|159|170,350|
|390×844 觸控模擬，10 人|4.8|159|119,950|

軟體渲染的幀率偏低。實體 GPU、iOS Safari 及 Android 真機效能待驗證。
