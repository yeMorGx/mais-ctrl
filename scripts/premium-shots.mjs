// Fotografa o modo demo (dados fictícios, nada vai ao banco) para o carrossel da página do link de +Premium.
// Uso: suba o site (npm run dev) e rode: node scripts/premium-shots.mjs http://localhost:8080
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:8080";
const OUT = process.argv[3] ?? "public/premium";
const BROWSER = [process.env.BROWSER_PATH, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
const PHONE = { w: 390, h: 844, scale: 2 };
const SHOTS = [
  ["share", "?tab=share"], ["invest", "?tab=investments"], ["ai", "?tab=ctrl-ai"], ["analysis", "?tab=analysis"],
  ["subscriptions", "?tab=subscriptions"], ["cards", "?tab=cards&sub=mine"], ["couple", "?space=couple"], ["overview", ""],
];

const prep = (en) => {
  localStorage.setItem("mc:lang", en ? "en" : "pt-BR");
  localStorage.setItem("mc:salary-visible", "1");
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    // o aviso do demo, o ticket e o convite são janelas por cima: a foto mostra só o painel
    s.textContent = "#pl,[role=dialog],[role=alertdialog],[role=marquee],[aria-label='Dar feedback'],[aria-label='Give feedback'],div[data-state=open].fixed.inset-0{display:none!important} body{pointer-events:auto!important;overflow:auto!important} ::-webkit-scrollbar{display:none} *{caret-color:transparent!important}";
    document.head.append(s);
  });
};

const port = 9633 + Math.floor(Math.random() * 300);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pshots-"));
const proc = spawn(BROWSER, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const connect = async (url) => {
  const ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const [r, j] = wait.get(m.id); wait.delete(m.id); m.error ? j(new Error(m.error.message)) : r(m.result); } };
  return { send: (method, params = {}) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); }), close: () => ws.close() };
};
try {
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break; } catch { await sleep(250); } }
  const shoot = async (en, [name, query]) => {
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const c = await connect(t.webSocketDebuggerUrl);
    await c.send("Page.enable");
    await c.send("Emulation.setDeviceMetricsOverride", { width: PHONE.w, height: PHONE.h, deviceScaleFactor: PHONE.scale, mobile: true });
    await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${prep})(${en})` });
    await c.send("Page.navigate", { url: `${BASE}/demo${query}` });
    let ok = 0;
    for (let i = 0; i < 60 && ok < 3; i++) {
      await sleep(600);
      const r = await c.send("Runtime.evaluate", { returnByValue: true, expression: "!!document.querySelector('main') && document.body.innerText.length > 200 && !document.querySelector('.animate-pulse') && !/Carregando|Loading\\./.test(document.body.innerText) && document.fonts.status==='loaded'" });
      ok = r.result.value ? ok + 1 : 0;
    }
    if (ok < 3) throw new Error(`${name}: a tela não carregou`);
    await sleep(2500);
    const { data } = await c.send("Page.captureScreenshot", { format: "webp", quality: 86 });
    const file = path.join(OUT, en ? "en" : "pt", `${name}.webp`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    const where = await c.send("Runtime.evaluate", { expression: "location.pathname+location.search", returnByValue: true });
    console.log(file, where.result.value);
    c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
  };
  const jobs = [false, true].flatMap((en) => SHOTS.map((s) => [en, s]));
  const worker = async () => { for (let j; (j = jobs.shift());) await shoot(...j); };
  await Promise.all([worker(), worker(), worker(), worker()]);
} finally {
  proc.kill(); await sleep(500);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
