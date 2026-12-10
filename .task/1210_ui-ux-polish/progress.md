# Progress

## Status: In Progress

## Execution Plan
1. [x] 量測現況（`artifacts/ui-recon/audit-ui.mjs`）
2. [x] 統一 token（圓角／過渡／高度）
3. [x] 加入動效系統
4. [x] 加測試（`tests/ui-consistency.e2e.test.ts` 5 個）
5. [~] 全套閘門

## 量測（before → after）
| 組件 | 圓角 | 過渡 | 高度 |
|---|---|---|---|
| nav-btn | 0 → 0 | 明確 → 明確 | 28 → 28 |
| layer-toggle | 0 → 0 | 明確 → 明確 | 44 → 44 |
| ch-pill | 0 → 0 | 明確 → 明確 | 28 → 28 |
| **ch-nav-btn** | **4px → 0** | **all 0s → 明確** | **32 → 28** |
| map-controls | 0 → 0 | 明確 → 明確 | 44 → 44 |
| **legend-lang-btn** | 0 → 0 | **all → 明確** | 24 → 24 |

高度尺度：**24 / 28 / 44**（只有三個值）。

## 根因
`tokens.css`（`--radius-sm: 0`）同 `legacy-migrated.css`（`--r-sm: 4px`）
**兩套 token 並行**。已把 legacy 別名到 V2。

## 錯誤與修正
- 一度喺 `novel.css` 重複加 reduced-motion 守衛（`1ms !important`）→
  特異度更高，覆蓋 `base.css:170` 嘅正確值 → 2 個測試失敗。已移除。
- 教訓：**重複守衛係負資產**，改一處唔會同步另一處。

## Change Log
- 2026-12-10T14:10Z 建立任務文件；開始量測
- 2026-12-10T14:20Z 審計完成：3 類不一致
- 2026-12-10T14:35Z 統一 token（20 處圓角、6 處 transition all）
- 2026-12-10T14:45Z 動效：stagger / details / 主題過渡
- 2026-12-10T15:00Z 移除重複 reduced-motion 守衛
- 2026-12-10T15:05Z `ui-consistency` 5/5、`reduced-motion` 通過
