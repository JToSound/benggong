"""事件↔角色連結（L-5）守衛 —— 產生器要**自己**填連結。

為何要有呢個檔
==============
2026-10-16 之前，`build_public_dataset.py` 產生嘅 `events.geojson` /
`timeline.json` 嘅 `characters` **永遠係空陣列**（1,796/1,796）。連結只由
一支**獨立**後處理腳本 `link_event_characters.py` 填 —— 即係要靠人記得跑。

後果（實測）：
  · 凍結 `events.geojson` 有 **1,501/1,796** 條連結，provisional 只有 **0**；
  · 所以 `propagate_references_inplace()` 喺 provisional 上**永遠命中 0 處**
    → 「全鏈重建」根本唔可能（呢個就係 L-5 嘅根因）。

修復：將規則抽出 `scripts/event_character_links.py`（唯一實作），
`build_public_dataset.py` 喺**合併之前**自己填連結 → 之後合併會真正改寫
嗰啲 id（實測 44 處），兩個步驟都被行使到。

本檔鎖住：
  1. 產生器真係填連結（唔係 0）；
  2. 連結**唔會**指向唔存在嘅角色（引用完整性）；
  3. `timeline` 同 `events` 嘅連結一致；
  4. 規則只有一份實作；
  5. 代名詞／類型詞（老師／主角／敘事者）唔會被當識別名。
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
CANDIDATES = REPO / "data" / "private" / "evidence" / "candidates.jsonl"
DECISIONS = REPO / "data" / "private" / "review" / "character-merge-decisions.json"
PUBLIC = REPO / "data" / "public"

sys.path.insert(0, str(REPO / "scripts"))
import build_public_dataset as bpd  # noqa: E402
import event_character_links as ecl  # noqa: E402

pytestmark = pytest.mark.skipif(
    not CANDIDATES.exists(),
    reason="需要私有 data/private/evidence/candidates.jsonl（唔喺 CI 環境）",
)


@pytest.fixture(scope="module")
def built() -> Path:
    """跑一次產生器（已套合併）→ 回傳輸出目錄。"""
    td = Path(tempfile.mkdtemp(prefix="bg-eclinks-"))
    out, review = td / "public", td / "review"
    argv = ["--force", "--out-dir", str(out), "--private-review-dir", str(review)]
    if DECISIONS.exists():
        argv += ["--merge-decisions", str(DECISIONS)]
    assert bpd.main(argv) == 0
    return out


def _load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def test_generator_populates_event_character_links(built: Path) -> None:
    """⭐ 產生器要自己填連結（唔可以再係 0/1796）。"""
    ev = _load(built / "events.geojson")["features"]
    linked = sum(1 for f in ev if f["properties"].get("characters"))
    assert linked > 0, "產生器冇填任何 event→character 連結（L-5 回歸）"
    # 實測 1,494/1,796（82%）；設一個保守下界防止靜默退化
    assert linked > len(ev) * 0.5, f"連結率太低：{linked}/{len(ev)}"


def test_generator_populates_timeline_character_links(built: Path) -> None:
    """timeline 亦要填（而且 timeline 記錄要有 `title`，否則分類會唔一致）。"""
    tl = _load(built / "timeline.json")
    linked = sum(1 for t in tl if t.get("characters"))
    assert linked > len(tl) * 0.5, f"timeline 連結率太低：{linked}/{len(tl)}"
    assert all("title" in t for t in tl), "timeline 記錄必須有 title（同 event 一致）"


def test_links_reference_existing_characters(built: Path) -> None:
    """⭐ 引用完整性：連結唔可以指向唔存在嘅角色 id。"""
    ids = {c["id"] for c in _load(built / "characters.json")}
    ev = _load(built / "events.geojson")["features"]
    tl = _load(built / "timeline.json")
    dangling_ev = {x for f in ev for x in (f["properties"].get("characters") or [])} - ids
    dangling_tl = {x for t in tl for x in (t.get("characters") or [])} - ids
    assert dangling_ev == set(), f"events 有斷鏈：{sorted(dangling_ev)[:10]}"
    assert dangling_tl == set(), f"timeline 有斷鏈：{sorted(dangling_tl)[:10]}"


def test_timeline_and_events_links_agree(built: Path) -> None:
    """⭐ timeline 同 events 對同一事件嘅角色集合要一致。"""
    ev = _load(built / "events.geojson")["features"]
    tl = _load(built / "timeline.json")
    ev_by_id = {f["properties"]["id"]: f["properties"] for f in ev}
    mismatch = [
        t["id"]
        for t in tl
        if t.get("event_id") in ev_by_id
        and set(t.get("characters") or []) != set(ev_by_id[t["event_id"]].get("characters") or [])
    ]
    assert mismatch == [], f"timeline↔events 唔一致：{mismatch[:10]}"


def test_link_rule_has_a_single_implementation() -> None:
    """⭐ 規則只有一份實作（`event_character_links.py`）。

    `link_event_characters.py` 唔可以再自己定義 `classify_roles` ——
    要由共用模組匯入（同 `character_merge_core.py` 嘅理由一樣）。
    """
    core = REPO / "scripts" / "event_character_links.py"
    assert core.exists(), "缺少共用模組 scripts/event_character_links.py"
    core_src = core.read_text(encoding="utf-8")
    for fn in ("def build_index(", "def classify_roles(", "def is_usable_name("):
        assert fn in core_src

    for name in ("link_event_characters.py", "build_public_dataset.py"):
        src = (REPO / "scripts" / name).read_text(encoding="utf-8")
        assert "from event_character_links import" in src, f"{name} 應該用共用模組"
        assert "def classify_roles(" not in src, f"{name} 唔應該再自己實作 classify_roles"


def test_pronouns_and_type_words_are_not_identifiers() -> None:
    """代名詞／角色類型詞唔可以當識別名（否則幾乎每條事件都「命中」）。"""
    for bad in ("我", "你", "佢", "主角", "敘事者", "老師", "醫生"):
        assert not ecl.is_usable_name(bad), f"「{bad}」唔應該可以用嚟比對"
    # 但單個拉丁字母要容許（主角別名「M」）
    assert ecl.is_usable_name("M")
    assert ecl.is_usable_name("夏晴")


def test_frozen_public_data_links_are_intact() -> None:
    """凍結公開資料嘅連結亦要冇斷鏈（防有人改 characters.json 之後唔重跑連結）。"""
    if not (PUBLIC / "characters.json").exists():
        pytest.skip("冇凍結公開資料")
    ids = {c["id"] for c in _load(PUBLIC / "characters.json")}
    ev = _load(PUBLIC / "events.geojson")["features"]
    dangling = {x for f in ev for x in (f["properties"].get("characters") or [])} - ids
    assert dangling == set(), f"凍結 events.geojson 有斷鏈：{sorted(dangling)[:10]}"
