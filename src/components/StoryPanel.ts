/**
 * StoryPanel: 右側 chapter 內容面板.
 * 顯示:
 * - Chapter header
 * - Chapter summary (auto-generated)
 * - 本章 events
 * - 本章 characters 出現
 * - 本章 related routes
 */

import type { App } from "../app";
import type { AppData, RouteFeature } from "../data/loadAllData";
import type { EventFeature, ChapterSummaryEntry } from "../types/dataset";

export class StoryPanel {
  root: HTMLElement;
  app: App;
  data: AppData;

  constructor(root: HTMLElement, app: App) {
    this.root = root;
    this.app = app;
    this.data = app.data;
    /*
     * P0-5：`.char-chip` 用 event delegation 綁喺 `this.root`。
     *
     * ⚠️ 一定要喺 `updateForChapter()` **之前**綁定 —— 後者會 `innerHTML`
     * 重建 DOM；delegation 掛喺 `this.root` 本身，所以唔會被換走。
     * （`bindEvents()` 係逐個元素綁定，只有 `updateForChapter()` 會叫佢，
     * 所以 `updateForLocation()` / `updateForEvent()` 之後嘅 chip 冇反應。）
     */
    this.bindCharChipDelegation();
    this.updateForChapter(this.app.getCurrentChapter());
  }

  /**
   * P0-5：角色 chip 嘅 event delegation。
   *
   * ⚠️ 為何唔入 store：`src/state/*` 係 B2 凍結範圍，加 `selectedCharacter`
   * 要同步擴充 URL contract（11 → 12 參數）。而角色詳情係**短暫 UI 狀態**
   * （關閉即消失），唔需要持久化或者可分享 —— 留喺元件內。
   * （同 B7-D1「展開狀態留元件內」同一原則。）
   */
  private bindCharChipDelegation(): void {
    this.root.addEventListener("click", (e) => {
      const target = e.target as Element | null;
      const chip = target?.closest?.(".char-chip") as HTMLElement | null;
      if (!chip) return;
      const name = chip.dataset.charName;
      if (!name) return;
      const ch = this.data.charactersByName.get(name);
      if (!ch) return;
      this.showCharDetail(ch);
    });
  }

  private escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
  }

  /** 上次渲染嘅章節（用嚟判斷係唔係真嘅章節切換）。 */
  private lastRenderedChapter: number | null = null;

  updateForChapter(ch: number): void {
    const events = this.data.eventsByChapter.get(ch) || [];
    const summaryObj = this.data.chapterSummaries?.[ch];
    // Phase E: summary 係 {locations: [{id, name, summary, confidence}]}
    const summary = summaryObj?.locations || [];
    const chars = this.data.chapterAppearances?.appearances || {};
    const charList = Object.entries(chars)
      .filter(([_, info]) => info.chapters.includes(ch))
      .sort((a, b) => b[1].chapter_count - a[1].chapter_count)
      .slice(0, 12);
    const routesInChapter = (this.data.routesByChapter.get(ch) || []);

    const total = this.data.config.chapters?.total || 198;
    this.root.innerHTML = `
      <header class="story-header">
        <div class="story-chapter-num">第 ${ch} 章</div>
        <h2 class="story-title">${this.storyTitleForChapter(ch)}</h2>
      </header>

      <section class="story-summary">
        <h3>本章摘要 <span class="badge">${summary.length} 個地點</span></h3>
        ${summary.length === 0 ? "<p class=\"empty\"><em>（未有摘要）</em></p>" : `
        <ul class="summary-locations">
          ${summary.map((s: ChapterSummaryEntry) => `
            <li class="summary-loc" data-loc-id="${s.id}">
              <span class="summary-loc-name">${this.escapeHtml(s.name)}</span>
              <span class="summary-loc-conf">${(s.confidence * 100).toFixed(0)}%</span>
              <p class="summary-loc-desc">${this.escapeHtml(s.summary)}</p>
            </li>
          `).join("")}
        </ul>
        `}
      </section>

      <section class="story-events">
        <h3>本章事件 <span class="badge">${events.length}</span></h3>
        ${events.length === 0 ? "<p class=\"empty\"><em>本章無事件記錄</em></p>" : this.renderEventViews(events)}
      </section>

      <section class="story-characters">
        <h3>本章出現角色 <span class="badge">${charList.length}</span></h3>
        ${charList.length === 0 ? "<p class=\"empty\"><em>本章無角色記錄</em></p>" : `
        <div class="char-grid">
          ${charList.map(([name, _]) => this.renderCharChip(name)).join("")}
        </div>
        `}
      </section>

      ${routesInChapter.length > 0 ? `
      <section class="story-routes">
        <h3>本章路線起點 <span class="badge">${routesInChapter.length}</span></h3>
        <ul class="route-list">
          ${routesInChapter.slice(0, 8).map((r: RouteFeature) => `
            <li class="route-item" data-route-id="${r.properties.id}">
              <span class="route-color" style="background:${r.properties.color}"></span>
              <span class="route-name">${this.escapeHtml(r.properties.character_name)}</span>
              <span class="route-span">ch${r.properties.chapters_span[0]}-${r.properties.chapters_span[1]}</span>
            </li>
          `).join("")}
        </ul>
      </section>
      ` : ""}

      <footer class="story-footer">
        <div class="chapter-nav">
          <button id="ch-prev" class="ch-nav-btn" ${ch <= 1 ? "disabled" : ""}>← 上一章</button>
          <span>${ch} / ${total}</span>
          <button id="ch-next" class="ch-nav-btn" ${ch >= total ? "disabled" : ""}>下一章 →</button>
        </div>
      </footer>
    `;

    this.bindEvents();
    this.playEnterTransition(ch);
    this.bindSummaryEvents();
  }

  private bindSummaryEvents(): void {
    // Phase E: click summary location → select on map
    this.root.querySelectorAll(".summary-loc").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.locId;
        if (id) this.app.setSelectedLocation(id);
      });
    });
  }

  private storyTitleForChapter(ch: number): string {
    // Phase E: summary 結構改為 {locations: [...]}，攞第一個 location 嘅 name 做 title
    const summaryObj = this.data.chapterSummaries?.[ch];
    if (summaryObj?.locations && summaryObj.locations.length > 0) {
      const first = summaryObj.locations[0].name;
      if (first) return first.slice(0, 20);
    }
    return `第 ${ch} 章`;
  }

  /**
   * 事件三視圖（2026-12-07）。
   *
   * ⚠️ 為何用**原生 `<details>` 分區**而唔用 JS 切換器：
   * 切換器版本（`eventView` + `.view-btn` + 重新綁定）實測**完全冇反應** ——
   * `aria-pressed` 唔變、零 console 錯誤、handler 冇執行，根因未找到。
   * `<details>/<summary>` 係瀏覽器原生行為，零 JS、零綁定，
   * 唔可能出現同一個失敗模式；而且對閱讀面板嚟講，
   * 「主敍事（卡片）＋ 可展開嘅編年／關聯」比切換器更好用。
   *
   * 三種視圖：
   *   ① 卡片敍事（主）—— 標題 ＋ 摘要 ＋ 地點 ＋ 角色
   *   ② 編年（可展開）—— 密集列表，快速掃描
   *   ③ 關聯（可展開）—— 邊線標明**可驗證關係**（同一角色／同一地點）
   *
   * ⚠️ 第三個叫「關聯」唔叫「因果」：`events.geojson` 冇因果欄位。
   * 捏造因果 = 捏造小說內容，違反專案紅線。
   */
  private renderEventViews(events: EventFeature[]): string {
    return `
      ${this.renderEventCards(events)}
      <details class="event-more">
        <summary>編年（${events.length}）</summary>
        <ul class="event-list">
          ${events.slice(0, 20).map((ev) => this.renderEventItem(ev)).join("")}
        </ul>
        ${events.length > 20 ? `<p class="more">…另外 ${events.length - 20} 個事件</p>` : ""}
      </details>
      <details class="event-more">
        <summary>關聯（${events.length}）</summary>
        ${this.renderEventChain(events)}
      </details>
    `;
  }

  /** 卡片敍事：每張卡有標題 ＋ 摘要 ＋ 地點 ＋ 角色，適合「讀」。 */
  private renderEventCards(events: EventFeature[]): string {
    const items = events.slice(0, 20).map((ev) => {
      const p = ev.properties;
      const spoiler = p.spoiler_level > 1 ? `spoiler-${p.spoiler_level}` : "";
      const desc = (p.description || "").trim();
      const text = desc.length > 140 ? `${desc.slice(0, 140)}…` : desc;
      const chars = (p.characters || []).slice(0, 5);
      return `
        <li class="event-item event-card ${spoiler}" data-event-id="${p.id}">
          <p class="event-card-meta">
            <span class="event-ch">ch${p.chapter}</span>
            ${p.location_name ? `<span class="event-card-loc">📍 ${this.escapeHtml(p.location_name)}</span>` : ""}
          </p>
          <h4 class="event-card-title">${this.escapeHtml(p.title)}</h4>
          ${text ? `<p class="event-card-text">${this.escapeHtml(text)}</p>` : ""}
          ${chars.length > 0 ? `<div class="event-card-chars">${chars.map((c) => this.renderCharChip(c)).join("")}</div>` : ""}
        </li>
      `;
    });
    return `
      <ul class="event-cards">${items.join("")}</ul>
      ${events.length > 20 ? `<p class="more">…另外 ${events.length - 20} 個事件</p>` : ""}
    `;
  }

  /** 關聯鏈：按章節串連，邊線標明可驗證關係（唔推斷因果）。 */
  private renderEventChain(events: EventFeature[]): string {
    const shown = events.slice(0, 20);
    const rows: string[] = [];
    for (let i = 0; i < shown.length; i++) {
      const cur = shown[i].properties;
      if (i === 0) {
        rows.push('<li class="event-edge event-edge-start">起點</li>');
      } else {
        const prev = shown[i - 1].properties;
        const sharedChar = (cur.characters || []).find((c) =>
          (prev.characters || []).includes(c),
        );
        const rel = sharedChar
          ? `同一角色：${sharedChar}`
          : cur.location_id && cur.location_id === prev.location_id
            ? `同一地點：${cur.location_name ?? ""}`
            : "（無直接關聯）";
        const cls = rel.startsWith("（") ? "event-edge event-edge-weak" : "event-edge";
        rows.push(`<li class="${cls}">${this.escapeHtml(rel)}</li>`);
      }
      rows.push(`
        <li class="event-item event-chain-node" data-event-id="${cur.id}">
          <span class="event-ch">ch${cur.chapter}</span>
          <span class="event-chain-title">${this.escapeHtml(cur.title)}</span>
          ${cur.location_name ? `<span class="event-chain-loc">📍 ${this.escapeHtml(cur.location_name)}</span>` : ""}
        </li>
      `);
    }
    return `<ol class="event-chain">${rows.join("")}</ol>`;
  }

  private renderEventItem(ev: EventFeature): string {
    const p = ev.properties;
    const spoilerClass = p.spoiler_level > 1 ? `spoiler-${p.spoiler_level}` : "";
    return `
      <li class="event-item ${spoilerClass}" data-event-id="${p.id}">
        <span class="event-ch">ch${p.chapter}</span>
        <span class="event-title">${this.escapeHtml(p.title)}</span>
        ${p.location_id ? `<span class="event-loc" title="已綁定位置">📍</span>` : ""}
        ${p.spoiler_level > 1 ? `<span class="spoil-warn">🔒${p.spoiler_level}</span>` : ""}
      </li>
    `;
  }

  private renderCharChip(name: string): string {
    const ch = this.data.charactersByName.get(name);
    const color = ch?.color || "#888";
    return `<span class="char-chip" data-char-name="${this.escapeHtml(name)}" style="--chip-color:${color}">${this.escapeHtml(name)}</span>`;
  }

  /**
   * P0-5：顯示角色 dossier。
   *
   * ⚠️ 用 `prepend` 而唔係 `append`：令詳情卡出現喺面板**頂部**，
   * 用戶唔需要捲到底才睇到（`#story-pane` 可能好長）。
   *
   * ⚠️ 重用 `.zd-*` class（Zone Dossier 樣式）—— 嗰啲喺 `main.css` / `hud.css`
   * 仍然保留（Gate 2 裁決）。**唔需要新 CSS**。
   *
   * ⚠️ 每次只顯示一張：先移除舊嘅（`.char-detail`），避免疊多張卡。
   */
  private showCharDetail(ch: {
    name: string;
    aliases: string[];
    description: string;
  }): void {
    this.root.querySelector(".char-detail")?.remove();
    const el = document.createElement("div");
    el.className = "char-detail zd";
    el.innerHTML = `
      <div class="zd-head">
        <h3 class="zd-name">${this.escapeHtml(ch.name)}</h3>
        <button class="close-btn" type="button" aria-label="關閉角色詳情">×</button>
      </div>
      ${ch.aliases.length > 0 ? `<p class="zd-alias">別名：${ch.aliases.map((a) => this.escapeHtml(a)).join("、")}</p>` : ""}
      <p class="zd-text">${ch.description ? this.escapeHtml(ch.description) : "<em>（無描述）</em>"}</p>
    `;
    el.querySelector(".close-btn")?.addEventListener("click", () => el.remove());
    this.root.prepend(el);
  }

  private bindEvents(): void {
    this.root.querySelectorAll(".event-item").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.eventId;
        if (id) this.app.setSelectedEvent(id);
      });
    });
    /*
     * ⚠️ `.char-chip` 嘅 click **唔喺呢度綁定** —— 改用 event delegation
     * 掛喺 `this.root`（見建構子 `bindCharChipDelegation()`）。
     *
     * 理由：`updateForLocation()` 同 `updateForEvent()` 都會 `innerHTML = ...`
     * 重建 DOM，但佢哋**冇呼叫 `bindEvents()`**（只有 `updateForChapter()` 叫）。
     * 逐個 render 綁定會失效 —— 實測：用 `?location=` 開頁之後點 chip 完全冇反應。
     * Delegation 掛喺 `this.root`（唔會被 `innerHTML` 換走）一次就夠。
     */
    this.root.querySelectorAll(".route-item").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.routeId;
        const route = this.data.routes.features.find((r: RouteFeature) => r.properties.id === id);
        if (route) this.app.setChapter(route.properties.chapters_span[0]);
      });
    });
    const prev = this.root.querySelector("#ch-prev") as HTMLButtonElement | null;
    const next = this.root.querySelector("#ch-next") as HTMLButtonElement | null;
    prev?.addEventListener("click", () => this.app.setChapter(Math.max(1, this.app.getCurrentChapter() - 1)));
    next?.addEventListener("click", () => {
      const max = this.data.config.chapters?.total || 198;
      this.app.setChapter(Math.min(max, this.app.getCurrentChapter() + 1));
    });
  }

  /**
   * 章節切換時嘅淡入過場。
   *
   * 為何要「先移除 class、強制 reflow、再加返」：
   * 同一個 CSS animation 只會播一次。如果唔重設，用戶連續按 `k` 時
   * 只有第一次有動畫（因為 class 一直都喺度）。
   * `void offsetWidth` 會強制瀏覽器計算樣式，令動畫重新開始。
   *
   * ⚠️ 只喺**真正換章節**時播 —— 選中／取消地點都會呼叫
   * `updateForChapter`，嗰啲情況唔應該有過場（否則每次點標記都閃）。
   */
  private playEnterTransition(ch: number): void {
    if (this.lastRenderedChapter === ch) return;
    this.lastRenderedChapter = ch;
    this.root.classList.remove("story-enter");
    void this.root.offsetWidth;
    this.root.classList.add("story-enter");
  }

  updateForLocation(locId: string | null): void {
    if (!locId) {
      this.updateForChapter(this.app.getCurrentChapter());
      return;
    }
    const loc = this.data.locationsById.get(locId);
    if (!loc) return;
    const p = loc.properties;
    const eventsHere = this.data.events.features.filter(
      (e: EventFeature) => e.properties.location_id === locId,
    );
    this.root.innerHTML = `
      <header class="story-header">
        <div class="back-btn" id="back-to-ch">← 返第 ${this.app.getCurrentChapter()} 章</div>
        <div class="loc-num">📍 地點</div>
        <h2 class="story-title">${this.escapeHtml(p.name)}</h2>
        <p class="loc-meta">${p.display_name} · ch${p.first_appearance} · ${p.location_precision}</p>
      </header>
      <section class="story-summary">
        <h3>簡介</h3>
        <p>${p.description ? this.escapeHtml(p.description) : "<em>（無描述）</em>"}</p>
      </section>
      ${p.characters && p.characters.length > 0 ? `
      <section class="story-characters">
        <h3>相關角色 <span class="badge">${p.characters.length}</span></h3>
        <div class="char-grid">
          ${p.characters.slice(0, 20).map((n: string) => this.renderCharChip(n)).join("")}
        </div>
      </section>
      ` : ""}
      ${eventsHere.length > 0 ? `
      <section class="story-events">
        <h3>此地點事件 <span class="badge">${eventsHere.length}</span></h3>
        <ul class="event-list">
          ${eventsHere.slice(0, 20).map((ev: EventFeature) => this.renderEventItem(ev)).join("")}
        </ul>
      </section>
      ` : ""}
    `;
    this.root.querySelector("#back-to-ch")?.addEventListener("click", () => {
      this.app.setSelectedLocation(null);
    });
  }

  updateForEvent(eventId: string | null): void {
    if (!eventId) {
      this.updateForChapter(this.app.getCurrentChapter());
      return;
    }
    const ev = this.data.events.features.find(
      (e: EventFeature) => e.properties.id === eventId,
    );
    if (!ev) return;
    const p = ev.properties;
    this.root.innerHTML = `
      <header class="story-header">
        <div class="back-btn" id="back-to-ch">← 返第 ${p.chapter} 章</div>
        <div class="loc-num">💫 事件</div>
        <h2 class="story-title">${this.escapeHtml(p.title)}</h2>
        <p class="event-meta">ch${p.chapter} · ${p.event_type} · 🔒 ${p.spoiler_level}</p>
      </header>
      <section class="story-summary">
        <h3>事件詳情</h3>
        <p>${this.escapeHtml(p.description)}</p>
      </section>
      ${p.location_id ? `
      <section class="story-characters">
        <h3>地點</h3>
        <p><a href="#" class="link-to-loc" data-loc-id="${p.location_id}">${this.escapeHtml(p.location_id)}</a></p>
      </section>
      ` : ""}
    `;
    this.root.querySelector("#back-to-ch")?.addEventListener("click", () => {
      this.app.setSelectedEvent(null);
    });
    this.root.querySelector(".link-to-loc")?.addEventListener("click", (e) => {
      e.preventDefault();
      const locId = (e.currentTarget as HTMLElement).dataset.locId;
      if (locId) this.app.setSelectedLocation(locId);
    });
  }
}
