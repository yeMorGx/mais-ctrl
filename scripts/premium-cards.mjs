// Monta os cartões do carrossel da página do link de +Premium: título, uma frase e um recorte ampliado
// da tela real (fotos de scripts/premium-shots.mjs, dados fictícios). Uso: node scripts/premium-cards.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SRC = "public/premium";
const OUT = "public/premium/cards";
const BROWSER = [process.env.BROWSER_PATH, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
const W = 900, H = 1170;

// [foto, selo, título, frase, onde começa o recorte na foto (px da foto, que tem 2x)]
const CARDS = {
  pt: [
    ["subscriptions", "Assinaturas", "Sem limite de assinaturas", "O plano grátis para em 5. Aqui você cadastra todas.", 110],
    ["share", "+Share", "Divida e veja a parte de cada um", "Netflix, Spotify, Google One: quem paga quanto, sem conta de cabeça.", 110],
    ["invest", "+Invest", "Sua carteira num lugar só", "Patrimônio, lucro e proventos, atualizados.", 110],
    ["ai", "Ctrl AI", "Pergunte sobre o seu dinheiro", "Dicas de economia e análise das suas assinaturas.", 110],
    ["analysis", "Relatórios", "Para onde foi cada real", "Filtre por tipo de gasto e por período.", 110],
    ["couple", "Couple", "As contas do casal juntas", "Contas, sonhos e patrimônio a dois.", 100],
    ["cards", "Cartões", "Fechamento, vencimento e limite", "Cada cartão com a sua fatura e as suas parcelas.", 100],
    ["overview", "Seu mês", "Quanto caiu, saiu e sobra", "O resumo do mês logo na primeira tela.", 110],
  ],
  en: [
    ["subscriptions", "Subscriptions", "No subscription limit", "The free plan stops at 5. Here you add them all.", 110],
    ["share", "+Share", "Split it and see each share", "Netflix, Spotify, Google One: who pays what, no mental math.", 110],
    ["invest", "+Invest", "Your portfolio in one place", "Assets, profit and dividends, kept up to date.", 110],
    ["ai", "Ctrl AI", "Ask about your money", "Saving tips and a review of your subscriptions.", 110],
    ["analysis", "Reports", "Where every dollar went", "Filter by type of spending and by period.", 110],
    ["couple", "Couple", "The couple's money, together", "Bills, dreams and assets for two.", 100],
    ["cards", "Cards", "Closing date, due date, limit", "Each card with its own bill and installments.", 100],
    ["overview", "Your month", "What came in, went out, is left", "The month summary right on the first screen.", 110],
  ],
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = (img, chip, title, text, top) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=block" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0B100E}
  .c{position:relative;width:${W}px;height:${H}px;overflow:hidden;color:#F4F1EA;font-family:Geist,system-ui,sans-serif;
     background:radial-gradient(760px 520px at 85% -12%,rgba(31,209,138,.30),transparent 62%),radial-gradient(600px 420px at -10% 110%,rgba(12,59,44,.9),transparent 70%),#0B100E}
  .t{position:relative;padding:64px 64px 0}
  .chip{display:inline-flex;align-items:center;gap:12px;padding:12px 24px;border-radius:999px;background:rgba(31,209,138,.14);color:#1FD18A;font-size:28px;font-weight:600}
  .chip i{width:12px;height:12px;border-radius:50%;background:#1FD18A}
  h1{margin-top:30px;font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:88px;line-height:1;letter-spacing:-1.5px}
  p{margin-top:20px;font-size:31px;line-height:1.36;color:rgba(244,241,234,.66);max-width:740px}
  .f{position:absolute;left:52px;right:52px;top:500px;bottom:-40px;border-radius:34px 34px 0 0;overflow:hidden;
     border:2px solid rgba(244,241,234,.14);box-shadow:0 -24px 90px rgba(31,209,138,.16);background:#0B100E}
  .f img{display:block;width:100%;transform:translateY(-${top}px)}
  .fade{position:absolute;left:0;right:0;bottom:0;height:170px;background:linear-gradient(transparent,#0B100E)}
</style></head><body><div class="c">
  <div class="t"><span class="chip"><i></i>${esc(chip)}</span><h1>${esc(title)}</h1><p>${esc(text)}</p></div>
  <div class="f"><img src="${img}"></div><div class="fade"></div>
</div></body></html>`;

const port = 9933 + Math.floor(Math.random() * 300);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pcards-"));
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
  const jobs = Object.entries(CARDS).flatMap(([lang, list]) => list.map((c) => [lang, c]));
  const worker = async () => {
    for (let j; (j = jobs.shift());) {
      const [lang, [name, chip, title, text, top]] = j;
      const img = `data:image/webp;base64,${fs.readFileSync(path.join(SRC, lang, `${name}.webp`)).toString("base64")}`;
      const file = path.join(dir, `${lang}-${name}.html`);
      fs.writeFileSync(file, html(img, chip, title, text, top));
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
      const c = await connect(t.webSocketDebuggerUrl);
      await c.send("Page.enable");
      await c.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
      await c.send("Page.navigate", { url: "file:///" + file.replace(/\\/g, "/") });
      for (let i = 0; i < 40; i++) {
        await sleep(300);
        const r = await c.send("Runtime.evaluate", { returnByValue: true, expression: "document.readyState==='complete' && document.fonts.status==='loaded' && document.images[0]?.complete" });
        if (r.result.value) break;
      }
      await sleep(400);
      const { data } = await c.send("Page.captureScreenshot", { format: "webp", quality: 88 });
      const out = path.join(OUT, lang, `${name}.webp`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, Buffer.from(data, "base64"));
      console.log(out);
      c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
} finally {
  proc.kill(); await sleep(500);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
