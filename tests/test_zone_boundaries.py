"""外部提供嘅 zone 邊界（`data/private/zone-boundaries.geojson`）。

為何要有呢個測試
================
zone 幾何係**推導**出嚟（成員地點凸包 + 200 m 外擴，或 48 邊形近似圓），
唔係量度出嚟。用戶要求「範圍極度準確」→ 唯一誠實做法係容許**外部提供
真實多邊形**覆寫。

呢個測試鎖住兩件事：
1. 檔案**唔存在**時回空 dict（行為完全不變，輸出 byte-identical）；
2. 檔案存在時按 **zone 名稱** 正確解析環座標。
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from scripts.merge_zone_dossiers import load_supplied_boundaries


def test_missing_file_returns_empty(tmp_path: Path) -> None:
    """冇檔案 → 空 dict（唔會拋錯，亦唔會改動任何幾何）。"""
    assert load_supplied_boundaries(tmp_path / "nope.geojson") == {}


def test_parses_polygon_by_name(tmp_path: Path) -> None:
    """按 zone 名稱解析；環座標要完整保留。"""
    p = tmp_path / "bounds.geojson"
    p.write_text(
        json.dumps(
            {
                "type": "FeatureCollection",
                "features": [
                    {
                        "type": "Feature",
                        "properties": {"name": "大本營"},
                        "geometry": {
                            "type": "Polygon",
                            "coordinates": [
                                [
                                    [114.1, 22.3],
                                    [114.2, 22.3],
                                    [114.2, 22.4],
                                    [114.1, 22.3],
                                ]
                            ],
                        },
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    got = load_supplied_boundaries(p)
    assert set(got) == {"大本營"}
    assert len(got["大本營"]) == 4
    assert got["大本營"][0] == pytest.approx((114.1, 22.3))


def test_skips_invalid_features(tmp_path: Path) -> None:
    """冇名稱、非 Polygon、環少於 4 點 → 一律跳過（唔可以半信半疑地用）。"""
    p = tmp_path / "bounds.geojson"
    p.write_text(
        json.dumps(
            {
                "type": "FeatureCollection",
                "features": [
                    {"type": "Feature", "properties": {}, "geometry": {"type": "Polygon", "coordinates": [[[1, 2], [3, 4], [5, 6], [1, 2]]]}},
                    {"type": "Feature", "properties": {"name": "無效"}, "geometry": {"type": "Point", "coordinates": [1, 2]}},
                    {"type": "Feature", "properties": {"name": "太短"}, "geometry": {"type": "Polygon", "coordinates": [[[1, 2], [3, 4], [1, 2]]]}},
                ],
            }
        ),
        encoding="utf-8",
    )
    assert load_supplied_boundaries(p) == {}
