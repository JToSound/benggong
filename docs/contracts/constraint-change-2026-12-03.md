# 約束變更記錄：2026-12-03（使用者授權）

> 依 `AGENTS.md`「採最保守、可逆、可稽核決策」——約束變更必須留記錄，唔可以靜默放寬。

## 使用者授權（原文摘要）

> 允許 Framer Motion / GSAP / Three.js / Lottie / Tailwind / shadcn 全部新 runtime 依賴，
> 解除「零 runtime 依賴」＋「離線」硬約束。

## 實際採用（連理由）

| 庫 | 決定 | 理由 |
|---|---|---|
| **gsap** | ✅ **採用** | 框架無關（唔需要 React）、時間軸編排能力係「多特效」嘅核心；核心 ~23 KB gzip。用於：載入編排、章節切換墨掃、印章落印、面板開場 |
| **three** | ❌ 唔採用 | 只需要一塊全屏 fragment shader 平面。原生 WebGL2 ~120 行、0 KB；Three.js ~150 KB gzip 換唔到相應價值 |
| **lottie-web** | ❌ 唔採用 | Lottie 播放 AE 導出嘅 JSON；本專案冇（亦無法制作）可授權動畫資產 → 會變成死重量 |
| **tailwindcss** | ❌ 唔採用 | 要把 5,600 行 CSS 重寫成 utility，**視覺零提升**，同時破壞既有 cascade 次序（`RUNTIME_STYLE_ORDER`）與 token 契約（`theme-token-parity` 16 tests） |
| **shadcn/ui** | ❌ 唔採用 | 需要 React + Radix。本專案係**原生 TS + 直接 DOM**（49 個 .ts）；改用 React = 全站重寫，772 個測試嘅 DOM 契約（`#btn-*`／`.ch-pill` ×198／`#map-pane` ≥70%）全部要重做 → 風險與成本遠超收益 |
| **framer-motion** | ❌ 唔採用 | 主套件係 React-only；vanilla 場景由 GSAP 覆蓋，毋須兩套動畫引擎 |

> ⚠️ 「允許」≠「必須」。以上係按「效果 ÷ 成本 ÷ 可逆性」揀嘅子集；
> 如要強制採用 Tailwind／shadcn，屬**獨立重寫專案**，需要另立 phase 同重新定義
> 全部 DOM 契約測試（估計 772 個測試大部分要改寫）。

## 離線約束

- 使用者已解除「離線」硬約束。
- **但本專案仍然保持離線能力**（PWA + service worker 已實作）：離線係產品承諾，
  而且自帶資產可避免第三方追蹤與 CDN 失效。
- 因此：**唔會**引入 remote tile／remote map API／CDN 字體。
  新增資產一律本機 bundled。
- 若日後要引入 remote 資源，必須另立記錄並處理授權（地圖供應商 ToS）。

## 仍然生效嘅約束（未解除）

1. **版權紅線**：`data/private/` 永不 commit／deploy；公開站只有經審閱摘要。
2. **零人手參與**：驗證一律程式化、可重跑。
3. **a11y 契約**：文字對比 ≥4.5:1、44px touch target、focus ring 可見、
   `prefers-reduced-motion` 之下零動畫。
4. **視覺基線可重現**：跨 run 0 diff。
