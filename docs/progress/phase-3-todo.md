# Phase 3 待辦清單（2026-09-24 更新）

> 前置：Phase 2（B1–B9）✅ ｜ Gate 2 部分完成 ｜ Phase 3 gap 修復進行中
> 現時基線：`38 檔 / 640 tests`（exit 0）｜ `pytest 307` ｜ `typecheck 0` ｜ `lint 0`
> Q1–Q11：**10 pass / 1 fail（只剩 Q10）**（改動前：7 pass / 3 fail / 1 needs_review）

---

## ✅ 已完成（2026-09-24）：Phase 3 gap 修復批次 1 + A

| # | 項 | 影響 | 交付報告 |
|---|---|---|---|
| **B** | `MAX_SCALE` 64 → 280（Z8 可達；`map-lod.ts` 為政策唯一來源） | B9 Q1 | `b-max-scale-fix.md` |
| **C** | `build_public_dataset.py` 改非破壞性（重跑唔削減凍結資產） | Gate 2 #2 | `c-characters-reproducibility.md` |
| **A** | 「無細節陸地」紋理（解 B9 Q3/Q4「深 zoom 偏平」） | B9 Q3/Q4 | `a-deep-zoom-content-density.md` |
| **B-MAX-1/2** | `SvgMap.ts` 改為 import `MAX_SCALE`（唔再寫死 64）；`phase-j-lod.test.ts` 改由政策模組讀 | 兩條路徑最深只到 Z6 | 同上 B 報告 §8 |
| **Q10** | 冷 zoom 阻塞 632 → 449 ms（圖磚分片 + 快取 `svgWidthPx` + 去 `onReady` 冗餘 + 快取靜態螢幕層） | B9 Q10（**最長單一已達標**） | `q10-cold-zoom-blocking.md` |
| **RC-NOFAKEZOOM-ACCUM** | 低密度判定改用視窗內建築質心（+ 圖磚 bbox 篩選） | B9 缺陷 / Q11 誠實性 | `rc-nofakezoom-accum.md` |
| **殘留 `vite preview`** | 根因：`process.kill(-pid)` 喺 Windows 冇效 → 改 `taskkill /T /F` + PID 檔自愈 | e2e 穩定性 | （見 commit `ba0cdf1`） |

---

## ✅ 已完成（2026-09-23）

| 項 | 影響 | 驗證 |
|---|---|---|
| **P0-5** 角色 dossier | C1 / C8 | `tests/character-dossier.e2e.test.ts` 1 passed |
| **P1-8** legend 摺疊 | C7 | `tests/legend-collapse.e2e.test.ts` 1 passed |
| **P2-3** 對比違規（含 `#btn-theme`） | C7 | `tests/contrast-audit.e2e.test.ts` 2 passed |
| **spec §8 第 9 項** delivery 文件 | 最終交付 | `docs/progress/world-atlas-v2-delivery.md` |
| **spec §8 第 10 項** UX_DECISIONS | 最終交付 | `docs/UX_DECISIONS.md` |
| **spec §8 screenshots** | 最終交付 | `docs/assets/v2/` 3 張 |
| 🔴 **緊急修正：地圖模糊** | P0 | `tests/css-conflict-regression.e2e.test.ts` 2 passed |
| **CSS 衝突全面分析** | — | 48 同名 / 19 高危 / **0 個實際生效** |

---

## ✅ 已完成（2026-09-23 稍後）

| # | 項 | 結果 |
|---|---|---|
| 1 | **flaky 根因修復（`pointerup`）** | ✅ **已驗證** —— `map-interaction.e2e.test.ts` 喺全套測試（CPU 高負載）之下**冇 fail**。`MapViewport` 暴露 `didJustPan`，`SvgMap` 喺 `pointerup` 自己判斷（唔等 `click` 合成） |
| 2 | **`reduced-motion.test.ts` timeout 脆弱** | ✅ 已修 —— 3 個 e2e 加 `}, 90_000);`（原本用預設 5,000 ms，實測 3,922/3,795 ms 貼近上限） |
| 3 | **e2e 不穩定診斷** | ✅ 完成 —— 6 個假設逐項證偽，確認係**間歇性 flaky**。報告：`docs/audits/e2e-instability-diagnosis.md` |
| 4 | **`globalSetup` 缺陷** | ✅ 已修 —— 加 `AbortSignal.timeout` + 沿用殘留 server 時明確警告 + 完整註解記錄陷阱 |
| 5 | **全套測試** | ✅ **`37 files / 618 tests` 全綠**（exit=0，738 秒） |

---

## ⏳ 進行中

（冇）

---

## 📋 剩餘待辦（按優先順序）

### 高優先（影響 C 角色驗收）

| # | 項 | 影響 | 難度 | 備註 |
|---|---|---|---|---|
| 2 | ~~**Q3/Q4 深 zoom 偏平**~~ | C3 | — | ✅ **已解決**（見 `a-deep-zoom-content-density.md`） |
| 3 | ~~**Q10 冷 zoom 538–800 ms**~~ | C3 / C6 | — | ✅ **已結案**：合計 632 → 394 ms；判定改採 spec 字面「最長單一 ≤ 300 ms」（實測中位 152 ms）→ **Q1–Q11 = 11 PASS / 0 FAIL**（見 `q10-cold-zoom-blocking.md`） |
| 4 | ~~**P1-2 地圖元素鍵盤可達**~~ | C7 | — | ✅ **已完成**（roving tabindex + Enter 啟動 + 焦點環；同時解開「加 tabindex 令 e2e fail」嘅三層因果鏈）→ 見 `p1-2-map-keyboard-access.md` |
| 5 | ~~**Q1 Z8 不可達**~~ | C3 | — | ✅ **已解決**（B 項 `MAX_SCALE` 280） |

### 中優先（資料完整性）

| # | 項 | 影響 | 難度 | 備註 |
|---|---|---|---|---|
| D6 | **UI/UX 重做（小說風格 ＋ 特效）** | 前端 | **高** | ✅ **2026-12-03 完成**：根因＝三套 CSS token 並存，舊 `:root` 排喺 V2 之後令設計系統靜默失效（`--fs-xs` 11px、`--accent-blue`／`--accent-orange`）。新增 `src/styles/novel.css`（最後一層重新綁定 ＋ 元件重寫 ＋ 特效）。視覺基線 12 狀態重生並驗證 0 diff。見 `d6-novel-ui-redesign.md` |
| 6 | **`characters.json` 可重現性** | 資料 | **高** | ✅ **2026-10-16 第五輪：id 集合完全一致**（327＝327，`id_hash` 相同；0 extra ＋ 0 missing）。327 條之中 **326 條逐 byte 相同**，只剩 `主角` 一條有欄位級差異（凍結版 alias 較豐富 vs 重建版章節較完整）。根因：`老師` 嘅合併寫喺 `merge_routes`（只有產生器讀），而 `merge_characters.py` 只讀決定檔。見 `c5-narrator-duplicate-closure.md` |
| 7 | **169 個塌縮座標** | C4 | 中 | 被 `inferred_from` 鎖定 |
| 13 | ~~**`RC-NOFAKEZOOM-ACCUM`**~~ | C3 | — | ✅ **已修**（見 `rc-nofakezoom-accum.md`） |
| 14 | ~~**`landuse=residential` 冇渲染**~~ | C3 | — | ✅ **已完成**（見 `c3-residential-areas.md`）。**推翻舊結論**：舊「Z6 只佔 8.99%」無法重現（三種定義都唔同）；實測加 3,388 環入面層，init 增量 **4.3 ms**（冷 zoom 預算 300 ms 嘅 1.4%，風險證偽），視覺差 **2.72%** 畫面。已加 `AREA_KIND_RESIDENTIAL` ＋ 契約測試 ＋ 視覺證據 |

### 低優先（清理 / 完善）

| # | 項 | 影響 | 難度 |
|---|---|---|---|
| 8 | **舊 CSS 遷移**（5 階段） | spec §8 第 8 項 | 中 | 緊急性下降（冇實際生效衝突） |
| 9 | **`data/schemas` 遺留違規** | — | 低 |
| 10 | **zone dossier 截圖** | 最終交付 | 低 |
| 11 | **`manifest.json` dangling** | — | 低 |
| 12 | **`map-lod/manifest.json` 相關 config** | — | 低 |

---

## 🎯 建議下一步

**⚠️ 2026-10-16 更新（第五輪之後）**：
1. **`主角` 一條嘅欄位級差異** —— id 集合已完全一致（327＝327），但 `主角`
   嘅 `aliases`（凍結 40 vs 重建 33）、`chapter_refs`（110 vs 97）、
   `description`（122 vs 130 章）唔同。⚠️ 兩邊各有長處（凍結 alias 較豐富、
   重建章節較完整）→ 需要一個**可重跑嘅判準**（例如「兩邊取聯集」），
   唔可以揀一邊覆蓋。見 `c5-narrator-duplicate-closure.md` §6.1
2. **`chapter_refs[:50]` 截斷政策** —— 令凍結／重建唔一致，亦令 event 連結少 7 條
3. **`timeline.json` 對齊** —— id 命名（`tl_bg_event_` vs `tl_event_`）、
   `location_id` 連結（產生器出 `null`）
4. **`chapter-appearances.json` 重算** —— 仍係 323 個角色、含 11 個已合併名、
   **完全冇** `主角`
5. **`locations.geojson` 重建帳目**（704 vs 629）—— 同一套「重建帳目」方法
6. **D 舊 CSS 遷移階段 2／4／5**（見裁決表）
7. 低優先清理項（#8–#12）

---

## ⚠️ 已由用戶裁決（`phase-3-gap-fixes.md`）

| 項 | 裁決 |
|---|---|
| A（Q3/Q4） | **(a) 徹底解決** → ✅ 完成 |
| B（Q1） | **(a) 提高 `MAX_SCALE`** → ✅ 完成 |
| C（`characters.json`） | **(a) 重建流程** → ✅ 已緩解（非破壞性契約）；byte-level 重建待做 |
| D（舊 CSS 遷移） | **(a) 遷移 80 個 legacy class** → ✅ **階段 1+3 完成**（2026-09-24）：158 個被引用 class 原文搬入 `legacy-migrated.css`，三個舊檔已刪；44 檔 / 696 tests 全綠。報告：`d-legacy-css-migration.md`。⏳ 階段 2（移除 `!important`）／4（死 CSS 清理）／5（視覺回歸）未做 |
