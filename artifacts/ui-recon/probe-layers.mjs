import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
const srv = spawn("npx", ["vite","preview","--port","5174","--strictPort"], {shell:true, stdio:"ignore", detached:true});
for (let i=0;i<60;i++){ try{const r=await fetch("http://localhost:5174/",{signal:AbortSignal.timeout(3000)}); if(r.ok) break;}catch{} await new Promise(r=>setTimeout(r,500)); }
const b = await chromium.launch({args:["--no-proxy-server"]});
const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await pg.goto("http://localhost:5174/",{waitUntil:"networkidle"});
await pg.waitForTimeout(2000);
const count = () => pg.evaluate(()=>({
  zones: document.querySelectorAll("#zones-layer .zone:not([hidden])").length,
  events: document.querySelectorAll("#events-layer [data-event-id]:not([hidden])").length,
}));
console.log("初始：", JSON.stringify(await count()));
// 關閉「倖存區」
await pg.click('[data-layer="zones"]', { force: true });
await pg.waitForTimeout(500);
console.log("關 zones 之後：", JSON.stringify(await count()));
// 縮放（會觸發 render 重建）
await pg.locator("#svg-map").focus();
for (let i=0;i<3;i++) { await pg.keyboard.press("+"); await pg.waitForTimeout(200); }
for (let i=0;i<3;i++) { await pg.keyboard.press("-"); await pg.waitForTimeout(200); }
await pg.waitForTimeout(900);
const after = await count();
console.log("縮放之後：", JSON.stringify(after));
const pressed = await pg.evaluate(()=>document.querySelector('[data-layer="zones"]')?.getAttribute("aria-pressed"));
console.log("aria-pressed:", pressed, "｜圖層仍關閉？", after.zones === 0 ? "✅ 係" : "❌ 否");
await b.close(); try{process.kill(srv.pid);}catch{}
process.exit(0);
