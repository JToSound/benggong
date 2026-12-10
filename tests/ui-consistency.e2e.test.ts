// UI 一致性 ＋ 動效（2026-12-10）
//
// 審計（1440×900, ch120）發現三類不一致，全部已修：
//   1. `ch-nav-btn` 係全站唯一有圓角嘅按鈕（4px）＋ `transition: all 0s`；
//   2. `legend-lang-btn` 用 `transition: all`（連 layout 屬性一齊過渡）；
//   3. legacy token（`--r-sm: 4px`）同 V2（`--radius-sm: 0`）**兩套並行**。
//
// 呢個測試鎖住「同類元素只有一個視覺語言」，防止將來又分裂。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

const GROUPS = [
  ".nav-btn",
  "#layer-controls .layer-toggle",
  ".ch-pill",
  ".ch-nav-btn",
  "#map-controls button",
  ".legend-lang-btn",
];

describe("UI 一致性", () => {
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
    await page.waitForTimeout(800);
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "全部互動元素圓角 = 0（印刷風格，全站直角）",
    async () => {
      const bad = await page.evaluate((sels) => {
        const out: Array<{ sel: string; radius: string }> = [];
        for (const sel of sels) {
          for (const e of document.querySelectorAll(sel)) {
            const r = getComputedStyle(e).borderRadius;
            if (r !== "0px" && e.getClientRects().length > 0) {
              out.push({ sel, radius: r });
            }
          }
        }
        return out;
      }, GROUPS);
      expect(bad, `唔應該有圓角：${JSON.stringify(bad.slice(0, 3))}`).toEqual([]);
    },
    E2E_TIMEOUT,
  );

  it(
    "冇任何元素用 transition: all（會連 layout 屬性一齊過渡）",
    async () => {
      const bad = await page.evaluate((sels) => {
        const out: Array<{ sel: string; prop: string }> = [];
        for (const sel of sels) {
          for (const e of document.querySelectorAll(sel)) {
            const p = getComputedStyle(e).transitionProperty;
            if (p === "all" && e.getClientRects().length > 0) out.push({ sel, prop: p });
          }
        }
        return out;
      }, GROUPS);
      expect(bad, "唔應該用 transition: all").toEqual([]);
    },
    E2E_TIMEOUT,
  );

  it(
    "每個互動元素都有過渡（hover 有回饋）",
    async () => {
      const missing = await page.evaluate((sels) => {
        const out: string[] = [];
        for (const sel of sels) {
          const els = [...document.querySelectorAll(sel)].filter(
            (e) => e.getClientRects().length > 0,
          );
          if (els.length === 0) continue;
          const e = els[0];
          const dur = getComputedStyle(e).transitionDuration;
          if (dur === "0s" || dur === "") out.push(sel);
        }
        return out;
      }, GROUPS);
      expect(missing, `以下組件冇過渡：${missing.join(", ")}`).toEqual([]);
    },
    E2E_TIMEOUT,
  );

  it(
    "高度只有三個尺度：24（密集）/ 28（常規）/ 44（觸控）",
    async () => {
      const heights = await page.evaluate((sels) => {
        const out: number[] = [];
        for (const sel of sels) {
          for (const e of document.querySelectorAll(sel)) {
            if (e.getClientRects().length > 0) {
              out.push(Math.round(e.getBoundingClientRect().height));
            }
          }
        }
        return [...new Set(out)].sort((a, b) => a - b);
      }, GROUPS);
      expect(heights).toEqual([24, 28, 44]);
    },
    E2E_TIMEOUT,
  );

  it(
    "prefers-reduced-motion: reduce → 過渡被關掉",
    async () => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForTimeout(200);
      const dur = await page.evaluate(
        () => getComputedStyle(document.querySelector(".ch-pill")!).transitionDuration,
      );
      // `!important` 之下會係 0.001s（1ms），總之唔可以係正常值
      const ms = Math.max(...dur.split(",").map((d) => parseFloat(d) * 1000));
      expect(ms, `reduced-motion 之下過渡要近乎 0（實際 ${dur}）`).toBeLessThanOrEqual(2);
      await page.emulateMedia({ reducedMotion: "no-preference" });
    },
    E2E_TIMEOUT,
  );
});
