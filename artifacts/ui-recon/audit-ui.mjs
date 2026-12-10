import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/?chapter=120",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);

const report = await pg.evaluate(() => {
  const groups = {
    "nav-btn (頂欄)": ".nav-btn",
    "layer-toggle (圖層)": "#layer-controls .layer-toggle",
    "period-chip (時期)": ".period-chip",
    "view-btn (視圖)": ".view-btn",
    "ch-pill (章節)": ".ch-pill",
    "ch-nav-btn (上下章)": ".ch-nav-btn",
    "map-controls (地圖)": "#map-controls button",
    "legend-lang-btn": ".legend-lang-btn",
  };
  const out = {};
  for (const [label, sel] of Object.entries(groups)) {
    const els = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0);
    if (!els.length) { out[label] = "（冇可見元素）"; continue; }
    const uniq = (fn) => [...new Set(els.map(fn))];
    out[label] = {
      n: els.length,
      h: uniq(e => Math.round(e.getBoundingClientRect().height)),
      radius: uniq(e => getComputedStyle(e).borderRadius),
      fontSize: uniq(e => getComputedStyle(e).fontSize),
      transition: uniq(e => getComputedStyle(e).transitionProperty + " " + getComputedStyle(e).transitionDuration),
      border: uniq(e => getComputedStyle(e).borderTopWidth + " " + getComputedStyle(e).borderTopStyle),
      letterSpacing: uniq(e => getComputedStyle(e).letterSpacing),
    };
  }
  return out;
});
import("node:fs").then(fs=>fs.writeFileSync("artifacts/ui-recon/audit-ui.json", JSON.stringify(report,null,1)));
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
