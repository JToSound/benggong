import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/?ch=120",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);
await pg.click('[data-layer="routes"]', { force: true });
await pg.waitForTimeout(1500);
const st = await pg.evaluate(()=>{
  const ps=[...document.querySelectorAll("#routes-layer .route-line")];
  const info = ps.map(p=>{
    const d=p.getAttribute("d")||"";
    return { id:p.getAttribute("data-route-id"), chars:d.length,
      moves:(d.match(/M/g)||[]).length, curves:(d.match(/C/g)||[]).length, lines:(d.match(/L/g)||[]).length,
      op:p.getAttribute("opacity"), sw:getComputedStyle(p).strokeWidth };
  });
  return { count: ps.length, sample: info.slice(0,6),
    totalCurves: info.reduce((a,x)=>a+x.curves,0), totalLines: info.reduce((a,x)=>a+x.lines,0),
    minCurves: Math.min(...info.map(x=>x.curves)), maxCurves: Math.max(...info.map(x=>x.curves)) };
});
console.log(JSON.stringify(st,null,1));
await pg.screenshot({ path: "artifacts/ui-recon/routes-check.png" });
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
