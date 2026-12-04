/**
 * choreography.ts — GSAP 編排（「入場」與「章節切換」）。
 *
 * 為何用 GSAP 而唔全部用 CSS
 * =========================
 * CSS 動畫係**宣告式、逐個元素**；要做「頂欄 → 章節條 → 圖鑑 → 控制項」
 * 嘅**時間軸編排**（帶 stagger、互相重疊），CSS 要寫一堆 `animation-delay`，
 * 而且中途改次序就要重算全部延遲。GSAP 一條 timeline 講清楚。
 *
 * ⚠️ 確定性（視覺回歸）
 * ====================
 * GSAP 係 JS 驅動 inline style，**唔會被 `FREEZE` CSS 凍結**。
 * 所以：
 *   1. 全部 tween 都加 `clearProps`，完成後唔留 inline style（避免指紋漂移）；
 *   2. 對外提供 `freezeMotion()`（`gsap.globalTimeline.timeScale(9999)`）——
 *      測試 helper 喺截圖前呼叫，任何進行中嘅 tween 會即刻跳到終態。
 *   3. `prefers-reduced-motion: reduce` → 完全唔建立 timeline。
 */

import gsap from "gsap";

import { prefersReducedMotion } from "./motion";

declare global {
  interface Window {
    __motionFreeze?: () => void;
  }
}

/** 測試用：令所有 GSAP tween 即時完成（之後新建嘅都一樣）。 */
export function freezeMotion(): void {
  gsap.globalTimeline.timeScale(9999);
}

/** 註冊凍結鉤子（idempotent）。 */
export function installMotionFreeze(): void {
  if (typeof window === "undefined") return;
  window.__motionFreeze = freezeMotion;
}

/** 首次載入：頂欄 → 章節條 → 圖鑑 → 圖層／地圖控制，逐層浮現。 */
export function bootChoreography(root: HTMLElement): void {
  if (prefersReducedMotion()) return;

  const tl = gsap.timeline({
    defaults: { duration: 0.4, ease: "power2.out", clearProps: "all" },
  });

  const brand = root.querySelector("#topbar .brand");
  const navs = root.querySelectorAll("#topbar .nav-btn");
  const strip = root.querySelector(".chapter-strip");
  const legend = root.querySelectorAll("#map-pane .legend-item");
  const layers = root.querySelectorAll("#map-pane .layer-toggle");
  const ctrls = root.querySelectorAll("#map-pane .map-ctrl");

  if (brand) tl.from(brand, { y: -10, opacity: 0 }, 0);
  if (navs.length) tl.from(navs, { y: -8, opacity: 0, stagger: 0.02 }, 0.05);
  if (strip) tl.from(strip, { opacity: 0, y: -6 }, 0.1);
  if (legend.length) tl.from(legend, { opacity: 0, x: -6, stagger: 0.025 }, 0.16);
  if (layers.length) tl.from(layers, { opacity: 0, x: 8, stagger: 0.025 }, 0.18);
  if (ctrls.length) tl.from(ctrls, { opacity: 0, y: 8, stagger: 0.025 }, 0.22);
}

/*
 * ⚠️ 章節切換會**高頻**發生：狀態 03 嘅測試連按 197 次 `k`。
 * 所以：
 *   · 掃光元素**重用一個**（唔可以每次 create/remove，會產生 197 次 DOM churn）；
 *   · 加 120 ms 節流（連續快速切章只保留最後幾次視覺效果）。
 * 最終狀態唔受影響（掃光係裝飾、印章會 clearProps 還原）。
 */
let sweepEl: HTMLElement | null = null;
let lastChapterFxAt = 0;

/**
 * 章節切換：章節條上掃過一道硃砂光，然後為當前 pill 落印。
 * @param strip `.chapter-strip` 元素
 * @param pill 當前章嘅 `.ch-pill`（可為 null）
 */
export function chapterTransition(strip: Element | null, pill: Element | null): void {
  if (prefersReducedMotion()) return;

  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastChapterFxAt < 120) return;
  lastChapterFxAt = now;

  if (strip) {
    if (!sweepEl) {
      sweepEl = document.createElement("span");
      sweepEl.className = "strip-sweep";
      sweepEl.setAttribute("aria-hidden", "true");
    }
    if (sweepEl.parentElement !== strip) strip.appendChild(sweepEl);
    gsap.killTweensOf(sweepEl);
    gsap.fromTo(
      sweepEl,
      { xPercent: -30, opacity: 0 },
      {
        xPercent: 130,
        opacity: 1,
        duration: 0.52,
        ease: "power2.inOut",
        onComplete: () => gsap.set(sweepEl, { opacity: 0 }),
      },
    );
  }

  if (pill) {
    gsap.killTweensOf(pill);
    gsap.fromTo(
      pill,
      { scale: 0.86, rotate: -6 },
      {
        scale: 1,
        rotate: 0,
        duration: 0.42,
        ease: "back.out(2.4)",
        clearProps: "all",
      },
    );
  }
}

/** 面板／檔案開啟：輕微下墜 + 淡入（比純 CSS 更有「放上枱」嘅重量感）。 */
export function panelIn(el: Element | null): void {
  if (prefersReducedMotion() || !el) return;
  gsap.fromTo(
    el,
    { y: 10, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.34, ease: "power2.out", clearProps: "all" },
  );
}
