import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/?chapter=120",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);
const before = await pg.evaluate(()=>({ hash: location.hash, url: location.search, pane: (document.querySelector("#story-pane")?.textContent||"").slice(0,60) }));
const target = await pg.evaluate(()=>{
  const els=[...document.querySelectorAll("#locations-layer [data-loc-id]")];
  if (!els.length) return null;
  const e=els[0]; const r=e.getBoundingClientRect();
  return { id:e.getAttribute("data-loc-id"), x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), cls:e.getAttribute("class") };
});
console.log("marker:", JSON.stringify(target));
if (target) {
  await pg.mouse.click(target.x, target.y);
  await pg.waitForTimeout(900);
  const after = await pg.evaluate(()=>({ hash: location.hash, url: location.search, pane: (document.querySelector("#story-pane")?.textContent||"").slice(0,80) }));
  console.log("before:", JSON.stringify(before));
  console.log("after :", JSON.stringify(after));
  console.log("有反應？", (after.url !== before.url || after.pane !== before.pane) ? "✅ 係" : "❌ 否");
}
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
