import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const ctx = await b.newContext({ viewport:{width:1440,height:900}, deviceScaleFactor: 1 });

for (const q of ["", "?ch=198"]) {
  const pg = await ctx.newPage();
  await pg.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype;
    const Q = (window.OffscreenCanvasRenderingContext2D || {}).prototype;
    if (Q && Q.fillText) { const o2 = Q.fillText; Q.fillText = function (...a) { window.__fc++; return o2.apply(this, a); }; }
    window.__fc = 0;
    const orig = P.fillText;
    P.fillText = function (...a) { window.__fc++; return orig.apply(this, a); };
  });
  await pg.goto(`http://localhost:5174/${q}`, { waitUntil: "networkidle" });
  await pg.waitForTimeout(2200);
  await pg.evaluate(() => { window.__fc = 0; });
  await pg.keyboard.press("+");            // 觸發一次重繪
  await pg.waitForTimeout(700);
  const n = await pg.evaluate(() => window.__fc);
  console.log(`ch=${q || "1"}  → 一次重繪約 ${n} 個標籤`);
  await pg.close();
}
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
