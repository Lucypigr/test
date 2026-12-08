# Tiny Park Tycoon

繁體中文單人遊樂園沙盒。M01 提供可操作的微縮園區模型。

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

以上為短時間取樣，穩定視圖為 18 draw calls、90,916 triangles。截圖存於 screenshots。iOS Safari、Android 真機、硬體 GPU 效能及 GitHub 公開部署待驗證。Vite 對單一約 512 kB 的未壓縮 JS bundle 發出大小提示，gzip 約 130 kB。

## 線上試玩

[開啟 Tiny Park Tycoon](https://lucypigr.github.io/test/)。後續變更請提交至本專案 gh-pages 分支，Actions 會自動更新同一網址。[原 Parkside 版本](https://lucypigr.github.io/test/parkside/)。
