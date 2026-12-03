/**
 * theme-tokens.ts — `src/styles/tokens.css` 嘅 **TS mirror**。
 *
 * 為何要有呢個檔（規則 T2）
 * ========================
 * Canvas 2D **讀唔到 CSS custom properties** —— `ctx.fillStyle = "var(--safe)"`
 * 係無效嘅。所以底圖配色一定要有一份 TS 常數。
 *
 * 但兩份權威就會漂移（A2 S1：五套互斥顏色權威並存）。解法：
 *   · 本檔嘅每個色值**逐個**同 `tokens.css` 一致；
 *   · `tests/theme-token-parity.test.ts` 讀 `tokens.css` 文字，逐個斷言相等；
 *   · 任何人改 CSS 而唔改本檔 → 測試即刻 fail（零人手覆核）。
 *
 * 下游（B5）應該：
 *   import { PALETTE_DARK, PALETTE_LIGHT } from "../theme-tokens";
 * 而**唔可以**再喺 `VectorBasemap.ts` 自己定義 `PALETTE_*`。
 */

import type { Theme } from "./theme";

/** 底圖配色形狀（同原本 `VectorBasemap.ts` 內部嘅 `BasemapPalette` 一致，方便遷移）。 */
export interface BasemapPalette {
  seaTop: string;
  seaBottom: string;
  land: string;
  landHi: string;
  coast: string;
  coastGlow: string;
  green: string;
  industrial: string;
  residential: string;
  water: string;
  waterEdge: string;
  bld: [string, string, string, string];
  bldEdge: string;
  label: [string, string, string, string, string, string];
  labelHalo: string;
  grid: string;
  vignette: string;
  roads: Array<{ w: number; color: string; glow: number }>;
}

/** 道路螢幕粗細／發光（唔係顏色，唔需要 parity）。 */
export const ROAD_STYLE: ReadonlyArray<{ w: number; glow: number }> = [
  { w: 3.0, glow: 5 },
  { w: 2.4, glow: 3 },
  { w: 1.9, glow: 1.5 },
  { w: 1.5, glow: 0 },
  { w: 1.2, glow: 0 },
  { w: 0.85, glow: 0 },
  { w: 0.65, glow: 0 },
  { w: 0.5, glow: 0 },
];

/**
 * `:root`（dark）嘅全部顏色 token。
 * ⚠️ 只可以放**顏色**；parity 測試會斷言呢個 map 同 `tokens.css` 嘅
 *    顏色宣告**完全一致**（唔多、唔少）。
 */
export const TOKEN_COLORS_DARK: Readonly<Record<string, string>> = {
  "--bg-base": "#07080a",
  "--bg-surface": "#0d0f11",
  "--bg-elevated": "#15181b",
  "--bg-overlay": "rgba(4, 5, 6, 0.78)",

  "--border-subtle": "#24211d",
  "--border-strong": "#3a352e",

  "--text-primary": "#ece5d8",
  "--text-secondary": "#a9a294",
  "--text-muted": "#8b8478",
  "--text-inverse": "#07080a",

  "--accent": "#e8604f",
  "--accent-strong": "#f07a63",
  "--danger": "#c0392b",
  "--danger-soft": "#4a1c19",
  "--safe": "#6f9a5f",
  "--warn": "#b08a3e",
  "--unknown": "#7d7871",
  "--focus-ring": "#e8c07a",

  "--zone-survivor": "#6f9a5f",
  "--zone-nest": "#b23a34",
  "--zone-quarantine": "#b08a3e",
  "--zone-contested": "#7a5c8f",
  "--zone-unknown": "#7d7871",
  "--zone-survivor-fill": "rgba(111, 154, 95, 0.13)",
  "--zone-nest-fill": "rgba(178, 58, 52, 0.17)",
  "--zone-quarantine-fill": "rgba(176, 138, 62, 0.13)",
  "--zone-contested-fill": "rgba(122, 92, 143, 0.13)",
  "--zone-unknown-fill": "rgba(125, 120, 113, 0.09)",

  "--bm-sea-top": "#05080a",
  "--bm-sea-bottom": "#081014",
  "--bm-land": "#1e2226",
  "--bm-land-hi": "#272c30",
  "--bm-coast": "rgba(130, 190, 180, 0.55)",
  "--bm-coast-glow": "rgba(80, 140, 130, 0.2)",
  "--bm-green": "rgba(30, 58, 44, 0.7)",
  "--bm-industrial": "rgba(56, 46, 38, 0.62)",
  "--bm-residential": "rgba(52, 49, 45, 0.45)",
  "--bm-water": "#081014",
  "--bm-water-edge": "rgba(90, 150, 160, 0.3)",
  "--bm-bld-1": "rgba(200, 190, 170, 0.1)",
  "--bm-bld-2": "rgba(206, 196, 176, 0.17)",
  "--bm-bld-3": "rgba(212, 202, 182, 0.24)",
  "--bm-bld-4": "rgba(220, 210, 190, 0.32)",
  "--bm-bld-edge": "rgba(180, 170, 150, 0.22)",
  "--bm-label-1": "#f0e9dc",
  "--bm-label-2": "#ded5c4",
  "--bm-label-3": "#cabfab",
  "--bm-label-4": "#b6a994",
  "--bm-label-5": "#a2967f",
  "--bm-label-6": "#94886f",
  "--bm-label-halo": "rgba(6, 8, 10, 0.88)",
  "--bm-grid": "rgba(160, 140, 110, 0.05)",
  "--bm-vignette": "rgba(0, 0, 0, 0.62)",
  "--bm-road-1": "#8f7043",
  "--bm-road-2": "#6f5c45",
  "--bm-road-3": "#574d3f",
  "--bm-road-4": "#47423b",
  "--bm-road-5": "#3d3a34",
  "--bm-road-6": "#34322d",
  "--bm-road-7": "#2c2a26",
  "--bm-road-8": "#242322",
  "--bm-road-trunk": "#8f7043",

  "--grid-line": "rgba(160, 140, 110, 0.05)",
  "--grid-line-strong": "rgba(160, 140, 110, 0.1)",
  "--scanline": "rgba(255, 246, 230, 0.022)",

  "--glass": "rgba(13, 15, 17, 0.88)",
  "--glass-solid": "rgba(13, 15, 17, 0.97)",
};

/** `[data-theme="light"]` 嘅覆蓋顏色 token。 */
export const TOKEN_COLORS_LIGHT: Readonly<Record<string, string>> = {
  "--bg-base": "#e8dfcd",
  "--bg-surface": "#f3ecdc",
  "--bg-elevated": "#faf5e9",
  "--bg-overlay": "rgba(28, 22, 16, 0.5)",

  "--border-subtle": "#d6cab2",
  "--border-strong": "#b9a98c",

  "--text-primary": "#1f1a14",
  "--text-secondary": "#4a4136",
  "--text-muted": "#665d50",
  "--text-inverse": "#f7f1e4",

  "--accent": "#9e2b22",
  "--accent-strong": "#b8332a",
  "--danger": "#a8231d",
  "--danger-soft": "#f0d9d3",
  "--safe": "#3f6b34",
  "--warn": "#7d5f1f",
  "--unknown": "#6b6660",
  "--focus-ring": "#7a4a12",

  "--zone-survivor": "#3f6b34",
  "--zone-nest": "#a8231d",
  "--zone-quarantine": "#7d5f1f",
  "--zone-contested": "#5e4570",
  "--zone-unknown": "#6b6660",
  "--zone-survivor-fill": "rgba(63, 107, 52, 0.12)",
  "--zone-nest-fill": "rgba(168, 35, 29, 0.15)",
  "--zone-quarantine-fill": "rgba(125, 95, 31, 0.12)",
  "--zone-contested-fill": "rgba(94, 69, 112, 0.12)",
  "--zone-unknown-fill": "rgba(107, 102, 96, 0.08)",

  "--bm-sea-top": "#bccbc9",
  "--bm-sea-bottom": "#a8b9b6",
  "--bm-land": "#efe9da",
  "--bm-land-hi": "#f8f3e6",
  "--bm-coast": "rgba(58, 96, 92, 0.5)",
  "--bm-coast-glow": "rgba(70, 120, 112, 0.16)",
  "--bm-green": "rgba(150, 180, 140, 0.55)",
  "--bm-industrial": "rgba(200, 182, 156, 0.5)",
  "--bm-residential": "rgba(190, 178, 158, 0.45)",
  "--bm-water": "#c2d1ce",
  "--bm-water-edge": "rgba(70, 120, 112, 0.3)",
  "--bm-bld-1": "rgba(90, 80, 64, 0.14)",
  "--bm-bld-2": "rgba(80, 70, 56, 0.22)",
  "--bm-bld-3": "rgba(70, 60, 46, 0.3)",
  "--bm-bld-4": "rgba(58, 48, 36, 0.4)",
  "--bm-bld-edge": "rgba(80, 68, 52, 0.26)",
  "--bm-label-1": "#1c1710",
  "--bm-label-2": "#2a231a",
  "--bm-label-3": "#3a3125",
  "--bm-label-4": "#4a4032",
  "--bm-label-5": "#5a4e3d",
  "--bm-label-6": "#665946",
  "--bm-label-halo": "rgba(248, 243, 230, 0.9)",
  "--bm-grid": "rgba(120, 100, 70, 0.06)",
  "--bm-vignette": "rgba(80, 64, 44, 0.22)",
  "--bm-road-1": "#9a7a48",
  "--bm-road-2": "#8d7a5e",
  "--bm-road-3": "#9a8b74",
  "--bm-road-4": "#a39681",
  "--bm-road-5": "#ada08b",
  "--bm-road-6": "#b6aa96",
  "--bm-road-7": "#bfb4a1",
  "--bm-road-8": "#c7bcaa",
  "--bm-road-trunk": "#7d5f1f",

  "--grid-line": "rgba(120, 100, 70, 0.06)",
  "--grid-line-strong": "rgba(120, 100, 70, 0.11)",
  "--scanline": "rgba(60, 44, 24, 0.02)",

  "--glass": "rgba(250, 245, 233, 0.88)",
  "--glass-solid": "rgba(250, 245, 233, 0.97)",
};

/**
 * Motion token mirror（同 `tokens.css` §2.3 一致）。
 * `src/motion.ts` 由此讀值，確保 CSS 同 JS 用同一 scale。
 */
export const MOTION_TOKENS = {
  durFast: 120,
  durNormal: 220,
  durSlow: 420,
  easeStandard: "cubic-bezier(0.2, 0, 0, 1)",
  easeEmphasis: "cubic-bezier(0.3, 0, 0, 1.1)",
} as const;

/** 由 token map 砌底圖配色（唔喺呢度重複寫 literal，避免第二份權威）。 */
function buildPalette(c: Readonly<Record<string, string>>): BasemapPalette {
  const roads = ROAD_STYLE.map((s, i) => ({
    w: s.w,
    glow: s.glow,
    color: c[`--bm-road-${i + 1}`],
  }));
  return {
    seaTop: c["--bm-sea-top"],
    seaBottom: c["--bm-sea-bottom"],
    land: c["--bm-land"],
    landHi: c["--bm-land-hi"],
    coast: c["--bm-coast"],
    coastGlow: c["--bm-coast-glow"],
    green: c["--bm-green"],
    industrial: c["--bm-industrial"],
    residential: c["--bm-residential"],
    water: c["--bm-water"],
    waterEdge: c["--bm-water-edge"],
    bld: [
      c["--bm-bld-1"],
      c["--bm-bld-2"],
      c["--bm-bld-3"],
      c["--bm-bld-4"],
    ],
    bldEdge: c["--bm-bld-edge"],
    label: [
      c["--bm-label-1"],
      c["--bm-label-2"],
      c["--bm-label-3"],
      c["--bm-label-4"],
      c["--bm-label-5"],
      c["--bm-label-6"],
    ],
    labelHalo: c["--bm-label-halo"],
    grid: c["--bm-grid"],
    vignette: c["--bm-vignette"],
    roads,
  };
}

export const PALETTE_DARK: BasemapPalette = buildPalette(TOKEN_COLORS_DARK);
export const PALETTE_LIGHT: BasemapPalette = buildPalette(TOKEN_COLORS_LIGHT);

/** 主題 → 底圖配色。 */
export const MAP_PALETTE: Record<Theme, BasemapPalette> = {
  dark: PALETTE_DARK,
  light: PALETTE_LIGHT,
};
