# Verification

## 自動化
- `npm run typecheck` / `npm run lint` / `npm run build` 全 0。
- `npm run test` 全綠（含新增測試）。
- `python -m pytest -q` 全綠。

## 一致性（新測試）
- 同類互動元素嘅 **高度** 只有一個值（桌面）。
- 同類互動元素嘅 **圓角** 只有一個值。
- 所有互動元素都有 `transition`（唔係 `all`，要有明確屬性）。

## 動效
- `prefers-reduced-motion: reduce` 之下，transition duration 為 0。
- 章節切換有過場（面板 section 有 stagger）。

## 證據
- 審計探針輸出 before／after 對照。
