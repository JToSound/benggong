// 路線「最近 N 章」窗口（2026-12-07）
//
// 用戶報「眼花撩亂」。根因唔係「點畫」，而係「畫幾多歷史」——
// ch120 同時畫 3 條路線嘅完整歷史。
//
// 修法：只畫最近 40 章（`ROUTE_WINDOW_CHAPTERS`）嘅段落。
// 與 R2 時間漸變一致 —— 只係推到邏輯終點（更舊嘅唔止變淡，而係唔畫）。
//
// 呢個測試用**資料驅動**嘅方式驗證：整條線都喺窗口之前嘅路線，一個都唔應該出現。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;
const CURRENT_CHAPTER = 120;
const WINDOW = 40;

describe("路線窗口（最近 N 章）", () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch({ args: ["--no-proxy-server"] });
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE_URL}/?chapter=${CURRENT_CHAPTER}`, {
      waitUntil: "networkidle",
    });
    await page.waitForFunction(
      () => document.querySelectorAll(".ch-pill").length > 100,
      null,
      { timeout: 40_000 },
    );
    await page.click('[data-layer="routes"]', { force: true });
    await page.waitForTimeout(1200);
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "整條線喺窗口之前嘅路線，一個都唔會出現",
    async () => {
      const res = await page.evaluate(
        async ({ cur, win }) => {
          const r = await fetch("/data/public/routes.geojson");
          const d = await r.json();
          const drawn = new Set(
            [...document.querySelectorAll("#routes-layer [data-route-id]")].map((e) =>
              e.getAttribute("data-route-id"),
            ),
          );
          type Feat = { properties: { id: string; chapters_span: number[] } };
          const stale = (d.features as Feat[])
            .filter((f) => f.properties.chapters_span[1] < cur - win)
            .map((f) => f.properties.id);
          return { stale, leaked: stale.filter((id) => drawn.has(id)) };
        },
        { cur: CURRENT_CHAPTER, win: WINDOW },
      );
      expect(res.stale.length, "ch120 應該有窗口外嘅路線（測試前提）").toBeGreaterThan(0);
      expect(res.leaked, "窗口外嘅路線唔應該被畫").toEqual([]);
    },
    E2E_TIMEOUT,
  );

  it(
    "仍然有路線被畫（窗口唔可以殺清光）",
    async () => {
      const n = await page.evaluate(
        () => document.querySelectorAll("#routes-layer [data-route-id]").length,
      );
      expect(n, "ch120 仍然應該有路線").toBeGreaterThan(0);
    },
    E2E_TIMEOUT,
  );
});
