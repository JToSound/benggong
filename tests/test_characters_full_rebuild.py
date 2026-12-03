"""C 項全鏈重建：把「重建 → 殘餘偏差」鎖成**可重跑斷言**。

為何要有呢個檔
==============
`characters.json` **唔可以由現時輸入完整重現** —— 呢個結論喺 Gate 2
（`docs/progress/gate-2-zero-manual-review.md` §3.2：「再套用 merge_characters
決定 → 333（仍然差 3）」）同 C 項報告（`c-characters-reproducibility.md` §2.3）
都實測過，但**兩次都係一次性人手量度** → 冇守衛。

本檔將佢變成**永久守衛**：如果將來有人改咗輸入／決定檔／產生器，
令殘餘**增加**或者**改變形狀**，呢度會即刻變紅。

⚠️ 刻意**唔**斷言「byte-level 相同」—— 實測仍然唔可能（`主角` 一條有欄位級差異）。
斷言嘅係「**id 集合完全相同**，而且剩低嘅欄位差異只有已記錄嘅 1 條」。

⚠️ 2026-10-16 第五輪：`id_sets_equal` 由 **False 變 True**（330→327）。
根因唔係輸入 skew —— 而係「老師」嘅合併寫喺 `manual-resolutions.json` 嘅
`merge_routes`（只有產生器讀），但更新凍結檔嘅 `merge_characters.py` **只讀
決定檔** → 凍結檔永遠合併唔到「老師」。搬入決定檔之後兩邊統一。
"""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent
CANDIDATES = REPO / "data" / "private" / "evidence" / "candidates.jsonl"
DECISIONS = REPO / "data" / "private" / "review" / "character-merge-decisions.json"
FROZEN = REPO / "data" / "public" / "characters.json"

sys.path.insert(0, str(REPO / "scripts"))
import verify_characters_rebuild as vcr  # noqa: E402

#: 同 `tests/test_characters_reproducibility.py` 一致嘅凍結 id 錨
#: （⚠️ 兩檔各自持有同一個 hash —— 改咗錨就會兩邊一齊紅，唔會靜默走樣）。
#: 2026-10-16 第五輪：330 → 327（合併咗「老師／攻擊學老師／攻擊學病者老師」）。
FROZEN_CHARACTER_IDS_SHA256 = (
    "31d17c52f8cb2870a6650db61a7dced775bba5ca3d2803b02b14e29764536be2"
)

pytestmark = pytest.mark.skipif(
    not (CANDIDATES.exists() and DECISIONS.exists()),
    reason="需要私有 data/private/（candidates.jsonl ＋ 合併決定檔）—— 唔喺 CI 環境",
)


def _frozen() -> list[dict]:
    return json.loads(FROZEN.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def rebuilt() -> dict[str, list[dict]]:
    """跑一次產生器嘅**兩條路徑**（預設／已合併）—— 全部喺沙盒。"""
    out: dict[str, list[dict]] = {}
    with tempfile.TemporaryDirectory(prefix="bg-fullrebuild-") as td:
        tmp = Path(td)
        for tag, dec in (("default", None), ("merged", DECISIONS)):
            d = tmp / tag
            d.mkdir(parents=True, exist_ok=True)
            chars, _tail = vcr.rebuild(d / "public", d / "review", dec)
            out[tag] = chars
    return out


def test_frozen_id_anchor_unchanged() -> None:
    """凍結 `characters.json` 嘅 id 集合 hash 冇變（唯一可靠嘅守門指標）。"""
    ids = sorted(c["id"] for c in _frozen())
    h = hashlib.sha256("\n".join(ids).encode("utf-8")).hexdigest()
    assert h == FROZEN_CHARACTER_IDS_SHA256, "凍結資產被改動（或錨要更新）"
    assert len(ids) == 327


def test_generator_default_output_is_unchanged(rebuilt: dict[str, list[dict]]) -> None:
    """⚠️ 契約：**預設**（冇 `--merge-decisions`）輸出係 345。

    ⚠️ 2026-10-16 第五輪：344 → **345**。因為「老師」嘅合併由
    `manual-resolutions.json` 嘅 `merge_routes` 搬入決定檔（統一機制）→
    預設建置唔再自動合併「老師」→ 佢回復為獨立記錄。
    呢個係**正確**嘅：預設建置＝「未套用任何合併決定」嘅狀態，
    「老師」應該同「鳥嘴兄」等一樣以獨立記錄出現。
    """
    assert len(rebuilt["default"]) == 345, "預設 provisional 應該係 345（未合併狀態）"


def test_full_chain_rebuild_reaches_merged_state(rebuilt: dict[str, list[dict]]) -> None:
    """⭐⭐ 加咗 `--merge-decisions` 之後，provisional ＝ **凍結檔狀態（327）**。

    呢個係 C 項嘅目標狀態：**重建得出嘅 id 集合同凍結檔完全一致**。
    歷史：333（第三輪）→ 329（第四輪）→ **327**（第五輪）。
    """
    assert len(rebuilt["merged"]) == 327


def test_residual_is_exactly_the_documented_set(rebuilt: dict[str, list[dict]]) -> None:
    """⭐⭐ 殘餘＝**0 extra ＋ 0 missing** —— **id 集合完全相同**。

    ⚠️ 呢個係 2026-10-16 第五輪嘅成果：`id_sets_equal` 由 False 變 True。
    舊版刻意斷言 `not id_sets_equal`（因為當時實測唔可能）；而家反轉咗 ——
    如果將來 id 集合又唔一致，呢度會即刻變紅。
    """
    led = vcr.build_ledger(rebuilt["merged"], _frozen())

    assert led["id_sets_equal"], "id 集合應該完全相同（第五輪已達成）"
    assert led["rebuilt_id_hash"] == led["frozen_id_hash"]
    assert led["extra"] == [], f"extra 應該係空，實測 {[e['name'] for e in led['extra']]}"
    assert led["missing"] == [], f"missing 應該係空，實測 {[m['name'] for m in led['missing']]}"
    assert vcr.EXPECTED_EXTRA == {}
    assert vcr.EXPECTED_MISSING == {}


def test_residual_classification(rebuilt: dict[str, list[dict]]) -> None:
    """⭐ id 集合一致之後，剩低嘅係**欄位級**差異 —— 只有 `主角` 一條。

    ⚠️ 呢個唔係「殘餘」（id 對得上），而係**內容距離**：凍結版帶有歷史
    enrichment（額外 8 個 legacy alias、更多章節），管線唔會產生。
    ⚠️ 呢個測試係**收緊**：由「3＋1 條 id 殘餘」收緊到「1 條欄位差異」。
    """
    led = vcr.build_ledger(rebuilt["merged"], _frozen())
    fd = led["field_divergence"]

    assert fd["records_with_any_diff"] == 1, (
        f"預期只有 1 條欄位差異，實測 {fd['records_with_any_diff']}：{fd['names']}"
    )
    assert fd["names"] == ["主角"]
    assert sorted(fd["per_field"]) == ["aliases", "chapter_refs", "description"]


def test_propagate_rewrites_dict_keys() -> None:
    """⭐ 角色 id 有時係 dict 嘅 **key**（`character_roles: {id: role}`）—— 一定要改寫。

    ⚠️ 為何要守：原本嘅 `propagate_references_inplace()` 只改 **value**
    （`character_id`／`id` 欄位）同 list 成員，**完全冇處理 dict key**。
    實測 2026-10-16：`events.geojson` 嘅 `character_roles` 就係以角色 id 做 key
    → 一旦被合併嘅 id 出現喺嗰度，就會變成斷鏈（指向唔存在嘅角色）。
    本輪嘅 3 個合併 id 剛好冇出現（因為 `老師` 喺 STOPWORDS 內），但呢個係
    **潛在**缺陷，唔可以靠好彩。
    """
    from character_merge_core import propagate_references_inplace  # noqa: PLC0415

    merge_map = {"ent_old": "ent_new"}
    name_map = {"老師": "主角"}

    doc = {"character_roles": {"ent_old": "mentioned", "ent_other": "subject"}}
    propagate_references_inplace(doc, merge_map, name_map)
    assert doc["character_roles"] == {"ent_new": "mentioned", "ent_other": "subject"}

    # 兩邊都出現 → 保留較強嘅身份（subject > mentioned），唔可以靜默降級
    doc2 = {"character_roles": {"ent_old": "subject", "ent_new": "mentioned"}}
    propagate_references_inplace(doc2, merge_map, name_map)
    assert doc2["character_roles"] == {"ent_new": "subject"}


def test_merge_logic_has_a_single_implementation() -> None:
    """⭐ 合併邏輯只可以有一份實作（否則兩套真相會靜默分歧）。

    `merge_characters.py` **唔可以**再自己定義 `build_merge_map` ——
    要由 `character_merge_core` 匯入（同 `build_public_dataset.py` 一樣）。
    """
    core = REPO / "scripts" / "character_merge_core.py"
    assert core.exists(), "缺少共用核心 scripts/character_merge_core.py"
    core_src = core.read_text(encoding="utf-8")
    assert "def build_merge_map(" in core_src
    assert "def merge_records_inplace(" in core_src
    assert "def propagate_references_inplace(" in core_src

    for name in ("merge_characters.py", "build_public_dataset.py"):
        src = (REPO / "scripts" / name).read_text(encoding="utf-8")
        assert "from character_merge_core import" in src, f"{name} 應該用共用核心"
        assert "def build_merge_map(" not in src, f"{name} 唔應該再自己實作 build_merge_map"


def test_ledger_cli_is_rerunnable_and_green() -> None:
    """帳目 CLI 可以重跑，而且 `--fail-on-unexpected` 係綠（殘餘全部已記錄）。"""
    with tempfile.TemporaryDirectory(prefix="bg-ledger-") as td:
        out = Path(td) / "ledger.json"
        r = subprocess.run(
            [
                sys.executable,
                str(REPO / "scripts" / "verify_characters_rebuild.py"),
                "--json",
                str(out),
                "--fail-on-unexpected",
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            cwd=str(REPO),
        )
        assert r.returncode == 0, f"帳目應該係綠：\n{r.stdout}\n{r.stderr}"
        led = json.loads(out.read_text(encoding="utf-8"))
        assert led["unexpected"] == []
        assert led["rebuilt_count"] == 327
        assert led["frozen_count"] == 327
        assert led["merge_decisions_applied"] is True
