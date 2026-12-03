#!/usr/bin/env python3
"""填充 `events.characters` 同 `timeline.characters`（對**已凍結**公開資產）。

背景
====
實測 `events.geojson` 嘅 `characters` 欄位 **1,796 條全部係空陣列**，
`timeline.json` 亦係 0/1,796。即係事件／時間線同角色之間**完全冇連結** ——
「某角色喺邊幾章出現過邊啲事件」呢類查詢做唔到。

⚠️ 2026-10-16：邏輯已抽出做 **`scripts/event_character_links.py`**（唯一實作）。
`build_public_dataset.py` 而家**自己**會填連結（L-5 修復），所以本腳本
只係用嚟對**已凍結**嘅公開資產補連結（歷史做法，保留 CLI）。
證據規則見共用模組嘅 docstring。

用法：
    python scripts/link_event_characters.py --dry-run
    python scripts/link_event_characters.py
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
PUBLIC = REPO / "data" / "public"
LOG = REPO / "data" / "private" / "review" / "event-character-links.json"

# ⚠️ 要將 `scripts/` 放入 sys.path —— 否則「用檔案路徑 import 呢支腳本」
# （測試會咁做）時 `event_character_links` 會搵唔到（實測 ModuleNotFoundError）。
sys.path.insert(0, str(Path(__file__).resolve().parent))

# ⚠️ 邏輯係**共用**嘅（`scripts/event_character_links.py`）——
# `build_public_dataset.py` 用同一份實作。兩份實作 = 兩套真相。
from event_character_links import (  # noqa: E402
    build_index,
    chapters_by_id,
    link_event_features_inplace,
    link_records_inplace,
)


def main() -> int:
    ap = argparse.ArgumentParser(description="填充事件／時間線嘅角色連結")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    chars = json.loads((PUBLIC / "characters.json").read_text(encoding="utf-8"))
    idx = build_index(chars)
    chap_by_id = chapters_by_id(chars)
    print(f"角色 {len(chars)} 個；可用名稱／別名 {len(idx)} 個")

    # ---- events ----
    ev_path = PUBLIC / "events.geojson"
    events = json.loads(ev_path.read_text(encoding="utf-8"))
    dist: Counter[int] = link_event_features_inplace(events["features"], idx, chap_by_id)
    n_linked = sum(1 for f in events["features"] if f["properties"].get("characters"))
    role_dist: Counter[str] = Counter()
    for f in events["features"]:
        role_dist.update((f["properties"].get("character_roles") or {}).values())
    print("\n=== events ===")
    print(
        f"  有角色連結：{n_linked} / {len(events['features'])}"
        f"（{n_linked / len(events['features']) * 100:.1f}%）"
    )
    print(f"  每個事件嘅角色數分佈（5 = 5+）：{dict(sorted(dist.items()))}")
    print(f"  身份分佈：{dict(role_dist)}")

    # ---- timeline ----
    tl_path = PUBLIC / "timeline.json"
    tl = json.loads(tl_path.read_text(encoding="utf-8"))
    dist2: Counter[int] = link_records_inplace(tl, idx, chap_by_id)
    n_linked2 = sum(1 for t in tl if t.get("characters"))
    print("\n=== timeline ===")
    print(f"  有角色連結：{n_linked2} / {len(tl)}（{n_linked2 / len(tl) * 100:.1f}%）")

    # ---- 一致性：timeline 同 events 應該一致 ----
    ev_by_id = {f["properties"]["id"]: f["properties"] for f in events["features"]}
    mismatch = [
        t["id"]
        for t in tl
        if t.get("event_id") in ev_by_id
        and set(t.get("characters") or []) != set(ev_by_id[t["event_id"]].get("characters") or [])
    ]
    print("\n=== 一致性 ===")
    print(f"  timeline 同 events 角色唔一致：{len(mismatch)}")

    if args.dry_run:
        print("\n（--dry-run：冇寫入）")
        return 0

    ev_path.write_text(json.dumps(events, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tl_path.write_text(json.dumps(tl, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    LOG.write_text(
        json.dumps(
            {
                "applied_at": _dt.date.today().isoformat(),
                "events": {
                    "linked": n_linked,
                    "total": len(events["features"]),
                    "distribution": {str(k): v for k, v in sorted(dist.items())},
                    "roles": dict(role_dist),
                },
                "timeline": {
                    "linked": n_linked2,
                    "total": len(tl),
                    "distribution": {str(k): v for k, v in sorted(dist2.items())},
                },
                "mismatch": len(mismatch),
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"\n寫入 {ev_path}")
    print(f"寫入 {tl_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
