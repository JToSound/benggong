import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2000);
const st = await pg.evaluate(()=>{
  const pills = [...document.querySelectorAll("#strip-track .ch-pill")];
  const vis = (e)=> e.getClientRects().length > 0;
  const tabbable = (e)=> e.tabIndex >= 0 && vis(e);
  const all = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')].filter(tabbable);
  return { pills: pills.length, pillTabbable: pills.filter(tabbable).length,
           pageTabbable: all.length, activeCh: document.querySelector(".ch-pill.active")?.getAttribute("data-ch"),
           activeTabIndex: document.querySelector(".ch-pill.active")?.getAttribute("tabindex") };
});
console.log(JSON.stringify(st));
// 由頁首 Tab，數到入到章節條為止
await pg.evaluate(()=>document.body.focus());
let stops = 0, hit = false;
for (let i=0;i<40;i++){
  await pg.keyboard.press("Tab");
  stops++;
  const cls = await pg.evaluate(()=>document.activeElement?.className || "");
  if (cls.includes("ch-pill")) { hit = true; break; }
}
console.log(`Tab 到章節條：${hit ? stops + " 次" : "40 次內未到"}`);
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
