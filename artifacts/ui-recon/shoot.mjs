import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";

const OUT = "artifacts/ui-recon";
mkdirSync(OUT, { recursive: true });
const zones = JSON.parse(readFileSync("data/public/zones.geojson", "utf8"));
const zid = zones.features[0].properties.id;

const srv = spawn("npx", ["vite", "preview", "--port", "5174", "--strictPort"], { shell: true, stdio: "ignore", detached: true });
let up = false;
for (let i = 0; i < 60; i++) {
  try { const r = await fetch("http://localhost:5174/", { signal: AbortSignal.timeout(3000) }); if (r.ok) { up = true; break; } } catch {}
  await new Promise(r => setTimeout(r, 500));
}
console.log("server:", up, "zone:", zid);
const b = await chromium.launch({ args: ["--no-proxy-server"] });

async function shot(name, url, vp, fn) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on("console", m => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
  pg.on("pageerror", e => errs.push("PAGEERROR " + String(e).slice(0, 160)));
  await pg.goto(url, { waitUntil: "domcontentloaded", timeout: 40000 });
  await pg.waitForTimeout(1200);
  if (fn) await fn(pg);
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `${OUT}/${name}.png` });
  console.log(name, "errors:", errs.length, errs.slice(0, 3));
  await ctx.close();
}

const BASE = "http://localhost:5174/";
await shot("01-desktop-default", BASE, { width: 1440, height: 900 });
await shot("02-desktop-zone", `${BASE}?zone=${zid}`, { width: 1440, height: 900 });
await shot("03-chronicle", `${BASE}?view=chronicle`, { width: 1440, height: 900 });
await shot("04-mobile", BASE, { width: 390, height: 844 });
await shot("05-search", BASE, { width: 1440, height: 900 }, async (pg) => {
  await pg.keyboard.press("/");
  await pg.waitForTimeout(900);
});
await shot("06-light", BASE, { width: 1440, height: 900 }, async (pg) => {
  await pg.click("#btn-theme", { force: true });
  await pg.waitForTimeout(900);
});
await shot("07-ch198", `${BASE}?chapter=198`, { width: 1440, height: 900 });
await shot("08-zone-mobile", `${BASE}?zone=${zid}`, { width: 390, height: 844 });
await b.close();
try { process.kill(srv.pid); } catch {}
process.exit(0);
