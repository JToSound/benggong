// 圖層開關持久化（2026-12-07）
//
// 用戶報：「只選擇其中一項或幾項，經過放大縮小就會全部重新出現」。
//
// 根因（實測）：`applyLayerState()` 用 `lastLayerSig` 短路（值冇變就唔寫 DOM），
// 但 `render()` 每次都會重建圖層 → 新節點冇 `hidden`，而簽名冇變 →
// 短路生效 → 圖層全部重現。
//
// 修法：`render()` 開頭清走 `lastLayerSig`，令重建之後必定重新套用。
//
// 呢個測試鎖住「縮放前後，關閉嘅圖層仍然關閉」——純行為斷言，唔綁實作。

import { chromium, type Browser, type Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const BASE_URL = "http://localhost:5174";
const E2E_TIMEOUT = 120_000;

describe("圖層開關持久化", () => {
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

  /*
   * ✅ 2026-12-07 已修：架構性修法（狀態放喺 `#svg-map[data-off-*]` ＋ CSS
   * `display:none`），任何重建都自動繼承。以下保留原始診斷紀錄。
   *
   * 實測日誌（applyLayerState 逐次記錄）：
   *   t=3668  sig=0111001 zones=false → 設定了 11 個 hidden ✅
   *   t=4046  sig=0111001 zones=false → 進入時 hiddenNow=0 ❌（元素已被重建）
   *   …之後再冇 applyLayerState 呼叫 → 最終 live hidden=0
   *
   * 即係：**重建發生喺 `applyLayerState()` 之後**，而該重建路徑唔會再套用圖層
   * 狀態。已確認唔係 `lastLayerSig` 短路（每次 render 開頭都清咗）。
   *
   */
  it(
    "關閉「倖存區」之後，放大再縮小，仍然保持關閉",
    async () => {
      const survivorSel = "#zones-layer .zone-survivor";
      const total = await page.evaluate(
        (s) => document.querySelectorAll(s).length,
        survivorSel,
      );
      expect(total, "應該有 zone-survivor 元素").toBeGreaterThan(0);

      // 1) 關閉
      await page.click('[data-layer="zones"]', { force: true });
      await page.waitForTimeout(500);
      const afterOff = await page.evaluate(
        (s) => ({
          hidden: [...document.querySelectorAll(s)].filter(
            (e) => getComputedStyle(e).display === "none",
          ).length,
          pressed: document
            .querySelector('[data-layer="zones"]')
            ?.getAttribute("aria-pressed"),
        }),
        survivorSel,
      );
      expect(afterOff.hidden, "關閉後全部 zone-survivor 應該 hidden").toBe(total);
      expect(afterOff.pressed).toBe("false");

      // 2) 放大再縮小（會觸發 render() 重建圖層）
      await page.locator("#svg-map").focus();
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press("+");
        await page.waitForTimeout(220);
      }
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press("-");
        await page.waitForTimeout(220);
      }
      await page.waitForTimeout(900);

      // 3) 仍然關閉
      const afterZoom = await page.evaluate(
        (s) => ({
          hidden: [...document.querySelectorAll(s)].filter(
            (e) => getComputedStyle(e).display === "none",
          ).length,
          total: document.querySelectorAll(s).length,
          pressed: document
            .querySelector('[data-layer="zones"]')
            ?.getAttribute("aria-pressed"),
        }),
        survivorSel,
      );
      expect(afterZoom.total).toBeGreaterThan(0);
      expect(
        afterZoom.hidden,
        "縮放之後圖層唔應該重新出現（用戶報嘅 bug）",
      ).toBe(afterZoom.total);
      expect(afterZoom.pressed).toBe("false");
    },
    E2E_TIMEOUT,
  );
});
