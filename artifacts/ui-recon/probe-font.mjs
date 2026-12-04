import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b=await chromium.launch({args:["--no-proxy-server"]});
const pg=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const loaded=[];
pg.on("response", r=>{ if(r.url().includes("/fonts/noto-serif-tc/")) loaded.push(r.status()); });
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);
const info = await pg.evaluate(()=>({
  stack: getComputedStyle(document.querySelector(".brand h1")).fontFamily,
  check: document.fonts.check("16px 'Noto Serif TC'"),
  count: document.fonts.size,
}));
console.log("font-family:", info.stack.slice(0,60));
console.log("fonts.check:", info.check, "| loaded faces:", info.count);
console.log("字體檔請求:", loaded.length, "個，狀態:", [...new Set(loaded)]);
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
