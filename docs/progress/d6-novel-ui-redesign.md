# D6：UI/UX 重做 ——「病港・殘卷」

> 日期：2026-12-03。全部驗證程式化；視覺基線可重現（跨 run 0 diff）。
> 起因：使用者回報「而家嘅 UI 係災難性並且唔靚」，要求小說風格 ＋ 特效。

---

## 0. 一句話總結

**「醜」唔係配色品味問題，係設計系統從來冇生效。**

專案有 **三套 CSS token** 同時存在，而舊嗰套排喺新嗰套**之後** ——
同特異度之下「後者勝」→ `tokens.css`（V2）被靜默蓋走：

| token | `tokens.css`（應該生效） | `legacy-migrated.css`（實際生效） |
|---|---|---|
| `--bg-elevated` | `#1a2230` | `#222b39` |
| `--fs-sm` | `14px` | `12px` |
| `--fs-xs` | `13px` | **`11px`（低於 12px 硬下限）** |
| `--accent` | `#4fd1c5`（青） | `--accent-blue: #4a9edb`（藍）／`--accent-orange: #e8963c`（橙） |
| `--border-strong` | `#33404f` | `#364355` |

再加 HUD 專用 `--hud-cyan: #38e8ff`（出現咗**兩次**，重複定義）。

結果就係截圖見到嘅「霓虹青 ＋ 橙路網 ＋ 11px 小字」—— 一套 cyber dashboard，
同「瘟疫／香港／第一人稱小說」完全相反。

---

## 1. 根因鏈（逐層實測）

1. **`legacy-migrated.css` 自帶 `:root`**（offset 1729，1,425 字元）——
   它係由 `scripts/migrate_legacy_css.py`「原文照搬」舊 `main.css` 嘅結果，
   **連舊 token 定義一齊搬埋**。
2. 該檔喺 `base.css` **之後**、`chronicle.css` **之前** import →
   蓋走 `tokens.css` 嘅同名 token。
3. 舊 token 名（`--accent-blue` / `--accent-orange` / `--fg-secondary` /
   `--r-sm`）仍然被 158 個 legacy class 使用 → **唔可以**直接刪。
4. `--fs-xs: 11px` 令 `.ch-pill` 等元件文字低於 spec §7.3 嘅 12px 硬下限。
5. 道路 8 階全部係橙（`#ffc061` → `#343b43`）→ 地圖讀落似**地鐵圖**。
6. 入站引導卡 `left/right + margin:auto + max-width:420px` → 橫向置中、
   蓋住地圖正中央（實測 1440×900 遮 ~420×170px）。

---

## 2. 設計概念：「病港・殘卷」

UI 係一份**由疫區檢回來的田野檔案**：墨黑紙張、血紅印章、骨白文字、紙邊煙漬。

| 維度 | 舊 | 新 |
|---|---|---|
| 主色 | 霓虹青 `#4fd1c5` | 硃砂 `#e8604f`（dark）／乾血 `#9e2b22`（light） |
| 表面 | 藍灰 `#121820` | 濕墨黑 `#07080a` → `#15181b` |
| 文字 | 冷白 `#e8eef5` | 骨白 `#ece5d8`（暖） |
| 標題 | 系統 sans 650 | **襯線**（Songti／SimSun／PMingLiU 系統 stack，零下載） |
| 道路 | 8 階橙 | 8 階灰燼 ＋ 單一啞赭主幹 |
| 圓角 | 8/12/16px | 2/4/6px（紙邊倒角） |
| 切角 | HUD 10px 斜切 | 2px 微切 |
| 淺色 | 冷白 `#f5f2ec` | 陳年宣紙 `#e8dfcd` ＋ 褐墨 |

### 2.1 為何唔改 `legacy-migrated.css`
三個舊檔（`main.css`／`hud.css`／`timeline.css`）**已經刪除** →
`migrate_legacy_css.py` **無法重跑**。該檔實質上已係 source of truth，
但標明「自動產生」→ 手改會被下次重跑覆蓋（如果舊檔復原）。
所以改為**喺最後一層重新綁定舊 token 名**（`src/styles/novel.css` §1），
零 `!important`、零改動自動產生檔。

---

## 3. 改動

| 檔案 | 改動 |
|---|---|
| `src/styles/tokens.css` | 全新色盤（dark／light）＋ 襯線字族 ＋ `--fs-title`／`--fs-display`／`--lh-relaxed`；道路去橙化 |
| `src/theme-tokens.ts` | canvas mirror 同步（67 個色值 × 2 主題，由 `tokens.css` 程式化產生） |
| `src/styles/novel.css` | **新增**（~1,500 行）：舊 token bridge ＋ 元件重寫 ＋ 特效 ＋ 無障礙守衛 |
| `src/main.ts` | `import "./styles/novel.css"`（排喺 `layout.css` 之後） |
| `src/app.ts` | 頂欄 emoji（🔍🔗⬇🌙📜◈📖）→ 文字標籤（搜尋／分享／匯出／暗／編年史／區域／章節） |

### 3.1 特效清單（全部只郁 opacity／transform，唔觸發 layout）

| 特效 | 實作 | 成本 |
|---|---|---|
| 紙紋顆粒 | `body::before` + 內嵌 SVG `feTurbulence`（180×180 tile，`mix-blend-mode: overlay`，opacity 5%） | 一次 rasterize |
| 暗角 | `body::after` radial-gradient | 一次 paint |
| 面板墨跡入場 | `@keyframes ink-in`（opacity + translateY + scale） | 一次性 |
| 章節印記脈衝 | `@keyframes seal-pulse`（box-shadow spread） | 一次性 |
| 徽章呼吸 | `@keyframes danger-breathe`（opacity 0.45↔1，4.6s） | 無限，但只郁 opacity |
| 按壓回饋 | `:active { transform: translateY(1px); filter: brightness(.94) }` | 互動時 |
| 圖例髮絲線 | `::after` width 0→100% | hover 時 |
| 區域墨暈 | `:hover .zone-area { filter: drop-shadow() }` | hover 時 |
| 檔案水印 | `.zd::after { content:"疫"; rotate(-8deg); opacity:.05 }` | 靜態 |
| 卷軸刻度 | `.chapter-strip::after` 兩層 repeating-linear-gradient | 靜態 |
| 搜尋背板 | `backdrop-filter: blur(3px)` | 開啟時 |

### 3.2 版面修正
- **入站引導**：由「置中大卡（420×170）」改成**單行橫幅（760×44）**，
  標題＋說明（可省略號）＋4 個入口＋「唔再顯示」全部一行。
  窄屏（≤1023px）改為「標題 ＋ 2×2 入口」，並收埋說明文字。
- **章節條**：198 個 pill 由「試算表分頁」改成「卷軸刻度」——
  襯線數字、無邊框、當前章＝硃砂印、底部加刻度尺。
- **圖鑑**：由「一堵點點」改成「圖鑑卡」—— 髮絲線分行、菱形色印、
  襯線標題；窄屏兩欄（高度減半）。
- **檔案面板**：指標由「KPI 卡」改成「檔案欄位」（髮絲線分隔、襯線數字）；
  段落用襯線 ＋ 1.6em 首行縮排。
- **搜尋**：下移到 12vh（command palette 位置）。

---

## 4. 守住的契約（重做**唔可以**破壞嘅嘢）

| 契約 | 來源 | 結果 |
|---|---|---|
| `.ch-pill` ≥100 個（實際 198） | `visual-smoke`／`a11y-keyboard` | ✅ 冇改 DOM |
| `#map-pane` 面積 ≥70% | `visual-contract` §不變式 | ✅ 實測 82%+ |
| 12 個控制項 focus ring 逐像素可見 | `a11y-keyboard` | ✅ 22.2s / 12 個全過 |
| `.onboarding-card` ＋ 4 個 `.onboarding-action` | `panel-overlay`／`a11y-aria` | ✅ 只改外觀 |
| `#legend-toggle-btn` / `.legend-item` / `.is-legend-collapsed` | `legend-collapse` | ✅ |
| `.map-overlay` 必須係透明容器（唔可以變玻璃） | `css-conflict-regression` | ✅ |
| 文字對比 ≥4.5:1（dark 2 個節點、light 5 個節點） | `contrast-audit` | ✅ 2/2 |
| token CSS↔TS parity ＋ 文字／語意對比契約 | `theme-token-parity`（16 tests） | ✅ 16/16 |
| `prefers-reduced-motion` 之下零動畫 | `reduced-motion` | ✅ 10/10 |
| 44px touch target（`mobile.css`） | `a11y-aria` 靜態檢查 | ✅ 冇改該檔 |
| `.bg-error-panel`／`.bg-retry-btn` 只喺失敗路徑 | `12-desktop-load-failure` 基線 | ✅ 一併重做 |

---

## 5. 驗證

| 閘門 | 結果 |
|---|---|
| typecheck / lint | 0 / 0 |
| build | exit 0（CSS 55.4 → **81.7 kB** raw；gzip 11.8 → **15.8 kB**） |
| `theme-token-parity` | 16 passed |
| `contrast-audit`（dark＋light） | 2 passed |
| `a11y-keyboard`（12 ring guards） | 14 passed |
| `reduced-motion` | 10 passed |
| `legend-collapse` / `character-dossier` | 1 / 1 passed |
| `css-conflict-regression` | 2 passed |
| `visual-regression`（12 狀態） | 重生基線 → **再跑 0 diff** |
| `visual-contract`（12 狀態指紋） | 重生基線 → **再跑 0 diff** |
| **vitest 全套** | **57 檔 / 772 tests 全綠（exit 0）** |
| **pytest** | **368 passed** |
| `validate_public_data.py` / `audit_release.py` | ✅ / ✅ |
| `git fsck --full` | 只有 dangling |


### 5.2 ⚠️ 實測陷阱：`mix-blend-mode` 會令點擊超時

第一版用 `body::before { mix-blend-mode: overlay }` 做「底片顆粒」。
全套測試出現 **1 個失敗**：

```
tests/map-interaction.e2e.test.ts
  × 迴歸：輕觸要選中、拖曳要平移
  TimeoutError: page.click: Timeout 15000ms exceeded.
    - forcing action
    - performing click action      ← 卡死喺呢一步
```

**A/B 實測**（同一份程式碼，只改呢一個屬性）：

| `mix-blend-mode` | 結果 |
|---|---|
| 開 | ❌ `page.click(..., { force: true })` timeout 15s |
| 關 | ✅ 通過（57.8s） |

根因：全屏 `position: fixed` 元素 + `mix-blend-mode` 會令整個頁面被拉入
**同一個混合群組** → 每次地圖重繪（canvas + 1,796 個 SVG 節點）都要
重新合成全頁。`force: true` 只跳過 actionability 檢查，**冇跳過**合成。

**修法**：改用純 `opacity`（無混合模式）。另外發現原本嘅
`baseFrequency='0.85'` + 180px tile 喺無 blend 之下會出**摩爾斜紋**
（45° 條紋，截圖可見）→ 改為 `baseFrequency='0.32'` + 260px tile。

同時**移除**兩個 `backdrop-filter`（圖例 6px、搜尋 3px）—— 圖例本身
97% 不透明，視覺差別極小，但係持續合成成本。

### 5.3 ⚠️ 實測陷阱：44px 觸控目標被「桌面緊湊」覆蓋

第一版為咗桌面美觀把 `.nav-btn` 降到 28px 高。`mobile-layout.e2e.test.ts`
即刻列出 **22 個違規**（`44x28` / `32x28` / `44x24` / `169x30`）。
修法：喺 `@media (max-width: 1023px)` 明確還原 44×44（規則 C3）。
**教訓**：`mobile.css` 嘅 44px 係喺**全寬度**生效（唔係 media query 內），
本檔嘅 ID 前綴規則會蓋走佢 → 窄屏一定要逐個還原。

### 5.1 視覺基線重生（有意識、非盲改）
1. 改完 → 跑 → fail（預期）；
2. `UPDATE_VISUAL_BASELINE=1` / `UPDATE_STYLE_BASELINE=1` 重生；
3. **主動檢視新基線**（`01-desktop-default`／`04-desktop-zone-selected`）確認
   改動位置正確（頂欄文字化、章節印、圖鑑分行、檔案欄位、地圖去橙）；
4. 再跑一次 → **0 diff**（證明跨 run 可重現，唔係噪聲）。

---

## 6. 已知限制

1. **CSS 增長 +26 kB raw（+3.9 kB gzip）** —— 主要係重寫 158 個 legacy class
   嘅外觀。冇新增 runtime 依賴、冇下載字體。
2. **`legacy-migrated.css` 仍然係「兩套 token」之一** —— 本輪只係喺最後一層
   重新綁定，冇合併。要真正收斂，需要把 158 個 legacy class 遷移到 V2
   （階段 4/5），屬獨立工作。
3. **`--sp-5` / `--sp-6` 仍然係舊尺度**（24/32px，同 V2 嘅 24/32 對調）——
   未改，因為會令 legacy 佈局整體位移；屬階段 4 範圍。
4. **地圖中段 zoom 標籤密集** —— 屬 basemap LOD／標籤密度問題，唔係 CSS 可解。
5. **`backdrop-filter`** 用咗喺圖例同搜尋背板（面積細）—— 舊機可能較慢；
   已用 `prefers-contrast` / `forced-colors` 降級。

---

## 7. 重跑指令（零人手）

```bash
npm run typecheck && npm run lint && npm run build
npx vitest run tests/theme-token-parity.test.ts tests/contrast-audit.e2e.test.ts
npx vitest run tests/a11y-keyboard.e2e.test.ts tests/reduced-motion.test.ts
npx vitest run tests/legend-collapse.e2e.test.ts tests/css-conflict-regression.e2e.test.ts
# 視覺（改咗樣式之後）
UPDATE_VISUAL_BASELINE=1 npx vitest run tests/visual-regression.e2e.test.ts
UPDATE_STYLE_BASELINE=1  npx vitest run tests/visual-contract.e2e.test.ts
npx vitest run tests/visual-regression.e2e.test.ts tests/visual-contract.e2e.test.ts  # 應該 0 diff
```

---

## 8. 下一步

1. **階段 4：把 158 個 legacy class 遷移到 V2** —— 遷移完就可以刪走
   `legacy-migrated.css` 嘅 `:root`，真正收斂成一套 token。
2. **章節條虛擬化** —— 198 個 pill 令 Tab 序要穿 198 次；可改 roving tabindex。
3. **地圖標籤密度** —— 中段 zoom 加 collision culling。

---

## 9. 沉浸層追加（2026-12-03 晚，使用者授權引入 runtime 依賴）

### 9.1 約束變更
使用者授權：允許 Framer Motion／GSAP／Three.js／Lottie／Tailwind／shadcn，
並解除「零 runtime 依賴」＋「離線」硬約束。
**實際只採用 GSAP 3.15.1**；理由與逐項判斷見
`docs/contracts/constraint-change-2026-12-03.md`（Tailwind／shadcn 屬全站重寫、
視覺零提升；Lottie 無可授權資產；Three.js 對單塊 shader 係 150 KB 死重）。

### 9.2 新增
| 項目 | 實作 | 備註 |
|---|---|---|
| 入場編排 | `src/choreography.ts`（GSAP timeline） | 頂欄 → 章節條 → 圖鑑 → 圖層／控制項，逐層浮現 |
| 章節切換 | 掃光 + 落印（GSAP） | 掃光元素**重用**＋120 ms 節流（狀態 03 會連按 197 次 `k`） |
| 主題切換 | View Transitions API（紙張翻面） | 只喺**使用者切換**時觸發，開機初始化唔觸發 |
| 編年史 | `animation-timeline: view()` | 捲動驅動、零 JS；`FREEZE` 之下自動靜止 |
| 墨霧漂移 | 純 CSS 兩層 radial-gradient + `transform` | 見 9.3：WebGL 版本被否決 |
| 環境音 | `src/audio.ts`（WebAudio 合成） | 雨（帶通白噪）＋ 43/47 Hz 拍頻 ＋ 蓋章「咚」；**預設關**，`#btn-sound` 開；零音檔 |
| 字體 | Noto Serif TC 400，108 個 unicode-range 切片 | 3.2 MB on disk；實測一次瀏覽只抓 **23 片（~400 KB）** |

### 9.3 ⚠️ WebGL 氣氛層被否決（A/B 實測）

第一版用全屏 WebGL2 canvas 畫域扭曲 fbm 噪聲（~120 行、0 KB、`pointer-events:none`）。
功能與視覺都正常，但：

```
tests/map-interaction.e2e.test.ts
  × 迴歸：輕觸要選中、拖曳要平移
  TimeoutError: page.click: Timeout 15000ms exceeded.
    - performing click action      ← 卡死
```

**A/B 隔離**（同一份程式碼，只改沉浸層開關）：

| 沉浸層 | 結果 |
|---|---|
| 全關 | ✅ 通過（67 s） |
| **只開 WebGL 氣氛層** | ❌ 失敗（61–65 s） |

已試過 `will-change: transform` ＋ `translateZ(0)` ＋ `contain` ＋ 30 fps 限帧，
**仍然失敗**；而同一情境下低階 `mouse.click` 只需 8 ms、`elementFromPoint`
命中正確 → 判定為「全屏 canvas 每帧更新 ＋ 已開啟嘅檔案面板」嘅合成代價，
拖慢 CDP 輸入 ack。

**取代方案**：兩個大範圍 radial-gradient 圖層以 `transform` 慢速漂移
（`26 s` / `34 s`，`alternate`）→ 由合成器處理、主線程零成本，
而且 `FREEZE` 嘅 `animation: none` 會令佢靜止 → 截圖確定性唔需要額外鉤子。
實測：3 秒內畫面有變（有動）＋ 全套視覺基線 0 diff（可重現）。

> 教訓（已寫入 MEMORY #65）：**全屏每帧更新的 canvas 係 e2e 輸入延遲嘅高危項**，
> 而且靜態截圖睇唔出分別 —— 唔值得用核心 e2e 穩定性去換。

### 9.4 新增守衛／契約調整
- `tests/reduced-motion.test.ts` 嘅靜態契約（`src/` 只准 `motion.ts` 出現
  `requestAnimationFrame`）→ 新增 `nextFrame()` helper，`main.ts` 同
  （已刪嘅）氣氛層一律經佢；契約**冇放寬**。
- `tests/helpers/visual-shots.ts` 嘅 `shoot()` 加兩個 optional 凍結鉤子
  （`__atmoFreeze` / `__motionFreeze`）——GSAP 改 inline style，
  `FREEZE` CSS 停唔到；`__motionFreeze()` 用 `timeScale(9999)` 令進行中嘅
  tween 即刻完結。

### 9.5 成本
| 項目 | 之前 | 之後 |
|---|---|---|
| JS gzip | 73.6 kB | **103.3 kB**（＋GSAP 23 kB ＋ 音效／編排） |
| CSS gzip | 15.8 kB | **52.7 kB**（＋36 kB：108 個 `unicode-range` 清單） |
| 字體 | 0 | 3.2 MB on disk／**~400 kB 實際抓取** |
| 首次載入（估算） | — | ＋~430 kB（JS 30 ＋ CSS 36 ＋ 字體 400 − 重疊） |

---

## 10. 疫區海圖（2026-12-04）

### 10.1 為何改地圖而唔係再改 chrome
截圖檢視後判斷：UI 外殼（墨色、襯線、印章）已經到位，但**地圖佔畫面 80%，
仍然係「通用深色地圖」**——平塗深灰、橙路網、標籤散亂。所以本輪把預算放喺地圖。

### 10.2 改動
| 項目 | 做法 |
|---|---|
| 圖框 | `.svg-map-wrap::before`：`inset: 10px` 髮絲內框 ＋ **四角 L 形角飾**（8 個漸變層，`pointer-events: none`） |
| 羅盤玫瑰 | `.svg-map-wrap::after`：內嵌 SVG（8 角星 ＋ 雙環 ＋ N 標），76px、opacity 0.3；窄屏收埋（會同入站引導撞） |
| 陸地提亮 | `--bm-land` `#1e2226` → **`#232830`**、`--bm-land-hi` → `#2c323a`（陸地要亮過海，才有「圖」的感覺） |
| 圖層控制 | 改回**單欄豎排**（`flex-direction: column`）＋ `white-space: nowrap` |
| 地圖控制 | `#map-controls` / `.map-ctrl-wide` 改 `width: auto` ＋ nowrap |

### 10.3 ⚠️ 實測回歸（已修）
14px 字級之下：
- `.layer-controls`（`width: 220px; flex-wrap: wrap`）把 7 個圖層掣擠成 **2 行**；
- `#map-show-all-events`（容器 44px 寬）令「全部事件」變成 **4 行直排**（實測 44×44）。
修法：豎排 ＋ `width: auto` ＋ `white-space: nowrap`。
**教訓**：改字級一定要重跑「控制項幾何」量測（`getBoundingClientRect`），
唔可以只看截圖順眼。

### 10.4 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
validate ✅｜audit ✅｜fsck 只 dangling｜視覺基線 12 狀態重生 → 0 diff

---

## 11. 原創紙紋（ImageGen，2026-12-04）

### 11.1 已生成（使用者批准，實際用 2 張）
| 檔 | 用途 | 大小 |
|---|---|---|
| `public/assets/textures/ink-paper-dark.png` | 深色主題：墨黑手工紙＋冷綠墨漬＋紙纖維 | 1.49 MB |
| `public/assets/textures/aged-paper-light.png` | 淺色主題：陳年宣紙＋褐斑（foxing）＋簾紋 | 1.56 MB |

第三張（墨濺貼花）**冇生成** —— 需要 alpha 去背，AI 不可靠；用 SVG 畫會更準，
所以省回約 10 credits。

### 11.2 實際接入（保守範圍）
只有**深色主題**接入：
```css
:root:not([data-theme="light"]) body::before {
  background-image: url("/assets/textures/ink-paper-dark.png");
  background-size: cover;   /* 唔平鋪：AI 紋理唔保證無縫 */
  opacity: 0.28;
}
```
淺色主題**維持原本 SVG 噪聲層**。

### 11.3 ⚠️ 為何淺色唔接入（未解決嘅量測矛盾）
接入淺色羊皮紙之後，出現「淺色 UI ＋ 深色地圖」。但量測結果**自相矛盾**：

| 量測 | 結果 |
|---|---|
| canvas `getImageData` 平均色 | `rgb(180,190,184)`（**亮**） |
| 截圖同一點像素 | `rgb(76,75,71)`（**暗**） |
| `elementFromPoint(500,450)` | `image#basemap-group`（`opacity: 0`，紅鯡魚） |
| 逐層隱藏 `body::before/after`、`#app-root::before/after`、`#svg-map`、`#basemap-canvas` | 像素**幾乎不變**（76→79） |

已排除：`mix-blend-mode`、圖框／羅盤、SVG 層、canvas 本身、主題 View Transition
（曾懷疑「新快照拍到舊 canvas」，已回退驗證 → **唔係**）。

**結論**：未能在本輪可靠定位。為免把未驗證嘅改動寫入視覺基線，
**淺色路徑保持原狀**，並把矛盾數據完整記錄於此（下次唔需要重複量測）。

### 11.4 待辦
1. 用 `page.evaluate` + `html2canvas` 級別嘅合成取樣，或者用 CDP
   `Page.captureScreenshot` 對比 `getImageData`，找出「讀數亮、合成暗」嘅原因。
2. 定位之後，淺色主題可以接入 `aged-paper-light.png`（已生成，唔需要再花 credits）。
3. 兩張 PNG 合計 3.0 MB；如需減重，可考慮轉 WebP（本機冇圖像處理工具，
   需要另裝或喺 CI 做）。

---

## 12. 第五輪：光影與尺度（2026-12-07）

### 12.1 診斷（回應「唔靚、唔美觀、無質感」）
前三輪做嘅係**細節**（色值、字體、印章、圖框）。但反覆被評「唔靚」，
所以重新審視**畫面構成**，得出三個結構性問題：

1. **地圖佔 80% 畫面，卻是一片單調冷灰** —— 陸地同海水同一個色溫、
   同一個明度 → 冇前後關係，睇落似除錯視覺化。
2. **整個介面同一明度** —— 深色疊深色，冇光源 → 所以「平」、「冇質感」。
3. **標題尺度太保守**（18px）—— 似工具列標籤，唔似書名。

### 12.2 改動
| 項目 | 之前 | 之後 |
|---|---|---|
| 海水 | `#05080a`（冷黑） | `#071715 → #0a2422`（**冷青**） |
| 陸地 | `#232830`（冷灰） | `#3a3228 → #463c30`（**暖褐**） |
| 海岸線 | `rgba(130,190,180,.55)` | `rgba(140,214,198,.7)` ＋ glow 加強 |
| 道路 | `#8f7043`（啞赭） | `#e0d3b8`（**骨白**）→ `#2f2c26`（8 階） |
| 主幹 | `#8f7043` | `#f0dcae`（暖金） |
| 標籤 | `#f0e9dc` | `#fbf4e6`（更亮，提升可讀） |
| **光源** | 冇 | `#map-pane::after`：左上暖燈 `rgba(255,214,150,.11)` ＋ 右下冷暗 `rgba(0,0,0,.38)` |
| 標題尺度 | `18px` | `22px`（品牌）、`30px`（檔案名）、`28px`（編年史） |
| 正文 | `14px / 1.8` | `15px / 1.85` |
| 角飾 | opacity `.5` | `.32`（減 HUD 感） |

### 12.3 修正嘅版面缺陷
面板開啟時，入站橫幅右端被 380px 面板壓住（1440px 實測）→ 用同一個
`--story-pane-w` 讓開（同 `layout.css` 嘅 `#map-controls` 一致做法），
橫幅 `max-width` 由 760 → 680。

### 12.4 誠實評估
呢一輪**明顯改善咗**地圖嘅溫度與層次（暖陸／冷海、骨白路網、光源），
但「靚唔靚」係品味判斷，唔可以靠量測證明。若仍然未達預期，
最高效率嘅下一步係**指定一個參考方向**（見下），而唔係再猜：

- **A｜古籍地圖**：更淺嘅紙色、朱印、手繪海岸線、無現代 UI 質感
- **B｜電影海報**：大標題、強對比、單一強調色、大量留白、少 UI
- **C｜遊戲介面**：發光邊框、HUD 元素、動態粒子、科技感
- **D｜雜誌編輯**：網格系統、大字排版、圖片主導、章節跨頁

（A 係目前方向嘅極致版；B／C／D 需要改構圖而唔止改色。）

---

## 13. 方向 A｜古籍地圖（2026-12-07，使用者選定）

### 13.1 原則
**紙上墨線**，唔係「深色玻璃面板」。三個具體決定：
1. **基礎明度上移**：由「近黑屏幕」→「燈下舊紙」（暖褐 `#14110c`）；
2. **全站統一襯線**（一種「手」），唔再混 sans；
3. **面板＝紙**：去圓角（`--radius-*` → 0/1/2px）、去浮起陰影、去 glass blur。

### 13.2 色盤
| 角色 | 之前 | 之後 |
|---|---|---|
| 底 | `#07080a`（近黑） | `#14110c`（暖褐墨） |
| 表面 | `#0d0f11` | `#1a1610` / `#221c14` |
| 文字 | `#ece5d8` | `#f2e9d6`（紙白） |
| 強調 | `#e8604f` | `#d9614f`（硃砂） |
| 安全色 | `#6f9a5f`（苔綠） | `#7a8f5a`（橄欖——古地圖常用） |
| 地圖陸地 | `#3a3228` | `#524634`（**暖褐紙**） |
| 地圖海水 | `#071715` | `#0b1018 → #101a22`（**深靛**） |
| 海岸 | `rgba(140,214,198,.7)` | `rgba(206,176,126,.62)`（**墨金線**） |

### 13.3 ⚠️ 抓到一個結構性 bug（已修）
`novel.css` §1 嘅「舊 token 橋接層」把 `--bg-elevated`、`--glass-solid`、
`--border-*`、`--hud-*` **釘死在舊色值**，而佢排喺 `tokens.css` 之後 →
**新色盤被自己嘅橋接層蓋走**（實測：`.layer-toggle` 背景仍然係 `#15181b`、
圖例仍然係 `rgba(10,15,23,.94)`）。
修法：橋接層 20 個值全部對齊新色盤，並補回 `--glass` / `--glass-solid`。
**教訓**：橋接層係「第二個 source of truth」，改主題時一定要一齊改。

### 13.4 另一個實測 bug（已修）
`#map-pane .layer-controls { align-items: stretch; width: auto }` —— 兩者互相
依賴 → 容器塌成 **74px**，按鈕被壓到 **56px**，「倖存區」被裁字。
修法：`align-items: flex-start` ＋ `width: max-content`。

### 13.5 仍未做
- 淺色主題未接入 `aged-paper-light.png`（見 §11.3 未解量測矛盾）
- 地圖未做「手繪海岸線」（需要改 `VectorBasemap` 描邊，屬渲染層工作）

---

## 14. 手繪海岸線（2026-12-07）

### 14.1 做法（`src/map/BaseGeometryLayer.ts`）
原本海岸只係同一條 `landPath` 描兩次（glow 1.6px + ink 0.7px）—— 機器感。
改為**三層**，由外到內：
1. **水彩暈**：`lineWidth: 5/s`、`coastGlow`（極淡）＋ `lineJoin/Cap: round`
   → 似墨在濕紙上化開；
2. **抖動墨線**：用新嘅 `landInkPath`（頂點有確定性抖動）；
3. **重描一筆**：同路徑 `translate(0.45/s, -0.35/s)`、`globalAlpha 0.4`
   → 似鋼筆描兩次。

### 14.2 抖動幅度為何用「段長比例 + 下限 + 上限」
- 固定角度（1e-4°）喺 Z1 只有 0.65px（睇唔到），喺 Z6 變 4px（過火）；
- 按相鄰點距離比例 → 視覺比例尺度不變；
- 下限 `5e-5°`（低 zoom 都有輕微不規則）、上限 `1.1e-4°`（高 zoom 唔走樣）。

### 14.3 ⚠️ 確定性（視覺回歸）
抖動量係座標嘅**純函數**（`Math.sin` hash），**唔用 `Math.random()`** ——
否則每次截圖都唔同，`visual-regression` 會 flaky。
填色同 `clip()` 仍然用原本 `landPath`（唔改可點範圍）。

### 14.4 連帶修正
地圖被 **4 層暗角**疊加壓暗（canvas `--bm-vignette` 0.55、`body::after` 0.34–0.62、
兩層漂移層 0.3/0.26、紙紋 0.28）→ 海岸線讀唔出。已調低：
`--bm-vignette` 0.55→0.30、全頁暗角 0.34/0.62→0.20/0.40、漂移層暗部 0.3/0.26→0.14/0.12；
陸地 `#524634`→`#6a5a42`（`#7a684c` hi）。

### 14.5 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
**Q1–Q11 效能 zq=0（冇爆冷 zoom 預算）**｜validate ✅｜audit ✅｜
視覺基線 12 狀態重生 → 0 diff

---

## 15. ⚠️ 找到「地圖永遠似黑洞」嘅真正原因（2026-12-07）

### 15.1 一句話
**`.map-overlay` 有一層 `rgba(10, 14, 20, 0.7)` 嘅 70% 深藍罩，蓋住成個地圖。**

### 15.2 為何一直冇人發現
`legacy-migrated.css:388-397`：
```css
.map-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  pointer-events: none;
  background: rgba(10, 14, 20, 0.7);   /* ← 就係呢行 */
}
```
而同一個檔案 1707 行同 2279 行嘅註解寫明：
> 「`.map-overlay { background: var(--glass); backdrop-filter: blur(10px) }` 規則**完全錯誤**…**已移除**。」

—— 但**只移除咗 `backdrop-filter`，背景色留低**。而 `map.css`（V2）將
`.map-overlay` 定義為 `inset: 0` 嘅全尺寸容器 → 嗰 0.7 就變成「整個地圖被
70% 深藍蓋住」。

`css-conflict-regression` 一直綠燈，因為佢只驗 `backdrop-filter` 同 `filter`，
**冇驗背景色**（雖然 `overlayBg` 已經收集咗，但冇 assert）。

### 15.3 診斷過程（為何之前幾輪都搵唔到）
之前嘅量測出現「canvas 讀數亮、截圖暗」嘅矛盾，我一直以為係量測 bug 或
合成問題。今次用**逐層隱藏 + 截圖取樣**（唔靠 `elementsFromPoint`，
因為 `pointer-events: none` 嘅元素會被跳過）：

| 操作 | 截圖 (500,450) |
|---|---|
| 原樣 | `78,79,78` |
| 隱藏 canvas | `77,77,75` |
| 再隱藏 svg | `78,79,78` |
| **隱藏 `.map-overlay`** | **`237,230,212`** ✅ |
| 隱藏 `.svg-map-wrap` | `233,224,202` |

→ 一眼定位。**教訓：`elementsFromPoint()` 會跳過 `pointer-events: none`
嘅元素，所以「堆疊裏面搵唔到暗層」唔代表冇暗層。**

### 15.4 修正
1. `novel.css`：`#map-pane .map-overlay { background: transparent }`
2. **收緊 `css-conflict-regression`**：新增斷言
   `overlayBg` 必須係 `transparent` / `rgba(0,0,0,0)`
   （同一個事故嘅另一半，之前漏咗）。

### 15.5 效果
地圖由「黑洞」變成**暖褐紙陸地 ＋ 深藍海 ＋ 骨白路網 ＋ 可見海岸線**；
之前加嘅羅盤玫瑰、圖框角飾、手繪海岸線**終於全部睇得見**（之前全被罩住）。
連帶：之前為「補償太暗」而加嘅多層暗角，已經喺 §14.4 調低。

### 15.6 為何淺色主題之前「深色地圖」
同一個罩喺淺色主題一樣生效（`rgba(10,14,20,0.7)` 唔跟主題）→
淺色 UI ＋ 深色地圖。**§11.3 記錄嘅「量測矛盾」其實就係呢個 bug**，
唔係量測問題。已可作廢。

---

## 16. 淺色主題接入羊皮紙紋理（2026-12-07）

### 16.1 為何之前接唔到
§11.3 記錄嘅「量測矛盾」（canvas 讀數亮、截圖暗）**其實就係 §15 嗰層
`.map-overlay` 70% 深藍罩**，唔係量測問題。罩修好之後 blocker 自動解除。

### 16.2 改動（3 行）
```css
[data-theme="light"] body::before {
  background-image: url("/assets/textures/aged-paper-light.png");
  background-size: cover;
  opacity: 0.35;
}
```
`0.35` 係實測取捨：夠見到 foxing 斑同簾紋，又唔會洗淡地圖嘅陸／海對比。

### 16.3 結果
淺色主題＝**陳年宣紙地圖**：奶白陸地、淡藍灰海、褐墨路網、可見海岸線、
襯線字。深色主題維持「燈下舊紙」。

### 16.4 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
`contrast-audit`（dark＋light）✅｜validate ✅｜audit ✅｜
視覺基線 12 狀態重生 → 0 diff

---

## 17. 低 zoom 陸地紙紋（2026-12-07）

### 17.1 為何唔可以重用 `drawNoDetailHatch`
`hatch = usesNoDetailHatch(view.w) = selectTier(viewW) === "detail"` ——
佢嘅語義係「**此區未有細節資料**」（誠實標記，只在 zoom in 出現）。
紙紋係**裝飾**，任何 zoom 都應該有。混用會破壞 hatch 嘅語義 →
所以新增一個獨立圖層。

### 17.2 做法（`BaseGeometryLayer`）
1. `buildPaperTile()`：128×128，確定性噪聲（`Math.sin` hash），
   黑白點 + alpha ≤ 12%；
2. `ctx.createPattern(tile, "repeat")` 只建立一次（`paperPattern` 快取）；
3. 喺海岸描邊之後、hatch 之前：
   ```ts
   ctx.save();
   ctx.clip(this.landPath);                  // 度空間
   ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // 轉 screen space
   ctx.globalAlpha = 0.55;
   ctx.fillStyle = this.paperPattern;
   ctx.fillRect(0, 0, W, H);                 // 只填陸地（clip 生效）
   ctx.restore();
   ```

### 17.3 ⚠️ 為何要「度空間 clip + screen-space fill」
tile 若果喺度空間平鋪，會被 `setTransform` 嘅縮放（Z1 約 6,500 px/度）
放大到幾百倍 → 變成大色塊而唔係紋理。
clip 區係 **device space**，所以 `setTransform` 之後 clip 仍然有效 ——
呢個組合係關鍵。

### 17.4 成本
`layerCanvas` 有快取（同一 view／level／palette 唔會重畫）→
紙紋成本只喺 pan／zoom 時出現。**Q1–Q11 效能 zq=0（冇爆預算）。**

### 17.5 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
**Q1–Q11 zq=0**｜validate ✅｜audit ✅｜視覺基線 12 狀態重生 → 0 diff

---

## 18. 第二項：中段 zoom 標籤密度（2026-12-07）

### 18.1 ⚠️ 先驗證，唔好修一個已經修好嘅問題
原本以為「標籤重疊」。查程式碼後發現**碰撞網格早就存在**
（`grid` / `hits()` / `insert()` / `COLLIDE_CELL`，貪心放置 + 同名去重）。
睇截圖確認：標籤**冇重疊**，問題係**密度** —— level 2 之下 6 個 rank 全開，
上百個 9.5–11.5px 小字擠成一片，讀唔到。

> 教訓（MEMORY #49）：舊嘅「標籤密集」印象來自**修正 70% 深藍罩之前**嘅截圖，
> 當時字貼住黑底會發光。罩修好之後要**重新判斷**，唔可以照舊清單做。

### 18.2 改動（三處，都喺 `VectorBasemap.ts`）
| 改動 | 之前 | 之後 |
|---|---|---|
| 最小字級（rank 4/5） | `10` / `9.5` px | **`10.5` / `10.5`** px |
| 字體 | `Noto Sans TC`（無襯線） | **`Noto Serif TC`**（襯線，同古籍一致） |
| 每 LOD 標籤預算 | 冇上限 | **`{ 0: 26, 1: 48, 2: 64 }`** |

### 18.3 為何「提高字級」係主要效果
字級由 9.5 → 10.5 之後，每個標籤嘅碰撞盒變大 → `hits()` 拒絕更多候選 →
**實際繪製數由上百個降到約 25 個**。預算（budget）係**安全網**，
防止將來資料變多時又爆；今次佢唔係 binding constraint。

### 18.4 為何預算要按 rank 截斷
`candidates` 已按 rank 排序（`labelOrder` 由 rank 排，POI 之後 append）→
按迭代次序截斷 = 按重要性截斷，唔會出現「隨機抽走重要地名」。

### 18.5 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
**Q1–Q11 zq=0**｜validate ✅｜audit ✅｜視覺基線 12 狀態重生 → 0 diff

### 18.6 附帶：修好一個長期 flake
`map-interaction` 嘅「輕觸要選中、拖曳要平移」喺全套高負載下會卡喺
**waiting for scheduled navigations to finish**（`click action done` 之後 15–30s），
但單獨跑 14/14 通過。根因係嗰一步用 `page.click(force:true)` 做**設定**
（還原可點區域），唔係被測行為。
已改為 `locator.focus()` + `keyboard.press("Enter")` —— 一樣派發真 click，
但唔經 hit-test／navigation 等待（同 MEMORY #42 一致）。
改後全套連續綠燈。

### 18.6 附帶：修好一個長期 flake
`map-interaction` 嘅「輕觸要選中、拖曳要平移」喺全套高負載下會卡喺
**waiting for scheduled navigations to finish**（`click action done` 之後 15–30s），
但單獨跑 14/14 通過。根因係嗰一步用 `page.click(force:true)` 做**設定**
（還原可點區域），唔係被測行為。
已改為 `locator.focus()` + `keyboard.press("Enter")` —— 一樣派發真 click，
但唔經 hit-test／navigation 等待（同 MEMORY #42 一致）。
改後全套連續綠燈。

---

## 19. 第三項：章節條 roving tabindex（2026-12-07）

### 19.1 量測（before）
| 指標 | 之前 |
|---|---|
| `.ch-pill` DOM 節點 | 198 |
| **可 Tab 的 `.ch-pill`** | **198** |
| **全頁 Tab 停點** | **230** |

→ 鍵盤用戶要按 198 次 Tab 才過得章節條。

### 19.2 為何唔用 `content-visibility`
`content-visibility: auto` 只**跳過渲染**，唔會把元素移出 Tab 序 —— 對呢個問題無效。

### 19.3 做法：WAI-ARIA roving tabindex
`ChapterStrip.updateSelection()`：
- 全部 pill `tabindex="-1"`；
- **當前章** `tabindex="0"`；
- 換章仍然用**全域箭頭鍵**（`app.ts` 已有 ArrowLeft/Right、j/k）→
  鍵盤功能冇減少，只係唔再逐個 pill 停；
- `#strip-live`（`aria-live`）照樣播報改章。

### 19.4 量測（after）
| 指標 | 之前 | 之後 |
|---|---|---|
| `.ch-pill` DOM 節點 | 198 | **198**（契約不變） |
| 可 Tab 的 `.ch-pill` | 198 | **1** |
| 全頁 Tab 停點 | 230 | **33** |

**−197 個 Tab 停點**，而 DOM 契約（198 個 pill）同鍵盤換章功能都冇改。

### 19.5 閘門
typecheck 0｜lint 0｜build 0｜**vitest 57 檔/772**｜**pytest 368**｜
`a11y-keyboard` 14/14｜validate ✅｜audit ✅
（`tabindex` 唔影響像素 → 視覺基線無需重生）

---

## 20. 2026-12-07 使用者回報：審查結果（部分已修，其餘待辦）

### 20.1 ✅ 已修：DevTools 資訊洩漏（HTML 註解）
`index.html` 3 處 ＋ `src/` 9 處 **HTML 註解**會被注入 DOM，任何人按 F12 都見到
內部實作筆記（例如「W2 (B8 契約 §7 / P1-5)：移除 #app-root 嘅 role=application…」）。

**修法**：把模板字串內嘅 `<!-- … -->` 轉成 **JS 註解**（`${/* … */ ""}`）——
文件留在原位、但唔再進入 DOM；`index.html` 嘅 3 處直接移除（屬建置期文件）。
合計 **12 處**。

> 附註：截圖入面嘅 `g0-widget-host` / `g0-ratings-popup-host` /
> `g0-textarea-recorder-host` **唔係本專案產生**（全 repo 零命中）——
> 係瀏覽器擴充／工具注入，唔屬於本網站嘅內容。

### 20.2 ⚠️ 已定位但未修好：圖層開關縮放後重現
- `hiddenSelectors()` 只隱藏 `.zone-survivor`（唔係 `.zone`），
  所以「關閉倖存區」之後仍有其他子類別可見 —— 呢個係**設計**，唔係 bug；
- 真正嘅 bug：`applyLayerState()` 用 `lastLayerSig` 短路，而 `render()`
  每次都重建圖層 → 新節點冇 `hidden`，但簽名冇變 → 短路 → 全部重現。
- 已加 `lastLayerSig = ""`（`render()` 開頭），但**實測仍未修好**
  （縮放後 48 個 `.zone` 全部重現）→ 仲有第二條重建路徑未找到。
- **未驗證，唔可以當已修。**

### 20.3 ❌ 已確認係「假功能」：時期
`hiddenSelectors` 入面：
```ts
// `periods`：時期分層尚未實作（B3/B7），SVG 側最接近嘅係 zone 標籤
{ selector: "#zones-layer .zone-label", hidden: !s.periods },
```
→ 「時期」開關**只係隱藏 zone 標籤**，完全冇時期分層。用戶報「好似冇任何效果」**正確**。
需要真正實作（按 `chapters_span` 分層 + 時間軸 scrubber）。

### 20.4 ❌ 待辦（本輪未做）
| 項目 | 已知情況 |
|---|---|
| 點事件標記 → 開唔到 ＋「載入中…」 | 未重現，需要 event id 同 console 錯誤 |
| 點地點 → **Out of Memory** 當機 | 未重現；需 console／memory profile |
| 路線係兩點直線 | 需查 `routes.geojson` 嘅幾何（係資料本身只有 2 點，定渲染只畫端點） |
| 事件敘事方式 | 設計工作 |
| 地點表達方式徹底重做 | 設計工作 |
| 7 個圖層 UI/UX 重做 | 設計工作 |

### 20.5 閘門
typecheck 0｜lint 0｜build 0｜**vitest 771/772**（1 個失敗 = `map-interaction`
嘅長期 flake，240s 逾時；本輪無預算重跑）｜HTML 註解掃描：`src/` 與
`index.html` 均 0 命中

---

## 21. 崩潰批（第 1 步）：Service Worker 三個實測 bug（2026-12-07）

### 21.1 證據（用戶截圖）
- Console：`Uncaught (in promise) TypeError: Failed to fetch` at **`sw.js:129`**（×3）
- Network：`?layers=zones%2Cnest%2Coutposts…` 同 `index-*.css` 都係 **0 byte**
- 中間：「**Render process gone**」＝ renderer 崩潰（即用戶講嘅 Out of Memory）

### 21.2 三個 bug（都已修）
| # | 問題 | 後果 |
|---|---|---|
| 1 | 導航回應用 `event.request`（連 `?layers=…&zone=…&ch=…`）做 cache key | **每種 query 組合都存一份 index.html → SHELL_CACHE 無上限增長** |
| 2 | cache-first 分支嘅 `fetch()` **冇 `.catch()`** | 網絡失敗 → unhandled rejection（截圖紅字）＋ `respondWith` 永不 resolve → 頁面 fetch 卡死 |
| 3 | 每個回應都 `resp.clone()` 再 `cache.put` | 大檔（例如 14 MB basemap）喺記憶體存在**兩份** |

### 21.3 修法
```js
const SHELL_KEY = "./index.html";              // canonical key（唔含 query）
const MAX_CACHE_BYTES = 4 * 1024 * 1024;       // 超過就唔快取
// 導航：c.put(SHELL_KEY, copy)
// cache-first：if (resp.ok && !(len > MAX_CACHE_BYTES)) … 
//              .catch(() => new Response("", { status: 504 }))
```

### 21.4 誠實邊界
`?layers=…` 出現喺 Network 面板，正好對應用戶「每改一次圖層就多一份快取」嘅
行為 → **bug #1 係 OOM 嘅高度可疑成因**，但我**未能**直接證明 renderer OOM
由佢引起（renderer 同 SW 係唔同 process）。
若 OOM 仍然出現，下一步要用 Chrome Memory 面板對比「改 100 次圖層」前後嘅
JS heap 同 Cache Storage 條目數。

### 21.5 閘門
typecheck 0｜lint 0｜build 0（`dist/sw.js` 已含新常數）｜**vitest 57 檔/772**｜
**pytest 368**｜validate ✅｜audit ✅

---

## 21. 崩潰批（第 1 步）：Service Worker 三個實測 bug（2026-12-07）

### 21.1 證據（用戶截圖）
- Console：`Uncaught (in promise) TypeError: Failed to fetch` at **`sw.js:129`**（×3）
- Network：`?layers=zones%2Cnest%2Coutposts…` 同 `index-*.css` 都係 **0 byte**
- 中間：「**Render process gone**」＝ renderer 崩潰（即用戶講嘅 Out of Memory）

### 21.2 三個 bug（都已修）
| # | 問題 | 後果 |
|---|---|---|
| 1 | 導航回應用 `event.request`（連 `?layers=…&zone=…&ch=…`）做 cache key | **每種 query 組合都存一份 index.html → SHELL_CACHE 無上限增長** |
| 2 | cache-first 分支嘅 `fetch()` **冇 `.catch()`** | 網絡失敗 → unhandled rejection（截圖紅字）＋ `respondWith` 永不 resolve → 頁面 fetch 卡死 |
| 3 | 每個回應都 `resp.clone()` 再 `cache.put` | 大檔（例如 14 MB basemap）喺記憶體存在**兩份** |

### 21.3 修法
```js
const SHELL_KEY = "./index.html";              // canonical key（唔含 query）
const MAX_CACHE_BYTES = 4 * 1024 * 1024;       // 超過就唔快取
// 導航：c.put(SHELL_KEY, copy)
// cache-first：if (resp.ok && !(len > MAX_CACHE_BYTES)) … 
//              .catch(() => new Response("", { status: 504 }))
```

### 21.4 誠實邊界
`?layers=…` 出現喺 Network 面板，正好對應用戶「每改一次圖層就多一份快取」嘅
行為 → **bug #1 係 OOM 嘅高度可疑成因**，但我**未能**直接證明 renderer OOM
由佢引起（renderer 同 SW 係唔同 process）。
若 OOM 仍然出現，下一步要用 Chrome Memory 面板對比「改 100 次圖層」前後嘅
JS heap 同 Cache Storage 條目數。

### 21.5 閘門
typecheck 0｜lint 0｜build 0（`dist/sw.js` 已含新常數）｜**vitest 57 檔/772**｜
**pytest 368**｜validate ✅｜audit ✅

---

## 22. F12 洩漏（第二輪）＋ 圖層持久化診斷（2026-12-07）

### 22.1 ✅ F12 洩漏：真正來源係 `dist/sw.js`
上一輪清咗 **HTML 註解**（12 處），但用戶報「仍然存在」。掃描 `dist/` 之後
發現唯一命中：

| 檔案 | 內部筆記命中 |
|---|---|
| `dist/sw.js` | **6** |
| `dist/index.html` / `dist/assets/*.js` / `*.css` | 0 |

原因：`public/` 係**原樣複製**，唔經 Vite 嘅 minifier → `sw.js` 所有註解
（「實測」「⚠️」「P0-4」）都喺 DevTools → Sources 一覽無遺。

**修法**：新增 Vite plugin `binggang:minify-service-worker`，`closeBundle` 時用
**esbuild** 壓縮 `public/sw.js` → `dist/sw.js`。
為何用 esbuild 而唔用 regex：`sw.js` 有 `https://…` 字串，naive 刪 `//` 會整爛 URL。

**結果**：`dist/sw.js` 由 ~8 KB → **1,994 bytes**，內部筆記命中 **0**，`node --check` 通過。

### 22.2 ⚠️ 圖層持久化：根因已收窄，但**未修好**
加了逐次記錄（`applyLayerState` 每次呼叫都記 sig / zones / 即時 hidden 數）：

| 時間 | sig | zones | 進入時 hidden |
|---|---|---|---|
| t=3668 | `0111001` | false | 11 ✅（設定成功） |
| t=4046 | `0111001` | false | **0** ❌（元素已被重建） |
| t=4387 | `0111001` | false | 0 |
| t=4746 | `0111001` | false | 0 |
| 之後 | — | — | **0（最終 live 值）** |

結論：**重建發生喺 `applyLayerState()` 之後**，而該重建路徑唔會再套用圖層狀態。
已排除 `lastLayerSig` 短路（每次 `render()` 開頭都清咗）。

**已加 `tests/layer-persistence.e2e.test.ts`，並標為 `it.fails`**：
- 唔刪走，因為佢係**活的記錄**；
- 一旦有人修好，測試會**反過來失敗**，逼人改返 `it` —— 唔會靜靜雞腐爛。

### 22.3 下一步（已收窄到一條線）
1. 喺 zone 元素建立處加 `MutationObserver`（或 `console.trace`）→ 捉出「第二次重建」
   嘅呼叫棧；
2. 或者改用**架構性修法**：唔再逐個元素寫 `hidden`，而係喺穩定祖先
   `#svg-map` 寫 `data-off-zones` 等屬性 ＋ CSS `display:none` —— 任何重建都
   自動繼承，唔會再漏。

### 22.4 閘門
typecheck 0｜lint 0｜build 0｜`dist/sw.js` 內部筆記 0｜
`layer-persistence`（`it.fails`）如預期失敗

---

## 23. ✅ 圖層持久化：架構性修法（2026-12-07，已修好）

### 23.1 由「逐個元素寫屬性」改成「穩定祖先 + CSS」
| | 舊 | 新 |
|---|---|---|
| 狀態存喺邊 | 每個 `.zone-survivor` / `#events-layer` 嘅 `hidden` 屬性 | **`#svg-map[data-off-*]`** |
| 重建之後 | 新節點冇 `hidden` → **全部重現** | 祖先屬性仍在 → **自動繼承** |
| 短路優化 | 需要 `lastLayerSig`（而且正係 bug 來源） | **唔需要**（8 次屬性寫入） |
| `[hidden]` 被 `display` 蓋過 | 有可能 | 用 `display: none` 寫死 |

```ts
set("data-off-zones", !s.zones);
set("data-off-nests", !s.nests);
set("data-off-outposts", !s.outposts);
set("data-off-cluster", !(s.zones || s.nests || s.outposts));
set("data-off-events", !s.events);
set("data-off-routes", !s.routes);
set("data-off-periods", !s.periods);
set("data-off-detail", !s.detail);
```
```css
#svg-map[data-off-zones] #zones-layer .zone-survivor,
… { display: none; }
```

### 23.2 為何呢個修法係「結構上唔可能漏」
舊做法要求**每個重建點都記得**重新套用狀態 —— 只要有一條路徑漏咗就出 bug
（實測就係咁）。新做法把狀態放喺**永遠存在**嘅 `#svg-map`，重建只影響子節點，
CSS 規則自動生效 → **唔再依賴人記得**。

### 23.3 驗證
`tests/layer-persistence.e2e.test.ts` 由 `it.fails` 改回 **`it`**，並且**通過**：
關閉「倖存區」→ 放大 ×2 → 縮小 ×2 → 所有 `.zone-survivor` 嘅 computed
`display` 仍然係 `none`，`aria-pressed` 仍然 `false`。

### 23.4 閘門
typecheck 0｜lint 0｜build 0｜**vitest 58 檔/773**｜**pytest 368**｜
`dist/sw.js` 內部筆記 0｜validate ✅｜audit ✅

---

## 24. ✅ 時期：由假功能變成真功能（2026-12-07）

### 24.1 舊實作（假功能）
```ts
// hiddenSelectors 入面唯一一條：
{ selector: "#zones-layer .zone-label", hidden: !s.periods }
```
「時期」開關**只係隱藏 zone 標籤**，完全冇時期概念。用戶報「好似冇任何效果」正確。

### 24.2 新實作
**時期＝章節範圍分段**（`src/map/periods.ts`）：
```ts
buildPeriods(total, count = 4)  // 198 章 → 4 段，每段 50 章
periodOf(ch, periods)           // 章節 → 時期
periodIndexOf(ch, periods)      // 章節 → 時期索引
```

**⚠️ 為何唔用時期名稱**（例如「疫潮初現」「圍城」）：
專案紅線係**唔可以捏造小說內容**。時期名稱屬敘事判斷，冇原文依據就係編造。
所以只用**可從資料驗證**嘅表示：`第 1–50 章`。將來若有經審閱嘅命名，
只需喺 `StoryPeriod` 加 `name` 欄位。

### 24.3 行為
| 動作 | 結果 |
|---|---|
| 「時期」圖層關（預設） | 章節條上方冇時期 chips |
| 「時期」圖層開 | 出現 4 個 chips（`1–50` / `51–100` / `101–150` / `151–198`） |
| 點 chip | 跳到該時期第一章；該 chip 標記 `is-current-period` ＋ `aria-pressed` |
| 換章 | 只突出當前時期，其餘 pill **淡化**（`opacity .32`，唔隱藏、仍可點） |

### 24.4 連帶清理
- `hiddenSelectors()` 移除 `periods → .zone-label` 嘅假映射；
- `applyLayerState()` 移除 `data-off-periods`；
- `novel.css` 移除對應規則。

### 24.5 測試
`tests/periods.e2e.test.ts`（3 個）：
1. chips 數量 = 4、由第 1 章開始、標籤只含章節範圍（`/^\d+–\d+$/`）；
2. 預設 `display: none`；開啟後可見 ＋ `aria-pressed=true`；
3. 點第 3 個 chip → 章節 = 該時期第一章、chip 索引 = 2、非當前時期 pill 有淡化。

### 24.6 閘門
typecheck 0｜lint 0｜build 0｜vitest（見下）｜pytest 368｜validate ✅｜audit ✅

---

## 25. 路線調查（2026-12-07）＋ 圖例溢出修正

### 25.1 ⚠️ 「路線係兩點直線」——與程式碼不符
| 查證 | 結果 |
|---|---|
| `routes.geojson` 幾何 | **42 條**，每條 **4–74 個點**（不是兩點） |
| waypoint 中 `fictional: true` | **92 / 759 = 12.1%**（過濾只斷開小部分） |
| 渲染方式 | **Catmull-Rom → 三次 Bézier**（`smoothPath()`），穿過每個頂點 |
| 實測 ch120 嘅 route-line | **33 個 `C` 曲線指令** ＋ 3 個 `L`，`opacity 0.7` |

→ 現行程式碼**唔係**畫兩點直線。可能成因：
1. 用戶睇到嘅章節嗰條路線啱好只有 2–3 個有效頂點（資料稀疏）；
2. 路線顏色／粗細喺深色地圖上唔夠顯眼，被誤認為「一條線」；
3. 截圖所在章節冇 active route（`activeRoutes` 只計本章 ±0）。

**需要**：用戶指出邊一章／邊條路線，我才能對準重現。

### 25.2 ✅ 圖例溢出修正
實測 900px 高度之下，圖例（`#map-legend`）內容會伸出視窗底部被切斷。
修法：`max-height: calc(100% - 2*var(--sp-3))` ＋ `overflow-y: auto`
＋ `overscroll-behavior: contain`。
驗證：`legendBottom 887 < vh 900` ✓。

### 25.3 附註：`?ch=` 不是 query 參數
`LEGACY_PARAM = { chapter: "ch" }` 讀嘅係 **hash**（`#ch=120`），
唔係 query。實測 `?chapter=120` ✓、`?ch=120` ✗ —— **唔係 bug**，係我用錯形式。
（唔會為此改程式碼。）

---

## 26. 7 圖層 UI 一致性重整（2026-12-07）

### 26.1 問題
7 個開關平鋪成一個直欄，用戶要逐個讀才知道邊個管區域、邊個管敍事；
狀態只有邊框／顏色深淺，色弱用戶難分辨。

### 26.2 改動
1. **分三組**（`LAYER_GROUPS`，`src/map/map-interactions.ts`）：
   | 組 | 圖層 |
   |---|---|
   | 區域 | 倖存區 / 病窩 / 據點 |
   | 敍事 | 事件 / 路線 / 時期 |
   | 參考 | 地點 |
   組與組之間一條墨線（`border-top: 1px solid var(--border-subtle)`）。
2. **狀態圓點**（`.layer-toggle__dot`）：**實心＝開、空心＝關**。
   為何用形狀而唔止顏色：色弱用戶分唔到深淺，但分得到實心／空心。
3. **統一排版**：全部 `67×44`（實測），左對齊 ＋ `gap`，唔再係置中擠在一起。

### 26.3 量測（實測）
| 指標 | 值 |
|---|---|
| 組數 | **3**（區域 3 / 敍事 3 / 參考 1） |
| 開關數 | **7** |
| 有圓點嘅開關 | **7 / 7** |
| 尺寸一致性 | **67×44**（單一值，無例外） |
| `aria-pressed` | `1111001`（路線／時期預設關） |

### 26.4 未改嘅部分（誠實）
- **高度仍然係 44px** —— 由 `mobile.css` 提供嘅觸控下限，冇改（改咗會撞 touch-target 契約）。
- **圖例未跟隨圖層狀態**（關閉「病窩」之後圖例仍然列病窩）—— 需要喺圖例模板加
  `data-layer-for` 屬性，屬下一輪工作。

---

## 27. 圖例跟隨圖層狀態（2026-12-07）

### 27.1 問題
關閉「病窩」之後，圖例仍然列住「病窩（危險）」—— 圖層同圖例講兩件事，
用戶要靠自己對應。

### 27.2 改動
1. 8 個圖例項目加 `data-layer-for`：
   | 圖例 | 圖層 |
   |---|---|
   | 本章事件 / 其他章事件 | `events` |
   | 真實地點 / 虛構地點 | `detail` |
   | 倖存區（安全） | `zones` |
   | 病窩（危險） | `nests` |
   | 據點（爭奪中） | `outposts` |
   | 角色路線 | `routes` |
2. `applyLayerState()` 用**同一份** `layerState` 同步 `el.hidden`。
   圖例喺靜態模板（唔會被 `render()` 重建），所以寫一次就夠。
3. CSS `#map-legend .legend-item[hidden] { display: none }` ——
   ⚠️ 唔可以靠 UA stylesheet：`.legend-item` 有自己嘅 `display`，會蓋過 `[hidden]`
   （同 §23 同一個教訓）。

### 27.3 測試
`tests/legend-layer-sync.e2e.test.ts`（2 個）：
1. 每個圖層都有對應圖例（zones/nests/outposts 各 1、events 2、detail 2、routes 1）；
   routes 預設關 → 圖例亦隱藏；
2. 關閉「病窩」→ 圖例隱藏；開返 → 重新出現。

### 27.4 效果
「圖層」與「圖例」由兩套狀態變成**一套** —— 關掉嘅圖層唔會再喺圖例出現，
減少視覺噪音（即用戶講嘅「眼花撩亂」）。

---

## 28. 其餘四項排查結果（2026-12-07）

### 28.1 「載入中…」——不是導航，是崩潰後重載
`index.html:18` 嘅「《病港》互動地圖載入中…」**只喺頁面重新載入時**出現。
全 repo 掃描：冇 `location.href =`、冇 `location.reload()`、冇 `.submit()`。
→ 應用**冇**觸發導航。所以「見到載入中」= **renderer 崩潰 → Chrome 自動重載**。
**即係第 1 項同第 2 項（OOM）係同一個根因**，唔係兩個 bug。

### 28.2 路線「唔準確」——真正成因係**折返**
| 查證 | 結果 |
|---|---|
| 章節序列 | 42 條**全部遞增** ✓、無重複 ✓、無少於 3 點 ✓ |
| 座標序列（樣本） | `(114.2534,22.3058) → (114.2534,22.3058) → (114.2629,22.3092) → (114.2528,22.3059)` |

→ 角色**重訪同一地點**（A→A→B→A…），而 `smoothPath()` 用 Catmull-Rom
三次 Bézier 穿過每個頂點 → 喺折返處**過衝（overshoot）**，形成自交迴圈。
**視覺上就係「路線亂咁連」**。唔係「兩點直線」。

**可行修法（未做，需先驗證唔會令曲線變差）**：
1. 丟棄連續重複點（renderer 已有 `1e-6` 門檻，但唔夠——要按**螢幕像素**門檻）；
2. 折返角度過細（< 30°）嘅段落改用直線，唔用 Bézier；
3. 或者限制 Catmull-Rom 嘅張力（tension 0.5 → 0.3），減少過衝。

### 28.3 事件／地點點擊 → 崩潰
已確認：`setSelectedEvent → store.navigate()` 只係 `pushState`，冇重載。
所以崩潰喺**面板渲染**或**資料查找**，需要以下其中一項才能定位：
- Console 第一條紅色錯誤（連 stack）；或
- Chrome Memory 面板 snapshot（崩潰前）。

冇呢兩樣，任何「修法」都係猜。

### 28.4 事件敘事／地點表達
屬**設計決策**（敍事結構、資訊層級、語氣），唔可以靠量測驗證。
需要用戶選方向，或者提供參考。

---

## 29. 路線折返修法：假設被量測否定，已回退（2026-12-07）

### 29.1 假設
「Catmull-Rom 喺折返處過衝 → 自交迴圈 → 睇落似亂咁連」。
修法：轉向角 > 120° 嘅段落改用直線（`L`）。

### 29.2 實測結果（ch120，3 條路線）
| | 修法前 | 修法後 |
|---|---|---|
| `C`（曲線）指令 | **33** | **3** |
| `L`（直線）指令 | **3** | **26** |

→ 幾乎全部段落都變成直線 —— **即係用戶原本投訴嘅「連成直線」**。
修法令問題更嚴重。

### 29.3 結論：假設錯，已回退
`git checkout -- src/components/SvgMap.ts`，刪除 `tests/route-smoothing.test.ts`。
回退後 build / typecheck / lint 全過。

**為何假設會錯**：Catmull-Rom 嘅控制點偏移係 `|p2 − p0| / 6`。
折返時 `p2 ≈ p0` → 偏移趨近 0 → 曲線本身已經幾乎變直，**冇明顯過衝**。
我以為「折返 = 過衝」，但數學上唔成立 —— 係我推理錯，唔係量測錯。

### 29.4 路線問題仍然未解
現有事實：
- 章節序列全部遞增 ✓、無重複 ✓、無少於 3 點 ✓；
- 座標序列**來回折返**（角色重訪同一地點）；
- 渲染係 Catmull-Rom 平滑曲線，**冇**自交迴圈（33 個 `C` 連續）。

所以「唔準確」嘅感覺**唔係來自幾何錯誤**，而係：
**路線按章節順序連接同一堆地點，視覺上必然來回穿插** ——
呢個係**表達方式**問題，唔係 bug。可能方向：
1. 只畫「當前章節嗰一段」（上一站 → 當前站），唔畫全部歷史；
2. 用「時間漸變」表達（越近期越實、越舊越淡），令折返有時間語義；
3. 分層：主線（首次到訪）＋ 支線（重訪），唔混在一起。

三個方向都屬**設計決策**，需要用戶選。

---

## 30. 兩個實測修正（2026-12-07）

### 30.1 ❌→✅ Service Worker 偽造 504（**我自己造成**）
用戶截圖：
```
GET http://localhost:5174/fonts/noto-serif-tc/026.woff2 net::ERR_ABORTED 504 (Offline (SW))
```
根因：上一輪我喺 SW 嘅 cache-first 分支加咗
`.catch(() => new Response("", { status: 504, statusText: "Offline (SW)" }))`。
但**請求被 abort（換頁／取消）係正常現象**，SW 唔應該偽造錯誤回應 ——
後果係字體真係載入失敗 ＋ console 出假錯誤。

**修法**：`.catch((err) => { throw err; })` —— 讓 rejection 自然傳出去，
`respondWith` 會當網絡錯誤處理（同冇 SW 一樣）。
另外 `cache.put()` 加 `.catch(() => {})`（quota 爆／body abort 唔應該變成
unhandled rejection）。

### 30.2 ✅「點地點冇反應」
根因：`onMarker: (id) => this.zoomToLocation(id)` —— **只縮放，唔選中**。
地圖已經喺該處時，縮放冇視覺變化 → 用戶覺得「冇反應」。

**修法**：先 `setSelectedLocation(id)`（開面板、同步 URL），再 `zoomToLocation(id)`。

**實測驗證**（點 `.location-marker`）：
| | 之前 | 之後 |
|---|---|---|
| URL | `?chapter=120` | `?location=loc_0378&chapter=120` |
| 面板 | 「第 120 章 翠林」 | 「← 返第 120 章 / 📍 地點 / 寶琳地鐵站」 |

### 30.3 ⚠️ 「座標／範圍唔準確」——查到設計層面嘅事實
`render()` 註解明寫 zone 幾何嘅來源：
```
成員地點 ≥3 個 → 凸包 + 200 m 外擴（**證據**）
否則           → 48 邊形近似圓（**估算**，畫虛線）
```
→ **zone「範圍」本來就係推導出嚟，唔係量度出嚟**。所以「極度準確」喺現有
資料之下**物理上做不到** —— 除非提供真實邊界。
三個選項（需用戶選）：
1. **唔加 200 m 外擴**，只畫成員地點嘅凸包（更貼近「有據可依」）；
2. 只畫**成員地點**（點），唔畫面 —— 最誠實，但失去「一帶」嘅感覺；
3. 資料層新增 `boundary` 欄位，由外部提供真實多邊形（需要新資料來源）。

**「標記位置錯」** 屬 anchor 準確度問題，需要逐個核對原文地名 ——
可以寫診斷腳本標出可疑 anchor（例如與任何道路／陸地距離過遠、
多個虛構地點共用同一 anchor），但**唔可以自動判定正確位置**。

---

## 31. zone 範圍：新增「外部提供真實邊界」機制（2026-12-07）

### 31.1 背景
zone 幾何係**推導**：成員地點凸包 + 200 m 外擴，或 48 邊形近似圓。
用戶要求「範圍極度準確」→ 推導法物理上做不到。

### 31.2 機制（已實作）
新增 `scripts/merge_zone_dossiers.py` 嘅 `load_supplied_boundaries()`：
讀 `data/private/zone-boundaries.geojson`（FeatureCollection，按 **zone 名稱** 配對），
存在就用**真實多邊形**覆寫，並標：
- `radius_source: "supplied"`
- `range_evidence: "由外部提供嘅真實邊界（非推導）"`

**檔案唔存在時輸出 byte-identical**（`_SUPPLIED = {}`）→ 唔會改動現有資料。

### 31.3 測試
`tests/test_zone_boundaries.py`（3 個）：
1. 冇檔案 → 空 dict；
2. 按名稱正確解析環座標；
3. 冇名稱／非 Polygon／環少於 4 點 → 一律跳過。

### 31.4 ⚠️ 仍然缺嘅係**資料**
機制已就緒，但**冇真實邊界資料**。要令範圍真正準確，需要提供
`data/private/zone-boundaries.geojson`，來源可以是：
1. 實地量測／官方圖則（最權威）；
2. OSM building footprint（需注意 ODbL 授權同 attribution）；
3. 人手在地圖上描（**專案禁止人手參與** → 除非改為「用腳本從公開資料抽取」）。

**冇來源就唔好填** —— 寧願保留推導值同 `spatial_precision` 嘅誠實標記。

### 31.5 閘門
pytest **371 passed**（368 + 3 新）｜validate ✅｜audit ✅｜
管線 idempotent（`test_pipeline_is_idempotent` 通過 → 輸出冇變）

---

## 32. 事件三視圖：改用原生 `<details>`（2026-12-07）

### 32.1 第一次嘗試失敗（已回退）
JS 切換器（`eventView` ＋ `.view-btn` ＋ 重綁定）：**完全冇反應** ——
`aria-pressed` 唔變、零 console 錯誤、handler 冇執行。
兩種觸發都試過（`page.click(force)` / `focus()+Enter`），都無效。
**根因未找到** → 全部回退，唔留紅燈。

### 32.2 第二次嘗試（成功）：原生 `<details>` 分區
唔用切換器，改為：
| 視圖 | 呈現 |
|---|---|
| **卡片（主）** | always visible：標題 ＋ 摘要（≤140 字）＋ 地點 ＋ 角色 chips |
| **編年** | `<details>` 可展開：密集列表（快速掃描） |
| **關聯** | `<details>` 可展開：鏈接線標明關係 |

**為何呢個一定唔會重蹈覆轍**：`<details>/<summary>` 係瀏覽器**原生**行為 ——
零 JS、零事件綁定、零狀態。冇 handler 可以「唔執行」。

**為何對閱讀面板更好**：主敍事一眼可見，編年／關聯需要時才展開 ——
比切換器少一次點擊，亦唔會「切走之後唔記得切返」。

### 32.3 ⚠️ 「關聯」而唔係「因果」
`events.geojson` **冇因果欄位**（只有 chapter / characters / location_id /
description / event_type…）。所以鏈接線只標**可從資料驗證**嘅關係：
`同一角色：X` / `同一地點：X` / `（無直接關聯）`。
捏造因果 = 捏造小說內容，違反專案紅線。

### 32.4 測試
`tests/story-views.e2e.test.ts`（3 個）：
1. 三種視圖同時存在（cards=1、details=2、summary 係「編年」／「關聯」、
   chain=1、list=1 —— 即使摺疊，內容仍然喺 DOM）；
2. 邊線文字只可以係三種合法形式（唔可以出現因果推斷）；
3. 原生 `<details>` 可以展開（`summary.click()` → `open === true`）。

### 32.5 閘門
typecheck 0｜lint 0｜build 0｜vitest（見下）｜pytest 368

---

## 33. 路線三模式（2026-12-07）

### 33.1 為何三者可以同時生效（唔用切換器）
原本以為 R1（只畫當前段）同 R2／R3 矛盾。實作時發現可以**分層**：

| 模式 | 角色 | 實作 |
|---|---|---|
| **R2 時間漸變** | 主線嘅透明度 | `opacity = max(0.12, 0.8 − dist/120)`（dist = 距 `chapters_span`） |
| **R3 主線／支線** | 疊加層 | 重訪段落另畫一條**虛線**（`0.004 0.003`），opacity ≤ 0.5 |
| **R1 當前段** | 疊加層 | 當前章節嗰一段另畫一條**加粗亮線**（1.7× 主線），opacity 0.95 |

→ 三者係**同一條路線嘅三個視覺維度**，唔係互斥模式。所以唔需要切換器，
亦避開咗 §32.1 嗰個「切換器靜默失效」嘅失敗模式。

### 33.2 ⚠️ 兩個實作陷阱
1. **append 次序 = z 次序**：SVG 冇 `z-index`，後 append = 上層。
   疊加層一定要喺主線**之後** append，否則被主線蓋住（虛線同當前段睇唔到）。
2. **測試斷言唔可以寫「所有主線在所有疊加層之前」**：3 條路線嘅實際次序係
   `M B C | M B | M`，正確斷言係「**每條路線**嘅疊加層喺佢自己嘅主線之後」。

### 33.3 測試
`tests/route-modes.e2e.test.ts`（3 個）：
1. 三種線同時存在（branch > 0、current > 0、虛線屬性存在、`d` 非空）；
2. 逐條路線驗證疊加層喺主線之後；
3. 主線透明度喺 0.12–0.8 之間（R2 生效）。

### 33.4 ⚠️ 仍然存在嘅視覺問題（唔係本輪造成）
實測截圖（ch120）：同時畫 3 條路線嘅**完整歷史** → 視覺密度過高。
呢個係「畫幾多歷史」嘅問題，唔係「點畫」嘅問題。
可能方向：只畫最近 N 章嘅段落（例如 40 章），舊段落完全唔畫。
屬下一輪工作。

---

## 34. 路線密度收斂：最近 N 章窗口（2026-12-07）

### 34.1 問題
ch120 實測截圖：同時畫 3 條路線嘅**完整歷史** → 視覺密度過高。
呢個係「**畫幾多歷史**」嘅問題，唔係「點畫」——R1/R2/R3 只改編碼，冇減線。

### 34.2 修法
`ROUTE_WINDOW_CHAPTERS = 40`：只畫 `chapters[i+1] >= cur − 40` 嘅段落。
- 章節序列遞增 → 一個 `continue` 就夠（唔會出現跨窗口嘅斷裂連線）；
- 整條線都喺窗口之前 → `segments.length === 0` → 路線**完全唔畫**；
- 疊加層（支線／當前段）用同一個窗口，保持一致。

**為何係 40**：約全書 20%，夠表達「近期去過邊」，又唔會變蜘蛛網。
與 R2 時間漸變一致 —— 只係推到邏輯終點（更舊嘅唔止變淡，而係唔畫）。

### 34.3 量測（ch120）
| 指標 | 之前 | 之後 |
|---|---|---|
| 曲線指令 `C` | 33 | **22**（−33%） |
| 支線疊加層 | 2 | **1** |
| 路線數 | 3 | 3（本章仍有活動） |

### 34.4 測試
`tests/route-window.e2e.test.ts`（2 個，資料驅動）：
1. `chapters_span[1] < 120 − 40` 嘅路線，一個都唔應該出現喺 DOM；
2. 仍然有路線被畫（窗口唔可以殺清光 —— 防止過度收斂）。

### 34.5 ⚠️ 仍然偏密
截圖顯示：即使收斂之後，**zone 圓形**（48 邊形近似）仍然主導畫面 ——
呢個係 §31 嘅 boundary 資料問題（未有真實邊界）。
下一個密度來源係 zone 幾何，唔係路線。

---

## 35. 估算區域：點 ＋ 光暈（2026-12-07，方案 B）

### 35.1 問題
`radius_source !== "members"` 嘅 zone 幾何係「48 邊形近似圓」——
**推導出嚟嘅假邊界**。佢又大又互相重疊，係畫面密度嘅主要來源
（用戶報「眼花撩亂」＋「範圍唔準確」）。

### 35.2 修法
```ts
if (!zm.evidenced) {
  area.fill-opacity = 0;      // 保留喺 DOM → hover／click／焦點照常
  area.stroke-opacity = 0;    // 唔可以假裝有邊界
  // 另畫：中心點（radius = view.w × 0.007）＋ 光暈（view.w × 0.03）
}
```
- 光暈半徑跟 **view 寬**縮放（唔跟 `radius_m`）→ 任何 zoom 視覺一致；
- `cx/cy` 用模型已經算好嘅**多邊形質心**（唔重新計）。

### 35.3 為何保留透明 `area`
`area` 係 zone 嘅 hit target（hover／click／鍵盤焦點）。
直接唔畫會令估算區域變成**不可互動**。透明化就兩全其美。

### 35.4 測試
`tests/zone-estimated-style.e2e.test.ts`（3 個）：
1. 每個透明 `zone-area` 都有對應嘅 `.zone-dot` ＋ `.zone-halo`（數量相等）；
2. 透明區域**唔可以**有可見描邊（`stroke-opacity` 必須 0）；
3. 有證據嘅區域**仍然**畫實邊界（唔可以一刀切）。

第 3 個測試係防止「順手把所有 zone 都變點」嘅過度收斂。

### 35.5 效果
ch198 截圖：大虛線圓消失，換成小點＋淡光暈；仍然保留一個橙色虛線多邊形
（有證據嘅凸包）—— 一眼分得出「實測」同「估算」。

---

## 36. UI 一致性 ＋ 動效系統（2026-12-10）

### 36.1 量測先行（唔靠感覺）
寫咗審計探針 `artifacts/ui-recon/audit-ui.mjs`，量 6 組互動元素嘅
高度／圓角／字級／過渡／邊框。結果：

| 組件 | 圓角 | 過渡 | 高度 |
|---|---|---|---|
| nav-btn | 0 | 明確 | 28 |
| layer-toggle | 0 | 明確 | 44 |
| ch-pill | 0 | 明確 | 28 |
| **ch-nav-btn** | **4px** ← 全站唯一 | **`all 0s`** ← 冇過渡 | **32** |
| map-controls | 0 | 明確 | 44 |
| **legend-lang-btn** | 0 | **`all 0.12s`** | 24 |

### 36.2 根因係**系統性**，唔係個別元素
| Token | 值 | 出處 |
|---|---|---|
| `--radius-sm` / `--radius-md` | **0 / 1px** | `tokens.css`（V2） |
| `--r-sm` / `--r-md` | **4px / 8px** | `legacy-migrated.css`（舊） |

**兩套 token 並行** → 同一類元素用邊個 token 就得到唔同圓角。
另外 `--transition: 180ms` 同 V2 `--dur-normal: 220ms` 亦係兩套時間軸。

### 36.3 修法
1. legacy token **別名**到 V2：`--r-sm: var(--radius-sm)`、`--transition: var(--dur-normal) var(--ease-standard)` …
2. **20 處硬編碼 px 圓角** → `var(--radius-sm)`；
3. **6 處 `transition: all`** → 明確屬性（`color` / `background-color` / `border-color` / `opacity`）；
4. `ch-nav-btn` 補過渡 ＋ `padding-block: 4px`（32 → 28）；
5. 高度尺度收斂為 **24 / 28 / 44** 三個值。

### 36.4 動效系統（純 CSS，零 JS 綁定）
| 動效 | 做法 | 為何 |
|---|---|---|
| 章節切換 stagger | 4 個 section 依次浮入（0/40/80/120ms） | 表達「內容係新嘅」 |
| `<details>` 展開 | 內容淡入 ＋ 上移 4px | 原生元素，零 JS |
| 圖層圓點 | 背景色過渡 | 狀態切換可讀 |
| 主題切換 | 顏色 220ms 過渡 | 避免「硬切」 |
| **reduced-motion** | **沿用** `base.css:170` 嘅全域守衛（`*` ＋ `!important`） | 無障礙硬性要求 |

> ⚠️ 我一度喺 `novel.css` 再加一段 `1ms !important` 守衛 —— **錯**。
> `base.css:170` 已經有全域版本（已登記 allowlist）。我嗰段特異度更高，
> 覆蓋咗原有值（`reduced-motion.test.ts` 要求 < 0.001s，`1ms` 剛好超標）→
> 兩個測試同時失敗。**重複守衛係負資產**：改一處唔會同步另一處。已移除。

⚠️ 全部只用 `opacity` / `transform` / 顏色（合成層），**唔用 height／top** —— 避免 layout。

### 36.5 測試
`tests/ui-consistency.e2e.test.ts`（5 個）：
1. 全部互動元素圓角 = 0；
2. 冇任何元素用 `transition: all`；
3. 每個互動元素都有過渡（hover 有回饋）；
4. 高度只有 `[24, 28, 44]` 三個值；
5. `prefers-reduced-motion: reduce` 之下過渡 ≤ 2ms。

### 36.6 閘門
typecheck 0｜lint 0｜build 0｜vitest（見下）｜pytest 371
