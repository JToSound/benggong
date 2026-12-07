// 估算區域：點 ＋ 光暈，唔畫假邊界（2026-12-07）
//
// 背景：`radius_source !== "members"` 嘅 zone 幾何係「48 邊形近似圓」——
// 一個**推導出嚟嘅假邊界**，又大又互相重疊，係畫面密度嘅主要來源
// （用戶報「眼花撩亂」＋「範圍唔準確」）。
//
// 修法：`area` 保留喺 DOM 但完全透明（保住互動），另畫中心點 ＋ 淡光暈。
// 呢個測試鎖住：估算區域**唔可以**再有可見邊界。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("估算區域：點＋光暈", () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch({ args: ["--no-proxy-server"] });
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE_URL}/?chapter=198`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      () => document.querySelectorAll(".ch-pill").length > 100,
      null,
      { timeout: 40_000 },
    );
    await page.waitForTimeout(1200);
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "每個透明嘅 zone-area 都有對應嘅點＋光暈",
    async () => {
      const s = await page.evaluate(() => {
        const areas = [...document.querySelectorAll("#zones-layer .zone-area")];
        const invisible = areas.filter(
          (a) => Number(a.getAttribute("fill-opacity")) === 0,
        );
        return {
          total: areas.length,
          invisible: invisible.length,
          dots: document.querySelectorAll("#zones-layer .zone-dot").length,
          halos: document.querySelectorAll("#zones-layer .zone-halo").length,
        };
      });
      expect(s.total, "應該有 zone-area").toBeGreaterThan(0);
      expect(s.invisible, "應該有估算區域（透明）").toBeGreaterThan(0);
      expect(s.dots, "每個估算區域應該有一個點").toBe(s.invisible);
      expect(s.halos, "每個估算區域應該有一個光暈").toBe(s.invisible);
    },
    E2E_TIMEOUT,
  );

  it(
    "估算區域唔可以有可見描邊（唔可以假裝有邊界）",
    async () => {
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll("#zones-layer .zone-area")]
          .filter((a) => Number(a.getAttribute("fill-opacity")) === 0)
          .filter((a) => Number(a.getAttribute("stroke-opacity")) > 0).length,
      );
      expect(bad, "透明區域唔可以有描邊").toBe(0);
    },
    E2E_TIMEOUT,
  );

  it(
    "有證據嘅區域仍然畫實邊界（唔可以一刀切）",
    async () => {
      const evidenced = await page.evaluate(
        () =>
          [...document.querySelectorAll("#zones-layer .zone-area")].filter(
            (a) => Number(a.getAttribute("fill-opacity")) > 0,
          ).length,
      );
      expect(evidenced, "應該仍然有實證區域（凸包）").toBeGreaterThan(0);
    },
    E2E_TIMEOUT,
  );
});
