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
  const all=[...document.querySelectorAll("#routes-layer .route-line")];
  const by = (c)=>all.filter(e=>e.classList.contains(c));
  return { total: all.length,
    main: all.length - by("route-branch").length - by("route-current").length,
    branch: by("route-branch").length, current: by("route-current").length,
    branchDash: by("route-branch")[0]?.getAttribute("stroke-dasharray") ?? null,
    currentW: by("route-current")[0]?.getAttribute("stroke-width") ?? null,
    order: all.slice(0,6).map(e=>e.classList.contains("route-current")?"C":e.classList.contains("route-branch")?"B":"M").join("") };
});
console.log(JSON.stringify(st));
await pg.screenshot({ path: "artifacts/ui-recon/route-modes.png" });
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
