import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2000);
await pg.click('[data-layer="zones"]', { force: true });
await pg.waitForTimeout(500);
console.log("關閉後 pressed:", await pg.evaluate(()=>document.querySelector('[data-layer="zones"]')?.getAttribute("aria-pressed")));
console.log("關閉後 live hidden:", await pg.evaluate(()=>document.querySelectorAll("#zones-layer .zone-survivor[hidden]").length));
await pg.locator("#svg-map").focus();
for (let i=0;i<2;i++){ await pg.keyboard.press("+"); await pg.waitForTimeout(220); }
for (let i=0;i<2;i++){ await pg.keyboard.press("-"); await pg.waitForTimeout(220); }
await pg.waitForTimeout(900);
console.log("縮放後 pressed:", await pg.evaluate(()=>document.querySelector('[data-layer="zones"]')?.getAttribute("aria-pressed")));
console.log("縮放後 live hidden:", await pg.evaluate(()=>document.querySelectorAll("#zones-layer .zone-survivor[hidden]").length));
console.log("applyLayerState 最近 8 次:", JSON.stringify(await pg.evaluate(()=>window.__L?.slice(-8))));
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
