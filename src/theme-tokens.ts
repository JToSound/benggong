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
  "--bg-base": "#14110c",
  "--bg-surface": "#1a1610",
  "--bg-elevated": "#221c14",
  "--bg-overlay": "rgba(10, 8, 5, 0.8)",

  "--border-subtle": "#342b1e",
  "--border-strong": "#4d4029",

  "--text-primary": "#f2e9d6",
  "--text-secondary": "#c9bda3",
  "--text-muted": "#918673",
  "--text-inverse": "#14110c",

  "--accent": "#d9614f",
  "--accent-strong": "#ea7660",
  "--danger": "#b23a2e",
  "--danger-soft": "#4a201a",
  "--safe": "#7a8f5a",
  "--warn": "#b08a3e",
  "--unknown": "#8a8072",
  "--focus-ring": "#e8c07a",

  "--zone-survivor": "#7a8f5a",
  "--zone-nest": "#b23a2e",
  "--zone-quarantine": "#b08a3e",
  "--zone-contested": "#7a5c7a",
  "--zone-unknown": "#8a8072",
  "--zone-survivor-fill": "rgba(122, 143, 90, 0.14)",
  "--zone-nest-fill": "rgba(178, 58, 46, 0.18)",
  "--zone-quarantine-fill": "rgba(176, 138, 62, 0.14)",
  "--zone-contested-fill": "rgba(122, 92, 122, 0.14)",
  "--zone-unknown-fill": "rgba(138, 128, 114, 0.09)",

  "--bm-sea-top": "#0b1018",
  "--bm-sea-bottom": "#101a22",
  "--bm-land": "#524634",
  "--bm-land-hi": "#60513c",
  "--bm-coast": "rgba(206, 176, 126, 0.62)",
  "--bm-coast-glow": "rgba(180, 150, 100, 0.24)",
  "--bm-green": "rgba(86, 96, 62, 0.7)",
  "--bm-industrial": "rgba(104, 84, 60, 0.66)",
  "--bm-residential": "rgba(92, 78, 60, 0.52)",
  "--bm-water": "#101a22",
  "--bm-water-edge": "rgba(120, 160, 170, 0.3)",
  "--bm-bld-1": "rgba(230, 208, 168, 0.10)",
  "--bm-bld-2": "rgba(236, 214, 174, 0.17)",
  "--bm-bld-3": "rgba(242, 220, 180, 0.24)",
  "--bm-bld-4": "rgba(248, 226, 186, 0.32)",
  "--bm-bld-edge": "rgba(214, 190, 150, 0.24)",
  "--bm-label-1": "#f9f1df",
  "--bm-label-2": "#ecdfc4",
  "--bm-label-3": "#dbc9a6",
  "--bm-label-4": "#c7b28c",
  "--bm-label-5": "#b39e79",
  "--bm-label-6": "#a08b68",
  "--bm-label-halo": "rgba(14, 11, 7, 0.9)",
  "--bm-grid": "rgba(190, 160, 110, 0.05)",
  "--bm-vignette": "rgba(8, 6, 3, 0.55)",
  "--bm-road-1": "#efdfbe",
  "--bm-road-2": "#cbb896",
  "--bm-road-3": "#97866a",
  "--bm-road-4": "#746651",
  "--bm-road-5": "#5c5142",
  "--bm-road-6": "#4a4136",
  "--bm-road-7": "#3c352c",
  "--bm-road-8": "#302b23",
  "--bm-road-trunk": "#f2ddaa",

  "--grid-line": "rgba(190, 160, 110, 0.05)",
  "--grid-line-strong": "rgba(190, 160, 110, 0.1)",
  "--scanline": "rgba(255, 246, 230, 0.02)",

  "--glass": "rgba(26, 22, 16, 0.9)",
  "--glass-solid": "rgba(26, 22, 16, 0.98)",
};

/** `[data-theme="light"]` 嘅覆蓋顏色 token。 */
export const TOKEN_COLORS_LIGHT: Readonly<Record<string, string>> = {
  "--bg-base": "#efe6d0",
  "--bg-surface": "#f6eeda",
  "--bg-elevated": "#fbf5e6",
  "--bg-overlay": "rgba(36, 28, 18, 0.5)",

  "--border-subtle": "#d9cbae",
  "--border-strong": "#bda98a",

  "--text-primary": "#241c12",
  "--text-secondary": "#4a3f2e",
  "--text-muted": "#6b6152",
  "--text-inverse": "#fbf5e6",

  "--accent": "#9e2b22",
  "--accent-strong": "#b8332a",
  "--danger": "#a8231d",
  "--danger-soft": "#f0d9d3",
  "--safe": "#4a6b34",
  "--warn": "#7d5f1f",
  "--unknown": "#6b6660",
  "--focus-ring": "#7a4a12",

  "--zone-survivor": "#4a6b34",
  "--zone-nest": "#a8231d",
  "--zone-quarantine": "#7d5f1f",
  "--zone-contested": "#5e4570",
  "--zone-unknown": "#6b6660",
  "--zone-survivor-fill": "rgba(63, 107, 52, 0.12)",
  "--zone-nest-fill": "rgba(168, 35, 29, 0.15)",
  "--zone-quarantine-fill": "rgba(125, 95, 31, 0.12)",
  "--zone-contested-fill": "rgba(94, 69, 112, 0.12)",
  "--zone-unknown-fill": "rgba(107, 102, 96, 0.08)",

  "--bm-sea-top": "#c6d2d6",
  "--bm-sea-bottom": "#b2c1c6",
  "--bm-land": "#f3ead6",
  "--bm-land-hi": "#faf3e2",
  "--bm-coast": "rgba(72, 88, 84, 0.55)",
  "--bm-coast-glow": "rgba(90, 110, 100, 0.18)",
  "--bm-green": "rgba(158, 176, 132, 0.55)",
  "--bm-industrial": "rgba(206, 188, 158, 0.5)",
  "--bm-residential": "rgba(196, 182, 158, 0.45)",
  "--bm-water": "#c6d2d6",
  "--bm-water-edge": "rgba(90, 120, 120, 0.3)",
  "--bm-bld-1": "rgba(90, 76, 54, 0.14)",
  "--bm-bld-2": "rgba(80, 68, 48, 0.22)",
  "--bm-bld-3": "rgba(70, 58, 40, 0.3)",
  "--bm-bld-4": "rgba(58, 48, 34, 0.4)",
  "--bm-bld-edge": "rgba(80, 66, 46, 0.26)",
  "--bm-label-1": "#1e180f",
  "--bm-label-2": "#2c2418",
  "--bm-label-3": "#3c3222",
  "--bm-label-4": "#4c4030",
  "--bm-label-5": "#5c4e3a",
  "--bm-label-6": "#6a5b45",
  "--bm-label-halo": "rgba(250, 243, 226, 0.92)",
  "--bm-grid": "rgba(130, 106, 70, 0.06)",
  "--bm-vignette": "rgba(84, 66, 40, 0.2)",
  "--bm-road-1": "#a8845a",
  "--bm-road-2": "#9a8163",
  "--bm-road-3": "#a2947a",
  "--bm-road-4": "#ac9f88",
  "--bm-road-5": "#b6aa93",
  "--bm-road-6": "#bfb49e",
  "--bm-road-7": "#c8bda8",
  "--bm-road-8": "#d0c6b2",
  "--bm-road-trunk": "#7d5f1f",

  "--grid-line": "rgba(120, 100, 70, 0.06)",
  "--grid-line-strong": "rgba(120, 100, 70, 0.11)",
  "--scanline": "rgba(60, 44, 24, 0.02)",

  "--glass": "rgba(246, 238, 218, 0.9)",
  "--glass-solid": "rgba(251, 245, 230, 0.98)",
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
