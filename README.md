# 百公里聖誕樹

36 天（2026/11/20 – 12/25）累積跑 100 公里，每天感謝一件事或一個人。
每跑 1 公里在樹上蓋一個紅章；感謝可以寫字或放照片；每天能產生一張 1080×1920 的 IG 限時動態圖。

純靜態網站，沒有建置步驟。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `index.html` | 整個頁面：畫面、紀錄、限動圖產生 |
| `cloud.js` | Google 登入和 Firestore 備份 |
| `firebase-config.js` | 你的 Firebase 設定，要自己貼 |
| `firestore.rules` | Firestore 安全規則，貼到 Firebase 主控台 |

沒填 `firebase-config.js` 也能用，紀錄只存在瀏覽器（localStorage）。

## 上線步驟

### 1. 放上 GitHub Pages

1. 建一個 public repo，把這四個檔案加上 README 推上去。
2. Settings → Pages → Source 選 `Deploy from a branch`，分支選 `main`、資料夾選 `/ (root)`。
3. 一兩分鐘後網址是 `https://<帳號>.github.io/<repo>/`。

完成條件：用手機打開網址，能填公里數、蓋章、看到限動預覽。

### 2. 建 Firebase 專案

1. 到 <https://console.firebase.google.com> 建立專案（不需要 Google Analytics）。
2. Build → Authentication → Get started → Sign-in method → 啟用 **Google**。
3. Authentication → Settings → Authorized domains → 加入 `<帳號>.github.io`。
4. Build → Firestore Database → Create database → Production mode，地區選 `asia-east1`（台灣）。
5. Firestore → Rules → 貼上 `firestore.rules` 的內容 → Publish。
6. 專案設定（齒輪）→ 你的應用程式 → 新增 Web 應用程式（`</>`）→ 複製 `firebaseConfig`。
7. 貼到 `firebase-config.js`，取代 `null`，推上 GitHub。

完成條件：頁面出現「用 Google 登入」；登入並蓋章後，下方顯示「已備份到雲端」；
換一台裝置登入同一個帳號，紀錄和照片都在。

## 用量

Firestore 免費額度每天 5 萬次讀取、2 萬次寫入、1 GB 儲存。
一個人 36 天大約用到 40 份文件、不到 4 MB，幾個朋友一起用也遠低於額度。

## 已知限制

- **IG、LINE 的內建瀏覽器**擋彈出視窗，Google 登入會失敗。要用 Chrome 或 Safari 開。
- **照片**壓到長邊 640 px、約 90 KB 以內，一天一張。
- **日期和目標寫死**在 `index.html` 的 `START`、`DAYS`、`GOAL`，要改期直接改這三個值。
- **未登入時的紀錄**在第一次登入時會合併上雲端；同一個瀏覽器換帳號登入，本機紀錄也會併進新帳號。
- **「分享到限時動態」**用的是瀏覽器的原生分享，只有支援分享檔案的瀏覽器會出現這顆按鈕（手機 Chrome、Safari 有）；其他情況用「下載圖片」。
