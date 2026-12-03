#!/usr/bin/env python3
"""事件↔角色連結 —— **唯一實作**。

為何要有呢個模組
================
原本呢套邏輯只存在喺 `scripts/link_event_characters.py`（一支**獨立**嘅
後處理腳本）。結果係：

    `build_public_dataset.py` 產生嘅 `events.geojson` / `timeline.json`
    嘅 `characters` **永遠係空陣列**（1,796/1,796 條）——
    要靠人手記得事後跑 `link_event_characters.py` 才有連結。

呢個係 C 項「全鏈重建」嘅一個**硬阻塞**：`propagate_references_inplace()`
喺 provisional 資料上永遠命中 **0 處**（因為根本冇連結可以更新）。
2026-10-16 實測：凍結 `events.geojson` 有 **1,501/1,796** 條連結，
provisional 只有 **0** 條。

所以將邏輯抽出嚟做**唯一實作**，兩個呼叫者共用：

1. `build_public_dataset.py` —— 產生器**自己**填連結（L-5 修復）；
2. `link_event_characters.py` —— 對已凍結嘅公開資產補連結（歷史做法，保留 CLI）。

⚠️ 兩份實作 = 兩套真相（同 `character_merge_core.py` 嘅理由一樣）。

證據規則（沿用原本設計，冇放寬）
================================
1. **名稱提及**：事件嘅 `title` + `description` 提及角色名或別名；
2. **章節一致性**：該角色嘅 `chapter_refs` 必須包含事件嘅章節。

⚠️ 兩者都要：單靠提及會有假陽性（短別名「國王」「天使」可能出現喺
無關句子）。實測：只用提及 → 1,674 條；加章節過濾 → 1,485 條。

其他防護：最長匹配優先｜排除代名詞同單字別名｜**唔捏造**（冇命中就留空）。
"""

from __future__ import annotations

from collections import Counter
from typing import Any, Iterable

#: 唔可以當識別性稱呼嘅名／別名。
#:
#: 代名詞（我／你／佢）同角色類型詞（主角／敘事者／老師／醫生）喺文中出現
#: 嘅頻率極高但冇識別性 —— 用佢哋比對會令幾乎每條事件都「命中」。
STOPWORDS = {
    "我", "你", "他", "她", "佢", "它", "我們", "你們", "他們", "大家",
    "自己", "主角", "敘事者", "旁白", "老師", "醫生", "護士",
}


def is_usable_name(n: str) -> bool:
    """呢個名／別名可唔可以用嚟比對。

    規則：長度 ≥2，或者係**單個拉丁字母／數字**。

    為何要特別容許單個拉丁字母
    ------------------------
    主角嘅別名包括「M」，而「M」喺事件標題出現嘅頻率極高
    （「M擊殺便利店大眼店員」「M初見首領老賢」）。單純用 `len(n) < 2`
    過濾會令主角喺呢批事件完全消失。

    點解單個**中文**字就唔可以：中文單字（「我」「你」「佢」）係代名詞，
    出現頻率極高但冇識別性。拉丁字母喺中文文本入面幾乎一定係名字。
    """
    if not n or n in STOPWORDS:
        return False
    if len(n) >= 2:
        return True
    return n.isascii() and n.isalnum()


def build_index(chars: Iterable[dict[str, Any]]) -> dict[str, set[str]]:
    """名稱／別名 → 角色 id 集合。"""
    idx: dict[str, set[str]] = {}
    for c in chars:
        for n in [c["name"], *(c.get("aliases") or [])]:
            n = (n or "").strip()
            if not is_usable_name(n):
                continue
            idx.setdefault(n, set()).add(c["id"])
    return idx


def chapters_by_id(chars: Iterable[dict[str, Any]]) -> dict[str, set[int]]:
    """角色 id → 章節集合（用嚟做章節一致性過濾）。"""
    return {c["id"]: set(c.get("chapter_refs") or []) for c in chars}


def match_characters(
    text: str,
    chapter: int | None,
    idx: dict[str, set[str]],
    chap_by_id: dict[str, set[int]],
) -> dict[str, str]:
    """回傳 {角色 id: 命中嘅名}。

    最長匹配優先：按名稱長度由長到短掃，令「夏晴」贏過「晴」。
    之後再過濾章節一致性。
    """
    hits: dict[str, str] = {}
    for n in sorted(idx, key=len, reverse=True):
        if n not in text:
            continue
        for cid in idx[n]:
            hits.setdefault(cid, n)
    if chapter is None:
        return hits
    return {cid: n for cid, n in hits.items() if chapter in chap_by_id.get(cid, set())}


def classify_roles(
    title: str,
    description: str,
    chapter: int | None,
    idx: dict[str, set[str]],
    chap_by_id: dict[str, set[int]],
) -> dict[str, str]:
    """判斷每個角色喺事件中嘅身份。

    兩個層級，全部有明確證據：

    - **subject**（事件主體）：角色出現喺事件**標題**。
      標題就係嗰件事嘅摘要，所以標題提到嘅角色都係主體。
    - **mentioned**（被提及）：角色只出現喺**描述**。

    ⚠️ **唔會推斷 witness（目擊者）**。判斷「邊個目擊邊個」需要語意
    分析（要分辨「X 看到 Y」同「X 同 Y 一齊看到 Z」），靠字串匹配做
    唔到可靠結果。與其出一批錯嘅身份，不如唔出 —— schema 嘅 enum 只
    有 subject／mentioned。
    """
    in_title = set(match_characters(title or "", chapter, idx, chap_by_id))
    in_desc = set(match_characters(description or "", chapter, idx, chap_by_id))
    roles: dict[str, str] = {}
    for cid in in_title:
        roles[cid] = "subject"
    for cid in in_desc - in_title:
        roles[cid] = "mentioned"
    return roles


def link_properties(
    props: dict[str, Any],
    idx: dict[str, set[str]],
    chap_by_id: dict[str, set[int]],
) -> dict[str, str]:
    """喺 `props` 上填 `characters` ＋ `character_roles`（原地），回傳 roles。"""
    roles = classify_roles(
        props.get("title") or "",
        props.get("description") or "",
        props.get("chapter"),
        idx,
        chap_by_id,
    )
    props["characters"] = sorted(roles)
    props["character_roles"] = dict(sorted(roles.items()))
    return roles


def link_event_features_inplace(
    features: list[dict[str, Any]],
    idx: dict[str, set[str]],
    chap_by_id: dict[str, set[int]],
) -> Counter[int]:
    """填 `FeatureCollection` 嘅 `properties.characters`；回傳角色數分佈。"""
    dist: Counter[int] = Counter()
    for f in features:
        props = f.setdefault("properties", {})
        roles = link_properties(props, idx, chap_by_id)
        dist[min(len(roles), 5)] += 1
    return dist


def link_records_inplace(
    records: list[dict[str, Any]],
    idx: dict[str, set[str]],
    chap_by_id: dict[str, set[int]],
) -> Counter[int]:
    """填**扁平**記錄（例如 `timeline.json`）嘅 `characters`；回傳分佈。"""
    dist: Counter[int] = Counter()
    for r in records:
        roles = link_properties(r, idx, chap_by_id)
        dist[min(len(roles), 5)] += 1
    return dist


def link_all(
    chars: list[dict[str, Any]],
    event_features: list[dict[str, Any]],
    timeline_records: list[dict[str, Any]],
) -> dict[str, Any]:
    """一次過填 events ＋ timeline，並做一致性檢查。回傳統計。"""
    idx = build_index(chars)
    chap_by_id = chapters_by_id(chars)
    dist_ev = link_event_features_inplace(event_features, idx, chap_by_id)
    dist_tl = link_records_inplace(timeline_records, idx, chap_by_id)

    ev_by_id = {f["properties"]["id"]: f["properties"] for f in event_features}
    mismatch = [
        t["id"]
        for t in timeline_records
        if t.get("event_id") in ev_by_id
        and set(t.get("characters") or []) != set(ev_by_id[t["event_id"]].get("characters") or [])
    ]
    n_linked_ev = sum(1 for f in event_features if f["properties"].get("characters"))
    n_linked_tl = sum(1 for t in timeline_records if t.get("characters"))
    return {
        "characters": len(chars),
        "names": len(idx),
        "events": {
            "linked": n_linked_ev,
            "total": len(event_features),
            "distribution": {str(k): v for k, v in sorted(dist_ev.items())},
        },
        "timeline": {
            "linked": n_linked_tl,
            "total": len(timeline_records),
            "distribution": {str(k): v for k, v in sorted(dist_tl.items())},
        },
        "mismatch": len(mismatch),
    }
