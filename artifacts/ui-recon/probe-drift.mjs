import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b=await chromium.launch({args:["--no-proxy-server"]});
const pg=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2500);
const a=await pg.screenshot();
await pg.waitForTimeout(3000);
const c=await pg.screenshot();
console.log("3 秒內畫面有變？", !a.equals(c));
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
