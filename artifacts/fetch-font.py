"""下載 Noto Serif TC（weight 400）→ 本機自帶，並生成 @font-face CSS。

為何要自帶：`AGENTS.md` 要求字體本機 bundled；而且自帶可避免第三方追蹤。
為何只取 400：600 會令體積 ×2（~3.7MB），而標題用 400 + 字距已經夠。
"""
import re, subprocess, sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT = REPO / "public" / "fonts" / "noto-serif-tc"
OUT.mkdir(parents=True, exist_ok=True)
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36")
CSS_URL = "https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap"

css = subprocess.run(["curl","-sS","--max-time","30","-A",UA,CSS_URL],
                     capture_output=True, text=True).stdout
if "@font-face" not in css:
    print("❌ 取 CSS 失敗"); sys.exit(1)

blocks = re.findall(r"@font-face\s*\{[^}]*\}", css)
print(f"切片數：{len(blocks)}")

out = ["/* Noto Serif TC（SIL OFL 1.1）—— 由 scripts 自動生成，唔好手改。",
       "   來源：Google Fonts CSS API（weight 400），逐個 unicode-range 切片下載。",
       "   為何要切片：CJK 字集太大；切片 + unicode-range 令瀏覽器只載入用得到嘅字。",
       "   ⚠️ 全部檔案本機 bundled（離線可用）。 */", ""]
ok = 0
for i, b in enumerate(blocks):
    m = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", b)
    r = re.search(r"unicode-range:/s*([^;]+);", b)
    if not m or not r:
        continue
    name = f"{i:03d}.woff2"
    dst = OUT / name
    if not dst.exists():
        subprocess.run(["curl","-sS","--max-time","30",m.group(1),"-o",str(dst)],
                       capture_output=True)
    if not dst.exists() or dst.stat().st_size == 0:
        continue
    ok += 1
    out.append("""@font-face {
  font-family: "Noto Serif TC";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("/fonts/noto-serif-tc/%s") format("woff2");
  unicode-range: %s;
}""" % (name, r.group(1).strip()))

(REPO / "src" / "styles" / "font-serif.css").write_text("\n".join(out) + "\n", encoding="utf-8")
total = sum(f.stat().st_size for f in OUT.glob("*.woff2"))
print(f"✅ 下載 {ok} 片，合計 {total/1024/1024:.2f} MB")
