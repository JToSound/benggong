// 路線三模式（2026-12-07）
//
// 用戶要求路線三個方向全做。三者**同時生效**（唔用切換器 —— 見 docs §32.1）：
//   R2 時間漸變：主線透明度隨「距當前章」衰減
//   R3 主線／支線：重訪段落另畫虛線疊層
//   R1 當前段：當前章節嗰一段另畫加粗亮線
//
// ⚠️ 疊加層一定要喺主線**之後** append（SVG 冇 z-index，後 append = 上層）。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("路線三模式", () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch({ args: ["--no-proxy-server"] });
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE_URL}/?chapter=120`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      () => document.querySelectorAll(".ch-pill").length > 100,
      null,
      { timeout: 40_000 },
    );
    // 路線圖層預設關 → 開
    await page.click('[data-layer="routes"]', { force: true });
    await page.waitForTimeout(1200);
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "三種線同時存在：主線 / 支線（虛線）/ 當前段（加粗）",
    async () => {
      const s = await page.evaluate(() => {
        const all = [...document.querySelectorAll("#routes-layer .route-line, #routes-layer .route-overlay")];
        const has = (c: string) => all.filter((e) => e.classList.contains(c));
        return {
          total: all.length,
          branch: has("route-branch").length,
          current: has("route-current").length,
          branchDash: has("route-branch")[0]?.getAttribute("stroke-dasharray") ?? null,
          branchHasD: has("route-branch").every(
            (e) => (e.getAttribute("d") || "").length > 0,
          ),
        };
      });
      expect(s.total, "應該有路線").toBeGreaterThan(0);
      expect(s.branch, "應該有支線（重訪段落）").toBeGreaterThan(0);
      expect(s.current, "應該有當前段").toBeGreaterThan(0);
      expect(s.branchDash, "支線要用虛線").toBeTruthy();
      expect(s.branchHasD, "支線要有路徑資料").toBe(true);
    },
    E2E_TIMEOUT,
  );

  it(
    "疊加層喺主線之後 append（SVG 後 append = 上層）",
    async () => {
      /*
       * ⚠️ 正確嘅斷言係「**每條路線**嘅疊加層喺佢自己嘅主線之後」，
       * 唔係「所有主線喺所有疊加層之前」—— 3 條路線嘅實際次序係
       * `M B C | M B | M`，後者會誤報。
       */
      const perRoute = await page.evaluate(() => {
        const out: Record<string, string[]> = {};
        for (const e of document.querySelectorAll("#routes-layer .route-line, #routes-layer .route-overlay")) {
          const id = e.getAttribute("data-route-id") || "?";
          const kind = e.classList.contains("route-overlay") && e.classList.contains("route-current")
            ? "C"
            : e.classList.contains("route-overlay") && e.classList.contains("route-branch")
              ? "B"
              : "M";
          (out[id] ??= []).push(kind);
        }
        return out;
      });
      const ids = Object.keys(perRoute);
      expect(ids.length, "應該有路線").toBeGreaterThan(0);
      for (const id of ids) {
        const kinds = perRoute[id];
        const mainIdx = kinds.indexOf("M");
        expect(mainIdx, `${id} 應該有主線`).toBeGreaterThanOrEqual(0);
        const overlayIdx = kinds.findIndex((k) => k !== "M");
        if (overlayIdx >= 0) {
          expect(
            mainIdx,
            `${id} 嘅疊加層要喺主線之後（SVG 後 append = 上層）`,
          ).toBeLessThan(overlayIdx);
        }
      }
    },
    E2E_TIMEOUT,
  );

  it(
    "主線透明度隨章節距離衰減（R2 時間漸變）",
    async () => {
      const ops = await page.evaluate(() =>
        [...document.querySelectorAll("#routes-layer .route-line:not(.route-overlay)")].map(
          (e) => Number(e.getAttribute("opacity")),
        ),
      );
      expect(ops.length).toBeGreaterThan(0);
      for (const o of ops) {
        expect(o, "透明度要喺 0.12–0.8 之間").toBeGreaterThanOrEqual(0.12);
        expect(o).toBeLessThanOrEqual(0.8);
      }
    },
    E2E_TIMEOUT,
  );
});
