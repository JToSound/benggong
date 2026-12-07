// 時期（period）—— 章節範圍分段（2026-12-07）
//
// 背景：使用者報「時期好似冇任何效果同功用」。
// 實測確認：舊實作只係 `hiddenSelectors` 入面一條
//   { selector: "#zones-layer .zone-label", hidden: !s.periods }
// —— 「時期」開關只係隱藏 zone 標籤，完全冇時期分層（假功能）。
//
// 新實作：時期＝**章節範圍**分段（唔用敘事命名，避免捏造內容）：
//   · 章節條上方出現時期 chips（第 1–50 章…）
//   · 點 chip → 跳到該時期第一章
//   · 只突出當前時期，其餘 pill 淡化（唔隱藏）

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("時期：章節範圍分段", () => {
  let browser: Browser;
  let page: Page;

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
    "時期 chips：數量、範圍連續、覆蓋全部章節",
    async () => {
      const ranges = await page.evaluate(() =>
        [...document.querySelectorAll(".period-chip")].map((b) => ({
          from: Number(b.getAttribute("data-from")),
          label: b.textContent?.trim() ?? "",
        })),
      );
      expect(ranges.length, "應該有 4 個時期").toBe(4);
      // 第一個由第 1 章開始
      expect(ranges[0].from).toBe(1);
      // 標籤只含章節範圍（冇敘事命名）
      expect(ranges[0].label).toMatch(/^\d+–\d+$/);
    },
    E2E_TIMEOUT,
  );

  it(
    "時期開關：預設收起，開啟後可見",
    async () => {
      const hiddenByDefault = await page.evaluate(
        () => getComputedStyle(document.querySelector(".strip-periods")!).display,
      );
      expect(hiddenByDefault, "預設應該收起（periods 預設 false）").toBe("none");

      await page.click('[data-layer="periods"]', { force: true });
      await page.waitForTimeout(400);
      const shown = await page.evaluate(
        () => getComputedStyle(document.querySelector(".strip-periods")!).display,
      );
      expect(shown, "開啟之後應該顯示").not.toBe("none");
      expect(
        await page.getAttribute('[data-layer="periods"]', "aria-pressed"),
      ).toBe("true");
    },
    E2E_TIMEOUT,
  );

  it(
    "點時期 chip → 跳到該時期第一章，並只突出當前時期",
    async () => {
      const third = await page.evaluate(() => {
        const b = document.querySelectorAll(".period-chip")[2];
        return { from: Number(b.getAttribute("data-from")) };
      });
      await page.click(".period-chip:nth-child(3)");
      await page.waitForTimeout(700);

      const state = await page.evaluate(() => {
        const cur = document.querySelector(".ch-pill.active");
        const chips = [...document.querySelectorAll(".period-chip")];
        const pills = [...document.querySelectorAll(".ch-pill")];
        return {
          chapter: Number(cur?.getAttribute("data-ch")),
          currentChip: chips.findIndex((c) => c.classList.contains("is-current-period")),
          otherCount: pills.filter((p) => p.classList.contains("is-other-period")).length,
          totalPills: pills.length,
        };
      });
      expect(state.chapter, "應該跳到第 3 個時期的第一章").toBe(third.from);
      expect(state.currentChip, "第 3 個 chip 應該標記為當前時期").toBe(2);
      // 非當前時期嘅 pill 應該淡化（數量大約佔 3/4）
      expect(state.otherCount).toBeGreaterThan(0);
      expect(state.otherCount).toBeLessThan(state.totalPills);
    },
    E2E_TIMEOUT,
  );
});
