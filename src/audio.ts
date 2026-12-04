/**
 * audio.ts — 零資產環境音（WebAudio 即時合成）。
 *
 * 為何唔用音檔
 * ============
 * 一段 30 秒 loop 嘅雨聲 mp3 至少 300 KB，而且會 loop 出「接縫」。
 * 用 WebAudio 合成：**0 KB 資產**、無限長、無接縫、可即時調參。
 *
 * 三層聲景（全部低音量，預設關閉）
 *   · 雨：白噪 → bandpass（1.2 kHz, Q 0.6）→ 慢速 LFO 微調音量
 *   · 低頻：43 Hz + 47 Hz 正弦（拍頻）→ lowpass 120 Hz → 潛意識壓迫感
 *   · 蓋章：短噪 burst（60 ms）＋ 70 Hz 正弦「咚」
 *
 * ⚠️ 一定要使用者手勢先開（autoplay policy）——所以預設關，由 `#btn-sound` 開。
 * ⚠️ 唔會影響任何測試：唔呼叫 `enable()` 就完全冇 AudioContext。
 */

const STORAGE_KEY = "binggang.audio";

type Ctx = AudioContext;

export class AmbientAudio {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private enabled = false;

  /** 瀏覽器支援？（SSR / 舊環境 → false） */
  static isSupported(): boolean {
    if (typeof window === "undefined") return false;
    return "AudioContext" in window || "webkitAudioContext" in window;
  }

  /** 上次選擇（預設關）。 */
  static remembered(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  /** 必須喺使用者手勢（click）之內呼叫。 */
  async enable(): Promise<void> {
    if (this.enabled) return;
    if (!AmbientAudio.isSupported()) return;
    try {
      if (!this.ctx) this.ctx = this.createGraph();
      if (!this.ctx) return;
      await this.ctx.resume();
      this.enabled = true;
      this.ramp(1);
      this.persist(true);
    } catch {
      /* 靜默失敗：音效係 enhancement，唔可以阻擋任何功能 */
    }
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.ramp(0);
    this.persist(false);
  }

  toggle(): void {
    if (this.enabled) this.disable();
    else void this.enable();
  }

  /** 蓋章聲（章節切換時）。未啟用 → no-op。 */
  stamp(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.enabled) return;
    const now = ctx.currentTime;

    // 低頻「咚」
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(74, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.5, now + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    thump.connect(thumpGain).connect(master);
    thump.start(now);
    thump.stop(now + 0.24);

    // 紙張摩擦（短噪）
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    src.connect(hp).connect(g).connect(master);
    src.start(now);
  }

  private persist(on: boolean): void {
    try {
      localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
    } catch {
      /* 私隱模式 */
    }
  }

  private ramp(target: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, target * 0.5),
      now + 1.2,
    );
  }

  /** 建立節點圖（只做一次）。 */
  private createGraph(): Ctx | null {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();

    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // ── 雨：2 秒白噪 loop → bandpass ──────────────────────────────
    const len = Math.floor(ctx.sampleRate * 2);
    const noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1200;
    bp.Q.value = 0.6;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.12;

    // 慢速 LFO 令雨聲有起伏（唔會死板）
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(rainGain.gain);

    src.connect(bp).connect(rainGain).connect(master);
    src.start();
    lfo.start();

    // ── 低頻壓迫感：43 + 47 Hz 拍頻 ──────────────────────────────
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.06;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 120;
    lp.connect(rumbleGain).connect(master);

    for (const f of [43, 47]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      o.connect(lp);
      o.start();
    }

    this.master = master;
    return ctx;
  }
}

let singleton: AmbientAudio | null = null;

/** 全 app 共用一個實例（唔呼叫 `enable()` 就唔會有 AudioContext）。 */
export function getAmbient(): AmbientAudio {
  singleton ??= new AmbientAudio();
  return singleton;
}
