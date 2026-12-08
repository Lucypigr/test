# 專案規則

採 Three.js、TypeScript、Vite 與靜態前端。介面採繁體中文，依 PLAN.md 限定當期里程碑。保留使用者變更與既有遠端設定。

app/src/map.ts 定義零起算地格與地形資料，獨立於美術。app/src/diorama.ts 負責生成可替換的場景素材；app/src/controls.ts 處理鏡頭與輸入；app/src/main.ts 管理渲染、選取與介面狀態。app/index.html 和 app/src/style.css 定義版面。

維持 Pages 相對路徑。新增素材須記錄授權及來源。修改後執行 npm run check、npm run build，依 README.md 測試正式版本，分開記載模擬與真機結果。

此專案使用 Lucypigr/test 的 gh-pages 分支。修改後必須執行 npm run build，將根目錄 index.html 與 assets 的產物一併提交，確保 GitHub Pages 分支發布與 Actions 提供相同遊戲。
