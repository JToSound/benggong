# C 項第五輪：敘事者重複記錄閉合（殘餘 0＋1 → **0＋0**，id 集合完全一致）

> 接 `c4-bird-beak-merge-closure.md`（第四輪）。全部驗證程式化、可重跑；**零人手參與**。
> 日期：2026-10-16。

---

## 0. 一句話總結

第四輪留低「0 extra ＋ 1 missing」，並斷定 `老師` 係「真輸入 skew」。**本輪推翻呢個結論。**

> ⚠️ `老師` 唔係輸入 skew —— 係**合併寫錯咗個檔**。

`老師 → 主角` 嘅合併寫喺 `manual-resolutions.json` 嘅 `merge_routes`（只有**產生器**讀），
但更新**凍結檔**嘅 `merge_characters.py` **只讀 `character-merge-decisions.json`**
→ 所以凍結檔永遠合併唔到 `老師`。

搬到決定檔之後：

| | 之前 | 之後 |
|---|---|---|
| 凍結 `characters.json` | 330 | **327** |
| 重建（已合併） | 327 | **327** |
| `id_sets_equal` | False | **True** ✅ |
| extra / missing | 0 / 1 | **0 / 0** |
| 逐 byte 相同嘅記錄 | 326 / 329 | **326 / 327** |

**C 項核心目標（id 集合可由輸入重建）達成。**

---

## 1. 根因（可重跑證實）

### 1.1 三個呼叫者、兩份真相

```
manual-resolutions.json          character-merge-decisions.json
  └─ decisions[0] merge_routes     └─ merges[]
       （Phase E v12/v17）              （C 項審閱決定）
              │                              │
              ▼                              ▼
   build_public_dataset.py          merge_characters.py
   （產生器，兩個都會用）            （更新**凍結**公開資產，只用右邊）
```

`老師` 只出現喺**左邊** → 產生器會合併，`merge_characters.py` **唔會** →
凍結檔一直殘留 `老師` 記錄。呢個就係「1 missing」嘅真根因。

### 1.2 逐條原文憑據（證明 `老師` 系＝主角）

| 章 | 候選名 | 憑據 |
|---|---|---|
| ch45 | `攻擊學老師（敘事者）` | 「敘事者是一名攻擊學老師…戴著塞有香草薄荷的**鳥嘴面具**」 |
| ch61 | `攻擊學老師` | 「戴鳥嘴面具穿黑袍的**第一身敘事者**」 |
| ch74 | `老師（主角）` | 「**主角**是一名病獵，帶同公仔與娃娃初入不良人」 |
| ch75 | `我（主角・學堂老師）` | 「敘事者「我」是一名學堂老師」 |
| ch88 | `老師（主角）`（×2） | 「公仔和娃娃以「老師」稱呼的**主角**」 |
| ch179 | `老師` | 「**主角敘事者**，攜帶公仔同娃娃去寶康公園」 |
| ch68 | `攻擊學病者老師` | 「攻擊學的病者老師已**失蹤**數日」＝被 Dr.D 擄走嘅主角（同章「主角（我）」被綁喺輪椅） |
| ch132 | `老師` | aliases 含 **`鳥嘴面具老師`** —— 凍結檔 `老師` 嘅 alias 就係嚟自呢度 |

⚠️ **唔可以合併嘅對照**：`冰`（ch66，aliases=`[學堂攻擊學老師]`）係**另一個人**
—— 同章另有「主角（敘述者）」。所以 `冰` 保持獨立。

---

## 2. 三個假設，逐個實測否證

| 假設 | 做法 | 實測結果 | 判定 |
|---|---|---|---|
| **A. 重排 Phase E 區塊次序**（定義先於 merge_routes） | 把 `character_definitions` 移到 `merge_routes` 之前 | 348 → **294** 條；主角／老師／鳥嘴／攻擊學老師**全部併入「老賢」** | ❌ **災難性** |
| **B. 把 `鳥嘴` 定義群併入 `主角` 群** | `defs["主角"] \|= defs.pop("鳥嘴")` | 主角覆蓋 79 → **69** 章；失去 10 章（ch60/85/91/92/93/101/111/116/187/189），而且散落去 Chris／病腦／王白蛋／銘魂／白魂 等**錯誤**角色 | ❌ **回歸** |
| **C. 把 7 個名加入 `merge_routes`** | 上游加名 | 327 條（正確數字），但主角覆蓋 79 → **69** 章（同上回歸） | ❌ **回歸** |
| **D. 下游決定檔**（`character-merge-decisions.json`） | 加 `主角 ← 老師／攻擊學老師／攻擊學病者老師` | 327 條；主角覆蓋 79 → **81** 章（**增加** ch61/68）、aliases 26 → 29 | ✅ **採用** |

> ⚠️ 教訓：**「上游」唔一定係正確層**。`merge_routes` 會 append 全部 56 個
> from_aliases，之後 `character_definitions` 又覆寫 → 兩者互動會令 union-find
> 分錯組。下游決定（`merge_records_inplace`）係喺 **resolve 之後**做，冇呢個問題。

### 2.1 死定義群（根因嘅另一半）

`character_definitions` 有 26 個群，其中 **1 個係死嘅**：

```
⚠️ 死定義（merge_routes 之後冇 row 用嗰個名，＝永遠唔會生效）：1 個
   · 鳥嘴
✅ 活定義：25 個
```

原因：`鳥嘴` 喺 `merge_routes` 嘅 from_aliases 入面 → 嗰批 row 喺第 4 步已經
改名做 `主角`，第 6 步嘅 `鳥嘴` 定義就搵唔到 row → **永遠唔生效**。

⚠️ 副作用：`鳥嘴`／`M（鳥嘴兄）`／`鳥嘴老兄` 等 alias 因此**唔會**出現喺重建版
主角（凍結版有，因為佢係舊管線產生）。呢個係本輪**未能**閉合嘅已知差異（見 §5）。

---

## 3. 改動

| 檔案 | 改動 |
|---|---|
| `data/private/review/manual-resolutions.json` | `merge_routes` → `主角.from_aliases` **移除** `老師`（連 rationale 記錄原因） |
| `data/private/review/character-merge-decisions.json` | **加 1 條**：`主角 ← [老師, 攻擊學老師, 攻擊學病者老師, 攻擊學嘅病者老師]`（逐項原文憑據） |
| `data/public/characters.json` | 用 `merge_characters.py` 套用 → **330 → 327** |
| `data/public/events.geojson` / `timeline.json` | 同上（引用更新 **6 ＋ 6 處**） |
| `data/public/zones.geojson` / `zone-dossiers.json` | `merge_zone_dossiers.py` 重算 → `ent_31117c1763`／`ent_8b97e30445` 換成 `ent_dd034941ef` |
| `data/public/asset-manifest.json` | `counts.character` 330 → **327**（`update_manifest.py`） |
| `scripts/merge_characters.py` | `applied_at` 由**硬編碼** `"2026-09-16"` 改為 `date.today()` |
| `scripts/character_merge_core.py` | ⚠️ **修潛在斷鏈**：`propagate_references_inplace()` 原本只改 value（`character_id`／`id`）同 list 成員，**完全冇處理 dict key** —— 但 `character_roles: {id: role}` 嘅 key 就係角色 id。加 key 改寫（兩邊都有時保留 `subject` > `mentioned`）。本輪 3 個合併 id 剛好冇出現（`老師` 喺 STOPWORDS），但唔可以靠好彩 |
| `scripts/verify_characters_rebuild.py` | `EXPECTED_*` 清空；新增 **`field_divergence`**（欄位級差異量度） |
| `scripts/diagnose_merge_groups.py` | 殘餘改用**實際重建**取差集（唔再用啟發式猜） |
| `scripts/event_character_links.py` | **新增**：事件↔角色連結規則（唯一實作） |
| `scripts/link_event_characters.py` | 改為只做 CLI，規則由共用模組匯入；`applied_at` 修正 |
| `scripts/build_public_dataset.py` | **L-5 修復**：合併**之前**自己填 event→character 連結；timeline 記錄補 `title` |
| `tests/*` | 見 §4 |

---

## 4. L-5：事件↔角色連結（原本永遠 0 處）

### 4.1 根因

```
凍結 events.geojson ：1,501 / 1,796 條有 characters
provisional（之前） ：    0 / 1,796
```

連結只由**獨立**腳本 `link_event_characters.py` 填 —— 要靠人記得跑。
所以 `propagate_references_inplace()` 喺 provisional 上**永遠命中 0 處**，
「全鏈重建」根本唔可能（冇連結可以更新）。

### 4.2 修復

1. 規則抽出 `scripts/event_character_links.py`（`is_usable_name`／`build_index`／
   `classify_roles`／`link_properties`／`link_all`）；
2. `build_public_dataset.py` 喺**合併之前**呼叫 `link_all()` —— 咁樣合併就
   真正改寫到嗰啲 id（兩個步驟都被行使到）；
3. `timeline` 記錄補 `title`（同 event 一致）—— 否則 timeline 只可以靠
   `description` 匹配，會同 events **唔一致 40 條**。

### 4.3 實測

| 指標 | 修復前 | 修復後 |
|---|---|---|
| events 連結 | 0 / 1,796 | **1,494 / 1,796**（83.1%） |
| timeline 連結 | 0 / 1,796 | **1,494 / 1,796** |
| timeline↔events 唔一致 | — | **0** |
| `propagate_references` 命中 | **0 處** | **44 處** ✅ |

⚠️ 1,494 vs 凍結 1,501 差 7 條：因為 `chapter_refs[:50]` 截斷令章節一致性
過濾略嚴（凍結版有完整 refs）。已記錄，未改。

---

## 5. 驗證

### 5.1 帳目（可重跑）

```
=== characters.json 全鏈重建帳目 ===
  凍結：327 條（id_hash 31d17c52f8cb2870）
  重建：327 條（id_hash 31d17c52f8cb2870）
  id 集合相同：True
  extra（重建有、凍結冇）：0
  missing（凍結有、重建冇）：0
  欄位級差異（id 相同嘅記錄）：1 條
    · 主角
    逐欄位：{'chapter_refs': 1, 'aliases': 1, 'description': 1}
✅ id 集合同凍結檔一致（327 條）；只剩 1 條有欄位級差異（['主角']）
```

### 5.2 逐欄位（327 條共同 id）

| 欄位 | 相同 | 不同 |
|---|---|---|
| `id` / `name` / `color` / `role` / `confidence` / `spoiler_level` / `review_status` / `source` / `portrait_asset_id` / `first_appearance` | **327** | 0 |
| `aliases` / `chapter_refs` / `description` | 326 | **1**（`主角`） |

### 5.3 守衛有效性（故意破壞 → 確認會紅）

見第四輪 §5.2（撤回 1 條決定 → 7 個測試 fail）。本輪新增嘅
`test_event_character_links.py`（7 tests）鎖住：產生器真係填連結、
冇斷鏈、timeline↔events 一致、規則單一實作、代名詞唔當識別名。

### 5.4 全套閘門

| 閘門 | 結果 |
|---|---|
| typecheck / lint | 0 / 0 |
| build | exit 0（asset hash 不變 → source 未受影響） |
| vitest 全套 | 57 檔 / 772 tests |
| pytest | **368 passed**（351 → 368：＋8 merge-group、＋7 event-links、＋1 死群守衛、＋1 dict-key 守衛） |
| `verify_characters_rebuild.py --fail-on-unexpected` | ✅ exit 0 |
| `diagnose_merge_groups.py --fail-on-inconsistent` | ✅ exit 0 |
| `validate_public_data.py` / `audit_release.py` | ✅ / ✅ |
| `git fsck --full` | 只 dangling |

### 5.5 前端測試同步（330 → 327）

`characters.json` 由 330 變 327 之後，5 個**硬編碼 330** 嘅前端測試要同步更新
（唔係放寬，係跟隨資料嘅正確數字）：

| 檔案 | 改動 |
|---|---|
| `tests/data-adapter.test.ts` | `characters.length` 330 → 327；`searchIndex` 長度 `330+48+704+1796+195` → `327+…` |
| `tests/data-indexes.test.ts` | `charactersById.size` 330 → 327（連測試名） |
| `tests/search-index.test.ts` | `entries` 3,073 → **3,070**；`byKind("character")` 330 → 327 |
| `tests/test_zero_manual_review.py` | 產生器檔頭損壞數字 330/344 → **327/345**（守嘅係「要列明損壞數字」嘅意圖） |

⚠️ 實測：`327 + 48 + 704 + 1796 + 195 = 3,070`。

---

## 6. 已知限制（誠實記錄）

1. **`主角` 一條仍有欄位級差異** —— 327 條之中 326 條逐 byte 一樣。差異：

   | | 重建 | 凍結 |
   |---|---|---|
   | `aliases` | 33 | 40 |
   | 重建獨有 | `鳥嘴老師` | — |
   | 凍結獨有 | — | `鳥嘴`、`M（鳥嘴兄）`、`「鳥嘴」`、`化名「老師」,綽號「鳥嘴」`、`我（鳥嘴兄）`、`我（鳥嘴）`、`鳥嘴/老師`、`鳥嘴老兄`（8 個） |
   | `chapter_refs` | 97 | 110 |
   | `description` | 「全書 130 章出現」 | 「全書 122 章出現」 |

   ⚠️ **兩邊各有長處**：凍結版 alias 較豐富（可搜尋「鳥嘴」）；重建版章節較完整
   （130 > 122）。所以**唔可以**盲目用其中一邊覆蓋另一邊 —— 已量度，未決定。

2. **`鳥嘴` 定義群仍然係死代碼** —— 佢永遠唔生效（§2.1）。**冇刪**，因為
   `data/private/` 唔受版本控制（刪咗唔可逆）；已記錄，而且
   `scripts/diagnose_merge_groups.py` 會報 `dead_definition_groups`，
   由 `test_no_new_dead_definition_groups` 鎖住「唔可以有**新**嘅死群」。

3. **`chapter_refs[:50]` 截斷** —— 令重建版部分記錄嘅章節少過凍結版，
   亦令 event 連結少 7 條（§4.3）。未改（改咗會影響所有記錄同檔案大小）。

4. **`timeline.json` 仍有其他結構差距** —— 凍結版 id 係 `tl_bg_event_NNN`、
   有 `location_id`／`location_name`／`title`；產生器出 `tl_event_NNN`、
   `location_id: null`。即 timeline 嘅全鏈重建**仍然唔可能**（本輪只補咗
   `title` 同角色連結）。

5. **`test_zone_merger_is_idempotent` 會寫入 `data/public/`** ——
   測試有副作用（既有問題）。今次佢令 `zones.geojson`／`zone-dossiers.json`
   被重算（內容正確：合併已傳播），但呢個係**測試隔離**問題，未修。

6. **`chapter-appearances.json` 係過時產物** —— 323 個角色、含 11 個已合併名
   （`德蘭教主`／`我嘅母親`／`敘事者`／`鳥嘴`…）、**完全冇** `主角`。
   佢唔喺本輪範圍，但下游如果有用就會顯示錯嘅角色清單。

---

## 7. 重跑指令（零人手）

```bash
# 1. 根因診斷（群一致性 ＋ 殘餘歸屬）
py3.12 scripts/diagnose_merge_groups.py --fail-on-inconsistent

# 2. 殘餘帳目（id 集合 ＋ 欄位級差異）
py3.12 scripts/verify_characters_rebuild.py --fail-on-unexpected

# 3. 套用決定到凍結檔（會改 data/public/characters.json 等）
py3.12 scripts/merge_characters.py --dry-run   # 先睇計劃
py3.12 scripts/merge_characters.py

# 4. 重算 zones／manifest（合併傳播）
py3.12 scripts/merge_zone_dossiers.py
py3.12 scripts/update_manifest.py

# 5. 守衛
py3.12 -m pytest tests/test_characters_full_rebuild.py tests/test_merge_group_consistency.py \
    tests/test_event_character_links.py tests/test_characters_reproducibility.py -q

# 6. 全套閘門
npm run typecheck && npm run lint && npm run test && npm run build
py3.12 -m pytest -q
py3.12 scripts/validate_public_data.py && py3.12 scripts/audit_release.py
git fsck --full
```

---

## 8. 下一步

1. **決定 `主角` 嘅 canonical 內容** —— 凍結版 alias 較豐富 vs 重建版章節較完整。
   ⚠️ 需要一個**可重跑嘅判準**（例如「alias 取聯集、chapter_refs 取聯集」），
   而唔係揀一邊。做得到就會令 327/327 逐 byte 相同。
2. **`chapter_refs` 截斷政策** —— 現時 `[:50]` 令凍結／重建唔一致。
   要決定「取消截斷」抑或「凍結版亦套用」。
3. **`timeline.json` 對齊** —— id 命名（`tl_bg_event_` vs `tl_event_`）、
   `location_id` 連結、`title` 已在產生器補上。
4. **`chapter-appearances.json` 重算** —— 令佢同 `characters.json` 一致。
5. **修 `test_zone_merger_is_idempotent` 嘅副作用**（改用沙盒目錄）。
