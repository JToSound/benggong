# Task — UI/UX 一致性 ＋ 動效

## 目標
1. 量測現有 UI 嘅**不一致**（同類元素嘅尺寸／圓角／字級／顏色／間距）。
2. 統一成一套 token 驅動嘅視覺語言。
3. 加入**有語義**嘅轉場與互動動畫（唔係裝飾）。
4. 全部改動要有測試鎖住。

## 邊界
- 只改 `src/styles/*.css`、`src/components/*.ts`、`src/motion.ts`、`tests/`。
- 唔改資料管線（`scripts/`）。
- 唔加 runtime 依賴。

## 驗收
見 `verification.md`。
