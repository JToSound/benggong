// 圖例 ↔ 圖層一致性（2026-12-07）
//
// 問題：關閉「病窩」之後，圖例仍然列住「病窩（危險）」—— 圖層同圖例講兩件事。
// 修法：圖例項目加 `data-layer-for`，由同一份 `layerState` 驅動。
//
// 呢個測試鎖住「圖例項目嘅可見性 = 對應圖層嘅開關狀態」。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("圖例跟隨圖層狀態", () => {
  let browser: Browser;
  let page: Page;

  const visible = (sel: string): Promise<boolean> =>
    page.evaluate(
      (s) => {
        const el = document.querySelector(s);
        if (!el) return false;
        return getComputedStyle(el).display !== "none";
      },
      sel,
    );

  beforeAll(async () => {
    browser = await chromium.launch({ args: ["--no-proxy-server"] });
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      () => document.querySelectorAll(".ch-pill").length > 100,
      null,
      { timeout: 40_000 },
    );
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "每個圖層都有對應圖例項目（路線預設關 → 圖例亦隱藏）",
    async () => {
      const counts = await page.evaluate(() => {
        const out: Record<string, number> = {};
        for (const el of document.querySelectorAll("#map-legend [data-layer-for]")) {
          const k = (el as HTMLElement).dataset.layerFor!;
          out[k] = (out[k] ?? 0) + 1;
        }
        return out;
      });
      expect(counts.zones, "倖存區應該有圖例").toBe(1);
      expect(counts.nests, "病窩應該有圖例").toBe(1);
      expect(counts.outposts, "據點應該有圖例").toBe(1);
      expect(counts.events, "事件應該有圖例").toBe(2);
      expect(counts.detail, "地點應該有圖例").toBe(2);
      expect(counts.routes, "路線應該有圖例").toBe(1);

      // routes 預設關 → 圖例亦應該隱藏
      expect(
        await visible('[data-layer-for="routes"]'),
        "路線預設關，圖例亦應該隱藏",
      ).toBe(false);
    },
    E2E_TIMEOUT,
  );

  it(
    "關閉「病窩」→ 病窩圖例隱藏；開返 → 重新出現",
    async () => {
      expect(await visible('[data-layer-for="nests"]')).toBe(true);

      await page.click('[data-layer="nests"]', { force: true });
      await page.waitForTimeout(400);
      expect(
        await visible('[data-layer-for="nests"]'),
        "關閉病窩之後，圖例唔應該再列病窩",
      ).toBe(false);

      await page.click('[data-layer="nests"]', { force: true });
      await page.waitForTimeout(400);
      expect(
        await visible('[data-layer-for="nests"]'),
        "開返之後圖例應該重新出現",
      ).toBe(true);
    },
    E2E_TIMEOUT,
  );
});
