/**
 * 故事時期（period）—— 按**章節範圍**分段。
 *
 * ⚠️ 為何唔用「時期名稱」（例如「疫潮初現」「圍城」）
 * --------------------------------------------------
 * 專案紅線：唔可以捏造小說內容。時期名稱係敘事判斷，冇原文依據就係編造。
 * 所以呢度只用**可從資料驗證**嘅表示：`第 1–50 章`。
 * 將來若有經審閱嘅時期命名，只需喺 `buildPeriods` 加 `name` 欄位。
 */

export interface StoryPeriod {
  /** 穩定 id（`p0`…）。 */
  id: string;
  /** 起始章（含）。 */
  from: number;
  /** 結束章（含）。 */
  to: number;
  /** 顯示用標籤（只含章節範圍，唔含敘事命名）。 */
  label: string;
}

/**
 * 把 `1..total` 平均分成 `count` 段。
 *
 * 邊界：`total < count` 時段數會縮到 `total`（每段至少 1 章）；
 * 最後一段一定包含 `total`（唔會漏章）。
 */
export function buildPeriods(total: number, count = 4): StoryPeriod[] {
  if (!Number.isFinite(total) || total < 1) return [];
  const n = Math.max(1, Math.min(Math.floor(count), Math.floor(total)));
  const size = Math.ceil(total / n);
  const out: StoryPeriod[] = [];
  for (let i = 0; i < n; i++) {
    const from = i * size + 1;
    if (from > total) break;
    const to = Math.min(total, (i + 1) * size);
    out.push({ id: `p${i}`, from, to, label: `第 ${from}–${to} 章` });
  }
  return out;
}

/** 回傳包含 `ch` 嘅時期（唔在任何時期之內就回 `null`）。 */
export function periodOf(ch: number, periods: StoryPeriod[]): StoryPeriod | null {
  for (const p of periods) {
    if (ch >= p.from && ch <= p.to) return p;
  }
  return null;
}

/** 回傳 `ch` 所屬時期嘅索引（唔在任何時期之內就回 `-1`）。 */
export function periodIndexOf(ch: number, periods: StoryPeriod[]): number {
  for (let i = 0; i < periods.length; i++) {
    const p = periods[i];
    if (ch >= p.from && ch <= p.to) return i;
  }
  return -1;
}
