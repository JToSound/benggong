import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2200);
const st = await pg.evaluate(()=>{
  const groups=[...document.querySelectorAll("#layer-controls .layer-group")];
  const btns=[...document.querySelectorAll("#layer-controls .layer-toggle")];
  return { groups: groups.map(g=>({ id:g.dataset.group, title:g.querySelector(".layer-group__title")?.textContent,
      n:g.querySelectorAll(".layer-toggle").length })),
    toggles: btns.length,
    dots: btns.filter(x=>x.querySelector(".layer-toggle__dot")).length,
    sizes: [...new Set(btns.map(x=>{const r=x.getBoundingClientRect(); return `${r.width|0}x${r.height|0}`}))],
    pressed: btns.map(x=>x.getAttribute("aria-pressed")).join(""),
    ctrl: (()=>{const r=document.querySelector("#layer-controls").getBoundingClientRect(); return `${r.width|0}x${r.height|0}`;})() };
});
console.log(JSON.stringify(st,null,1));
await pg.screenshot({ path: "artifacts/ui-recon/layer-ui.png" });
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
