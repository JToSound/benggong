import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
for (const q of ["", "?chapter=120", "?ch=120"]) {
  const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
  await pg.goto(`http://localhost:5174/${q}`,{waitUntil:"networkidle"});
  await pg.waitForTimeout(2200);
  const st = await pg.evaluate(()=>{
    const lg=document.querySelector("#map-legend"); const r=lg?.getBoundingClientRect();
    return { ch: document.querySelector("#strip-ch-num")?.textContent,
      legendBottom: r? Math.round(r.bottom):0, vh: innerHeight,
      legendH: r? Math.round(r.height):0 };
  });
  console.log(`${q||"(預設)"} →`, JSON.stringify(st));
  if (q === "?chapter=120") await pg.screenshot({ path: "artifacts/ui-recon/legend-check.png" });
  await pg.close();
}
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
