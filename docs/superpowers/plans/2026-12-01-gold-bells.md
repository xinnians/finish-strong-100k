# 金鈴里程碑與五項調整 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把樹上 25／50／75 公里的粗黑圈換成金鈴，並完成建議 1–5（下一站文案、限動金鈴摘要、到站訊息、手機日票 6 欄、空感謝文案）。

**Architecture:** 純靜態網站，所有改動都在 `index.html` 的 IIFE 裡。金鈴在 `drawTree` 內、一般章之後畫，所以頁面樹和兩種限動圖會一起變。測試放在 repo 外，用 headless Chrome＋CDP 跑真的頁面，只透過 DOM、localStorage 和 canvas 像素觀察結果。

**Tech Stack:** HTML／CSS／原生 JS（ES5 風格，沿用檔案現有寫法）、Canvas 2D、Node 22（內建 `fetch`／`WebSocket`）、Google Chrome headless、`python3 -m http.server`。

**Spec:** `docs/superpowers/specs/2026-12-01-gold-bells-design.md`（數值、文案以 spec 為準；本計畫只補實作上的決定）

## Global Constraints

- repo 裡只能改 `index.html`。`docs/` 下兩份文件是 Claude 的，不要動。
- 不 commit、不切分支、不 push、不安裝套件，改動留在 `<repo>` 的工作目錄等審查。
- 測試和截圖都放在 `T=<測試目錄>`（repo 外的暫存資料夾，旁邊放著既有的 `clear-entry.test.mjs`、`compare-shots.mjs`），不進 repo。
- 金鈴的尺寸和色碼一律照 spec 的「A. 金鈴」：`s=r×1.50`；漸層 `#c28b2c／#f2d078／#d5a03a`；描邊 `#92631e`；蝴蝶結 `#f0503c／#ad3228`，寬 `.68s`；單顆閃光 `#e9b23a`，大小 `.20s`；虛線 `#a17a2e`。
- 文案逐字照 spec「B. 文字」和「C. 限動圖」，全形標點也要照抄。
- 開了 `prefers-reduced-motion` 時不能有任何動畫。
- 測試裡的「今天」要用頁面當下的日期算，網頁會把它限制在 11/20–12/25 之間，所以不能寫死 12/01。seed 資料要把今天留空，或明確寫入今天的那一格。

## Review Focus

1. **往回改里程**：使用者把某天改小，總里程從 26 掉到 24.6。金鈴應該退回「虛線＋部分紅墨」，不能還是金色（Task 2 加測試）。
2. **回看舊日的限動**：選第 5 天時，標籤的金鈴摘要要用第 5 天的累積里程，不能拿今天的總里程（Task 4 加測試）。
3. **總里程超過 100**（例如 103）：三個金鈴都是金色、星星是紅的，不能出錯或畫到格子外（Task 1 加測試）。
4. **一次跨好幾站的動畫**：從 23 一次記到 53，第 25 和第 50 那兩格要依序亮起，不能比前面的章早（Task 2 用假時鐘測第 50 格）。
5. **最長的標籤文字**：75 公里時「已收下 25・50・75 KM 金鈴」和樹底至少要隔 8 個標籤像素（Task 4 用像素掃描測）。

---

### Task 1: 測試工具＋金鈴靜態外觀

**Files:**
- Modify: `index.html:420-449`（`drawTree`），在它前面新增金鈴的 helper
- Create: `$T/harness.mjs`、`$T/bells-static.test.mjs`

**Interfaces:**
- Produces（`harness.mjs`）：
  - `openSite(siteDir, {width, height, mobile, reducedMotion}) -> page`
  - `page.seed(entries)`：`entries` 是 `{ "2026-11-20": {km, thanks, t, img}, ... }`，寫進 localStorage 的 `xmas100-v1` 後重新載入。
  - `page.seedDays(kms)`：`kms[i]` 是 11/20 起第 i 天的公里數，`thanks` 一律空字串。
  - `page.eval(expr)`
  - `page.stamp(km)`：在表單填今天的公里數後送出。
  - `page.slotRGB(idx, dxS, dyS) -> [r,g,b]`：取 `#tree` 上第 idx 格金鈴中心偏移 `(dxS·s, dyS·s)` 那一點的顏色。
  - `page.close()`
- `slotRGB` 的座標算法（CSS px）：
  - `w,h` 是 `#tree` 的 clientWidth／clientHeight。
  - `u=h*.96/18.4`，`top=h*.02`，`cx=w/2`，`r=u*.33`，`s=r*1.5`。
  - 各格的 SPOTS 座標：`{24:[-3.5,12.6], 49:[-0.5,10.6], 74:[-1,7.6], 23:[-4.5,12.6]}`。
  - `px=cx+X*u*1.12`，`py=top+(Y+.5)*u+.06*s`。
  - 讀像素前乘上 `canvas.width/w`。
- 顏色判斷：
  - `isGold`：`r>200 && g>150 && b<160 && r-b>70`
  - `isRed`：`r>180 && g<140 && b<130`
  - `isPaper`：`r>215 && g>210 && b>195`

- [ ] **Step 1: 寫 harness 並確認可用**

  從 `$T/../clear-entry.test.mjs` 和 `$T/../compare-shots.mjs` 抽出共用的部分：http server、Chrome、CDP、seed。HTTP 和 CDP 的 port 要隨機選，才能平行跑。

  確認方式：跑 `node $T/../clear-entry.test.mjs <repo> $T/..`，預期輸出 `6 passed, 0 failed`。

- [ ] **Step 2: 寫失敗的測試 `bells-static.test.mjs`**（1280×1400 桌機）
  - **30.8 公里**（`seedDays` 12 天，每天 2.8，第 6 天 0）：
    - `isGold(slotRGB(24,0,0))`
    - `isPaper(slotRGB(49,0,0))`、`isPaper(slotRGB(74,0,0))`
    - 回歸：`isRed(slotRGB(23,0,0))`
  - **24.6 公里**：
    - `isRed(slotRGB(24,.3,.2))`
    - `isPaper(slotRGB(24,-.3,.2))`
    - `!isGold(slotRGB(24,0,0))`
  - **103 公里**（Review Focus 3）：24、49、74 三格中心都 `isGold`，而且頁面沒有丟出錯誤。

- [ ] **Step 3: 確認測試失敗**

  Run: `node $T/bells-static.test.mjs <repo>`

  Expected: FAIL。30.8 公里那組的第 24 格是紅章，`isGold` 不成立。

- [ ] **Step 4: 實作**

  新增以下 helper，參數、尺寸、顏色照 spec「A. 金鈴」：
  - `bellPath(c,x,y,s)`
  - `bellBow(c,x,y,w)`
  - `bellSpark(c,x,y,size)`
  - `goldBell(c,x,y,r,u,fill,oldFill,ease)`

  鈴身路徑可以照抄 `$T/../proto-patch.mjs` 裡的 `bellPath`。新增 `var MILE={24:1,49:1,74:1}`。

  `drawTree` 要改三件事：
  - 這三格跳過綠圈和紅章。
  - 在 `ctx.restore()` 之後，對每一格呼叫 `goldBell(..., fill=clamp(km-i,0,1), oldFill=fill, ease=1)`。
  - 刪掉原本的 `mile` 粗黑圈。

- [ ] **Step 5: 確認測試通過**

  再跑一次 Step 3 的指令，以及 `clear-entry.test.mjs`。

  Expected: 兩支都 0 failed。

### Task 2: 金鈴動畫時序與減少動態效果

**Files:**
- Modify: `index.html` 的 `drawTree`（呼叫 `goldBell` 的地方）、`goldBell`
- Create: `$T/bells-motion.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `goldBell(c,x,y,r,u,fill,oldFill,ease)`、harness
- Produces（harness 增加）：
  - `page.fakeClock()`：在頁面裡把 `performance.now` 換成回傳 `window.__t`，並把 `requestAnimationFrame` 改成只排進佇列。
  - `page.tick(ms)`：把 `__t` 設成 `ms`，並執行佇列裡的 callback。
  - `page.rafCount()`

- [ ] **Step 1: 寫失敗的測試**（視窗 1280×2000，確保樹在畫面內，不會走到 IntersectionObserver 的分支）
  - **23 → 24.6**（記今天 1.6）：
    - `tick(0)` 時 `isPaper(slotRGB(24,.3,.2))`，紅墨不能比第 24 公里那格的章早出現。
    - `tick(400)` 時 `isRed(slotRGB(24,.3,.2))`。
  - **24.6 → 25.0**（記今天 0.4）：
    - `tick(0)` 時 `isRed(slotRGB(24,.3,.2))`，舊的紅墨還在。
    - `tick(400)` 時 `isGold(slotRGB(24,0,0))`。
  - **23 → 53**（Review Focus 4）：`tick(0)` 時 `!isGold(slotRGB(49,0,0))`；`tick(3000)` 時 `isGold(slotRGB(49,0,0))`。
  - **往回改**（Review Focus 1）：seed 26 公里，把今天從 2 改成 0.6（總里程 24.6），送出後 `!isGold(slotRGB(24,0,0))` 而且 `isRed(slotRGB(24,.3,.2))`。
  - **reducedMotion**：23 → 26 送出後 `rafCount()===0`，而且 `isGold(slotRGB(24,0,0))`。

- [ ] **Step 2: 確認測試失敗**

  Run: `node $T/bells-motion.test.mjs <repo>`

  Expected: 「24.6→25 tick(0) 舊紅墨還在」這項 FAIL。

- [ ] **Step 3: 實作**

  `drawTree` 裡每個里程碑格要算出三個值，再傳給 `goldBell`：
  - `fill=clamp(km-i,0,1)`
  - `oldFill=motion?clamp(motion.from-i,0,1):fill`
  - `ease`：當 `oldFill<fill` 時，`ease=1-(1-clamp((motion.elapsed-(i-motion.first)*motion.gap)/180,0,1))^3`；其他情況都是 1。

  `goldBell` 依兩種情況畫：
  - **`fill<1`**：先畫虛線鈴，再畫紅墨扇形，比例是 `oldFill+(fill-oldFill)*ease`。
  - **`fill===1`**：
    - 若 `oldFill<1` 且 `ease<1`：先畫虛線鈴和舊紅墨，舊紅墨不透明度 `.85*(1-ease)`，比例 `oldFill`；再疊金鈴，不透明度 `ease`，縮放 `1+.06*(1-ease)`。
    - 否則直接畫完整金鈴。

- [ ] **Step 3b: 確認測試通過**

  Run: `node $T/bells-motion.test.mjs ...`，再跑 `bells-static.test.mjs`。

  Expected: 兩支都 0 failed。

### Task 3: 文案與無障礙描述（建議 1、3）

**Files:**
- Modify: `index.html:191`、`:236`、`:238`、`:613-616`（`msg`）、`:669-672`（`#next` 與 aria）
- Create: `$T/copy.test.mjs`

**Interfaces:**
- Produces: `var BELL_NAME={25:"第一個金鈴",50:"第二個金鈴",75:"第三個金鈴"}`，和 `MILE` 放在一起。

- [ ] **Step 1: 寫失敗的測試**

  **(a) 下一站提示**：檢查 `#next` 的 `textContent`。

  | 總里程 | 預期文字 |
  | --- | --- |
  | 0 | `跑滿 9 公里，樹幹就蓋滿了。` |
  | 30.8 | `再跑 19.2 公里，收下第二個金鈴（50 公里）。`，而且 `#next strong` 的文字是 `19.2 公里` |
  | 80 | `再跑 20 公里，點亮樹頂的星星。` |
  | 100 | `100 公里到手，樹頂的星星是你的了。` |

  **(b) 到站訊息**：送出後檢查 `#afterMsg` 的文字。

  | 原本 → 記今天 | 預期文字 |
  | --- | --- |
  | 23 → +3 | `25 公里！第一個金鈴掛上去了。` |
  | 23 → +30 | `收下 25、50 公里的金鈴了。` |
  | 73 → +30 | `100 公里！金鈴集齊，樹頂的星星亮了。` |
  | 7 → +3 | `到「樹幹蓋滿」了，9 公里。`（回歸） |

  **(c) 無障礙描述**：
  - 30.8 公里時，`#tree` 的 aria-label 是 `聖誕樹已蓋 30.8 公里，目標 100 公里。已收下 1 個金鈴。`
  - 20 公里時是 `聖誕樹已蓋 20 公里，目標 100 公里。`，不要有「已收下」。

  **(d) 靜態文字**：
  - 玩法說明含 `樹上的金鈴是 25、50、75 公里。`
  - `#treeH small` 是 `一格 1 公里・金鈴是里程碑`

- [ ] **Step 2: 確認測試失敗**

  Run: `node $T/copy.test.mjs <repo>`

  Expected: FAIL。`#next` 還是「到下一站『一半』」。

- [ ] **Step 3: 實作**
  - `#next`：先清空，再用 `document.createTextNode` 和 `createElement("strong")` 組出句子。
  - 到站訊息：依 spec 的優先順序，用 `STOPS` 篩出這次跨過的站。
  - aria 和三處靜態文字逐字照 spec。

- [ ] **Step 4: 確認測試通過**

  Run: `copy.test.mjs`，再跑 `clear-entry.test.mjs`。

  Expected: 0 failed。

### Task 4: 限動圖（建議 2、5）

**Files:**
- Modify: `index.html:722`（`noteText`）、`:780-781`（`drawLabel`）、`:815`（預載字串）
- Create: `$T/story.test.mjs`

**Interfaces:**
- Produces（harness 增加）：`page.storyPixels(tpl) -> {w,h,data}`。
  - 先點選 `input[name=tpl][value=<tpl>]`。
  - 等 `#storyImg` 換成新的 blob URL 並載入完成。
  - 再用 canvas `drawImage` 讀回原始像素。貼紙版原始尺寸是 1000×588，標籤原點在 (24,24)。

- [ ] **Step 1: 寫失敗的測試**（判斷「摘要文字像素」：和 `#8a5a12` 的 RGB 距離在 40 以內）
  - **30.8 公里、貼紙版**：在 x 600–936、y 360–390 這塊區域裡，摘要文字像素超過 150 個。
  - **20 公里、貼紙版**：同一塊區域裡是 0 個。
  - **75 公里、貼紙版**（Review Focus 5）：在 x 740–860 欄裡，比較「y<380 最低的樹像素」和「摘要文字的頂端」，兩者 y 差距要 ≥ 8。
    - 樹像素指 `isRed`、`isGold`，或是和 `#00935a` 距離 60 以內的點。
    - 摘要文字的頂端：在 y 300–390 間逐列掃描，取第一個「摘要文字像素 ≥ 10 個」的列。樹描邊的反鋸齒邊緣每列只會誤中 1–2 個，所以用 10 個來排除。
  - **回看舊日**（Review Focus 2）：沿用 Task 1 的 seed（總里程 30.8），在日票上點第 5 天（累積 14）後，貼紙版那塊區域是 0 個。
  - **沒寫感謝**：沒有自動檢查，改在 Task 6 截圖審查。

- [ ] **Step 2: 確認測試失敗**

  Run: `node $T/story.test.mjs <repo>`

  Expected: 30.8 公里那項 FAIL，因為還沒有摘要。

- [ ] **Step 3: 實作**

  數值照 spec「C. 限動圖」：
  - 小樹 top 改成 24。
  - 摘要用 `700 32px` 字，靠右對齊在 `R`，基線 358。
  - 虛線末端是 `R − 文字寬 − 18`。
  - `noteText` 的空字串改成新文案。
  - 預載字串補上 `留格給小美金鈴已收下`。

- [ ] **Step 4: 確認測試通過**

  Run: `story.test.mjs`，再跑 Task 1–3 的測試。

  Expected: 全部 0 failed。

### Task 5: 手機日票 6 欄（建議 4）

**Files:**
- Modify: `index.html:146` 之後加一行 CSS
- Create: `$T/strip.test.mjs`

- [ ] **Step 1: 寫失敗的測試**
  - 390×844、mobile：`getComputedStyle(#strip).gridTemplateColumns` 用空白切開後是 6 段，`.cell em` 的 fontSize 是 `13px`。
  - 1280 寬：是 9 段，fontSize 是 `11px`。

- [ ] **Step 2: 確認測試失敗**

  Expected: 390 寬時是 9 段。

- [ ] **Step 3: 實作**

  在 `:146` 後面加上 spec「D」那行 `@media (max-width:599px)`。

- [ ] **Step 4: 確認測試通過**

  Expected: 0 failed。

### Task 6: 全部驗證與截圖交付

- [ ] **Step 1: 跑完所有測試**

  依序執行以下測試，每支都要 0 failed：
  - `clear-entry.test.mjs`
  - `bells-static.test.mjs`
  - `bells-motion.test.mjs`
  - `copy.test.mjs`
  - `story.test.mjs`
  - `strip.test.mjs`

  報告裡貼每支的最後兩行輸出。

- [ ] **Step 2: 截圖給人審查**

  圖放在 `$T/review/`，報告裡列出絕對路徑：
  - 三段轉場：23→24.6、24.6→25、49.6→50，用 `fakeClock` 各截 `tick` 0／90／180 的 `#tree`。
  - 75 公里的貼紙版和照片版。
  - 100 公里的頁面樹和紙卡版。
  - 30.8 公里、今天沒寫感謝的紙卡版。
  - 390 寬的手機日票。

- [ ] **Step 3: 確認 repo 狀態**

  執行下面三個指令，報告裡貼原始輸出。預期只有 `M index.html` 和 `?? docs/`；HEAD 不變，是 `2c317c2`。

  ```
  git -C <repo> status --porcelain
  git -C <repo> diff --stat
  git -C <repo> rev-parse HEAD
  ```
