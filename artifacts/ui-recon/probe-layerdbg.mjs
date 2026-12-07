import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2000);
const dbg = () => pg.evaluate(()=>window.__layerDbg);
console.log("初始      :", JSON.stringify(await dbg()));
await pg.click('[data-layer="zones"]', { force: true });
await pg.waitForTimeout(600);
console.log("關 zones  :", JSON.stringify(await dbg()));
await pg.locator("#svg-map").focus();
for (let i=0;i<2;i++){ await pg.keyboard.press("+"); await pg.waitForTimeout(250); }
await pg.waitForTimeout(900);
console.log("放大之後  :", JSON.stringify(await dbg()));
for (let i=0;i<2;i++){ await pg.keyboard.press("-"); await pg.waitForTimeout(250); }
await pg.waitForTimeout(900);
console.log("縮回之後  :", JSON.stringify(await dbg()));
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
