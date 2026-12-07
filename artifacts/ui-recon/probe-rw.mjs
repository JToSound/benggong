import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/?chapter=120",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);
await pg.click('[data-layer="routes"]', { force: true });
await pg.waitForTimeout(1500);
const st = await pg.evaluate(()=>{
  const main=[...document.querySelectorAll("#routes-layer .route-line")];
  const dLen = main.reduce((a,e)=>a+(e.getAttribute("d")||"").length,0);
  const curves = main.reduce((a,e)=>a+((e.getAttribute("d")||"").match(/C/g)||[]).length,0);
  return { routes: main.length, totalD: dLen, totalC: curves,
    branch: document.querySelectorAll(".route-branch").length,
    current: document.querySelectorAll(".route-current").length };
});
console.log("ch120（窗口 40 章）:", JSON.stringify(st));
await pg.screenshot({ path: "artifacts/ui-recon/route-window.png" });
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
