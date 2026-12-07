// 事件三視圖（2026-12-07）
//
// 用戶要求「事件應該用更加好嘅敘事方式」並選擇三個方向全做。
// 實作方式：卡片（主，always visible）＋ 編年／關聯（原生 <details> 可展開）。
//
// ⚠️ 為何唔用 JS 切換器：切換器版本實測完全冇反應（handler 冇執行、零錯誤、
// 根因未找到）。<details> 係瀏覽器原生行為，零 JS、零綁定。
//
// ⚠️ 第三個叫「關聯」唔叫「因果」：events.geojson 冇因果欄位，
// 邊線只標可驗證關係（同一角色／同一地點）。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("事件三視圖", () => {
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
  });

  afterAll(async () => {
    await browser.close();
  });

  it(
    "三種視圖同時存在：卡片（主）＋ 編年 ＋ 關聯",
    async () => {
      const s = await page.evaluate(() => ({
        cards: document.querySelectorAll(".event-cards").length,
        details: document.querySelectorAll("details.event-more").length,
        summaries: [...document.querySelectorAll("details.event-more > summary")].map(
          (x) => (x.textContent || "").trim(),
        ),
        chain: document.querySelectorAll(".event-chain").length,
        list: document.querySelectorAll(".event-list").length,
      }));
      expect(s.cards, "卡片視圖應該存在（主）").toBe(1);
      expect(s.details, "應該有兩個可展開分區").toBe(2);
      expect(s.summaries[0]).toMatch(/^編年/);
      expect(s.summaries[1]).toMatch(/^關聯/);
      expect(s.chain, "關聯鏈應該喺 DOM 內（即使摺疊）").toBe(1);
      expect(s.list, "編年列表應該喺 DOM 內").toBe(1);
    },
    E2E_TIMEOUT,
  );

  it(
    "關聯鏈嘅邊線只標可驗證關係（唔假稱因果）",
    async () => {
      const edges = await page.evaluate(() =>
        [...document.querySelectorAll(".event-edge")].map((e) =>
          (e.textContent || "").trim(),
        ),
      );
      expect(edges.length).toBeGreaterThan(0);
      expect(edges[0], "第一條邊線係起點").toBe("起點");
      for (const t of edges.slice(1)) {
        expect(t, `邊線文字唔應該係因果推斷：${t}`).toMatch(
          /^(同一角色：|同一地點：|（無直接關聯）)/,
        );
      }
    },
    E2E_TIMEOUT,
  );

  it(
    "原生 <details> 可以展開（零 JS）",
    async () => {
      const before = await page.evaluate(
        () => (document.querySelector("details.event-more") as HTMLDetailsElement).open,
      );
      expect(before, "預設應該摺疊").toBe(false);
      // summary 嘅 click 係原生行為，唔經任何 JS handler
      await page.evaluate(() =>
        (document.querySelector("details.event-more > summary") as HTMLElement).click(),
      );
      await page.waitForTimeout(200);
      const after = await page.evaluate(
        () => (document.querySelector("details.event-more") as HTMLDetailsElement).open,
      );
      expect(after, "點 summary 之後應該展開").toBe(true);
    },
    E2E_TIMEOUT,
  );
});
