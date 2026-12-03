#!/usr/bin/env python3
"""C 項全鏈重建：可重跑嘅「重建 → 殘餘偏差」帳目。

為何要有呢個檔
==============
`characters.json` **唔可以由現時輸入完整重現** —— 呢個結論喺 Gate 2
（`docs/progress/gate-2-zero-manual-review.md` §3.2）同 C 項報告
（`c-characters-reproducibility.md` §2.3）都已經實測過，但**兩次都係一次性
人手量度**（`artifacts/gate2/gen_probe.py` 之類）→ 冇守衛。

本腳本將佢變成**可重跑、可稽核**嘅帳目：

    產生器（`--merge-decisions`：合併決定前移）→ provisional
    ↓ 逐 id 對照
    凍結 `data/public/characters.json`

並將每一條差異**歸類**：
  · `absorbed_as_alias`：個名已經喺凍結檔嘅 aliases → 即「本來就應該合併」；
  · `unexplained`：兩邊都對唔上 → 真正嘅輸入 skew。

⚠️ 殘餘（2026-10-16 第五輪實測）＝ **0 extra ＋ 0 missing** —— **id 集合完全相同**。
⚠️ 但**仍然唔可以 byte-level 重建** —— 327 條之中 326 條逐 byte 一樣，只剩
`主角` 一條喺 `aliases`／`chapter_refs`／`description` 有差異（凍結版帶有歷史
enrichment：額外 8 個 legacy alias 同更多章節）。詳見 `c5-*` 報告。

歷史：
  · 第四輪（2026-10-12）：4 extra ＋ 1 missing → 0 extra ＋ 1 missing。
  · 第三輪（2026-10-11）：4 extra ＋ 1 missing。

用法：
    python scripts/verify_characters_rebuild.py
    python scripts/verify_characters_rebuild.py --json <out.json> --fail-on-unexpected
"""

from __future__ import annotations

import argparse
import contextlib
import hashlib
import io
import json
import sys
import tempfile
from pathlib import Path
from typing import Any

REPO = Path(__file__).resolve().parent.parent
FROZEN = REPO / "data" / "public" / "characters.json"
DECISIONS = REPO / "data" / "private" / "review" / "character-merge-decisions.json"

#: 已量測、已解釋嘅殘餘（**唯一真相來源**：`tests/test_characters_full_rebuild.py` 讀呢度）。
#:
#: ⚠️ 2026-10-16 第五輪：殘餘清零 —— **id 集合同凍結檔完全一致**（327 = 327，
#: `id_hash` 相同）。做法：把「老師／攻擊學老師／攻擊學病者老師」嘅合併由
#: `manual-resolutions.json` 嘅 `merge_routes`（只有產生器用）搬入
#: `character-merge-decisions.json`（兩個呼叫者都用）→ 凍結檔終於合併到，
#: 由 330 變 327。
#:
#: 歷史：
#:   · 第四輪（2026-10-12）：4 extra ＋ 1 missing → 0 extra ＋ 1 missing
#:   · 第三輪（2026-10-11）：4 extra ＋ 1 missing（其中 3 條係「鳥嘴」系列）
EXPECTED_EXTRA: dict[str, str] = {}
EXPECTED_MISSING: dict[str, str] = {}


def _id_hash(ids: set[str]) -> str:
    return hashlib.sha256("\n".join(sorted(ids)).encode("utf-8")).hexdigest()


def rebuild(
    out_dir: Path, review_dir: Path, decisions: Path | None
) -> tuple[list[dict[str, Any]], str]:
    """跑一次產生器（沙盒目錄）→ 回傳 (characters, 產生器輸出 tail)。"""
    import build_public_dataset as bpd  # noqa: PLC0415（要 scripts/ 喺 sys.path）

    argv = [
        "--force",
        "--out-dir",
        str(out_dir),
        "--private-review-dir",
        str(review_dir),
    ]
    if decisions is not None:
        argv += ["--merge-decisions", str(decisions)]
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        rc = bpd.main(argv)
    if rc != 0:
        raise SystemExit(f"產生器 exit {rc}")
    chars = json.loads((out_dir / "characters.json").read_text(encoding="utf-8"))
    return chars, "\n".join(buf.getvalue().splitlines()[-4:])


def build_ledger(rebuilt: list[dict[str, Any]], frozen: list[dict[str, Any]]) -> dict[str, Any]:
    """逐 id 對照，並將差異歸類。"""
    r_ids = {c["id"] for c in rebuilt}
    f_ids = {c["id"] for c in frozen}
    r_names = {c["id"]: c["name"] for c in rebuilt}
    f_names = {c["id"]: c["name"] for c in frozen}
    f_aliases = {a for c in frozen for a in (c.get("aliases") or [])}

    extra = sorted(r_ids - f_ids, key=lambda i: r_names[i])
    missing = sorted(f_ids - r_ids, key=lambda i: f_names[i])

    # 共同 id 嘅**欄位級**差異（id 集合一致之後，呢個就係剩低嘅真實距離）。
    r_by_id = {c["id"]: c for c in rebuilt}
    f_by_id = {c["id"]: c for c in frozen}
    per_field: dict[str, int] = {}
    diff_ids: list[str] = []
    for i in sorted(r_ids & f_ids):
        a, b = r_by_id[i], f_by_id[i]
        keys = set(a) | set(b)
        if any(a.get(k) != b.get(k) for k in keys):
            diff_ids.append(i)
            for k in keys:
                if a.get(k) != b.get(k):
                    per_field[k] = per_field.get(k, 0) + 1

    return {
        "rebuilt_count": len(rebuilt),
        "frozen_count": len(frozen),
        "rebuilt_id_hash": _id_hash(r_ids),
        "frozen_id_hash": _id_hash(f_ids),
        "id_sets_equal": r_ids == f_ids,
        "extra": [
            {
                "id": i,
                "name": r_names[i],
                "absorbed_as_alias": r_names[i] in f_aliases,
                "expected": r_names[i] in EXPECTED_EXTRA,
            }
            for i in extra
        ],
        "missing": [
            {"id": i, "name": f_names[i], "expected": i in EXPECTED_MISSING} for i in missing
        ],
        #: 欄位級差異（id 一致時仍然存在嘅內容距離）
        "field_divergence": {
            "records_with_any_diff": len(diff_ids),
            "names": [f_names.get(i) or r_names.get(i) for i in diff_ids],
            "per_field": dict(sorted(per_field.items(), key=lambda kv: -kv[1])),
        },
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="characters.json 全鏈重建帳目")
    ap.add_argument("--json", help="將帳目寫入呢個檔案")
    ap.add_argument(
        "--fail-on-unexpected",
        action="store_true",
        help="如果殘餘同已記錄嘅 baseline 唔一致就 exit 1",
    )
    ap.add_argument("--no-merge", action="store_true", help="唔套用合併決定（對照用）")
    args = ap.parse_args()

    frozen = json.loads(FROZEN.read_text(encoding="utf-8"))
    use_merge = not args.no_merge and DECISIONS.exists()

    print("=== characters.json 全鏈重建帳目 ===")
    print(f"  凍結：{len(frozen)} 條（id_hash {_id_hash({c['id'] for c in frozen})[:16]}）")
    if not use_merge:
        print("  ⚠️ 冇套用合併決定（決定檔唔存在或者 --no-merge）")

    with tempfile.TemporaryDirectory(prefix="bg-rebuild-") as td:
        tmp = Path(td)
        rebuilt, tail = rebuild(
            tmp / "public", tmp / "review", DECISIONS if use_merge else None
        )

    led = build_ledger(rebuilt, frozen)
    led["merge_decisions_applied"] = use_merge
    led["generator_tail"] = tail

    print(f"  重建：{led['rebuilt_count']} 條（id_hash {led['rebuilt_id_hash'][:16]}）")
    print(f"  id 集合相同：{led['id_sets_equal']}")
    print(f"  extra（重建有、凍結冇）：{len(led['extra'])}")
    for e in led["extra"]:
        mark = "（已併入 aliases）" if e["absorbed_as_alias"] else "（⚠️ 完全對唔上）"
        exp = "✓ 已記錄" if e["expected"] else "❌ 未記錄"
        print(f"    · {e['name']:10s} {mark} {exp}")
    print(f"  missing（凍結有、重建冇）：{len(led['missing'])}")
    for m in led["missing"]:
        exp = "✓ 已記錄" if m["expected"] else "❌ 未記錄"
        print(f"    · {m['name']:10s} {exp}")

    fd = led["field_divergence"]
    print(f"  欄位級差異（id 相同嘅記錄）：{fd['records_with_any_diff']} 條")
    for nm in fd["names"]:
        print(f"    · {nm}")
    if fd["per_field"]:
        print(f"    逐欄位：{fd['per_field']}")

    unexpected = [e["name"] for e in led["extra"] if not e["expected"]]
    unexpected += [m["name"] for m in led["missing"] if not m["expected"]]
    led["unexpected"] = unexpected

    if args.json:
        Path(args.json).write_text(
            json.dumps(led, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        print(f"\n帳目：{args.json}")

    if args.fail_on_unexpected and unexpected:
        print(f"\n❌ 有未記錄嘅殘餘：{unexpected}", file=sys.stderr)
        return 1
    fd = led["field_divergence"]
    print(
        f"\n✅ id 集合同凍結檔一致（{led['frozen_count']} 條）；"
        f"只剩 {fd['records_with_any_diff']} 條有欄位級差異"
        f"（{fd['names'] or '—'}）—— 見報告 §已知限制"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
