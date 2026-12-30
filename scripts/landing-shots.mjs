// Fotografa o painel de verdade com dados fictícios e salva as imagens da landing.
// Uso: suba o site (npm run dev) e rode: node scripts/landing-shots.mjs http://localhost:8080 [pasta de saída]
// Nada vai ao banco: toda chamada ao Supabase é respondida aqui dentro com os dados abaixo.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:8080";
const OUT = process.argv[3] ?? "public/landing";
const ONLY = process.argv[4];
const BROWSER = [process.env.BROWSER_PATH, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));

/** Telas: arquivo, endereço, tamanho e, se precisar, onde rolar. */
const DESK = { w: 1440, h: 810, scale: 1600 / 1440 };
const PHONE = { w: 390, h: 844, scale: 600 / 390, mobile: true };
const SHOTS = [
  ["d-overview", "/dashboard", DESK], ["d-cards", "/cartoes/meus", DESK], ["d-fixed", "/gastos-fixos", DESK], ["d-analysis", "/analise", DESK], 
  // recortes usados na seção dos cursores
  ["c-analysis", "/analise", DESK, [262, 66, 1166, 402]], ["c-cards", "/cartoes/meus", DESK, [262, 78, 1166, 376]], ["c-fixed", "/gastos-fixos", DESK, [262, 66, 1166, 402]],
  // topo do e-mail do 1 ano grátis: o próprio modal, sem texto nem botões (vai para public/email)
  ["free-year", "/dashboard?novidades=1", { w: 1000, h: 760, scale: 1120 / 640 }, "modal"],
  ["m-overview", "/dashboard", PHONE], ["m-cards", "/cartoes/meus", PHONE], ["m-fixed", "/gastos-fixos", PHONE], ["m-analysis", "/analise", PHONE], 
];

/** Roda dentro da página, antes do app. */
const mock = (en) => {
  // Para a página, hoje é sempre dia 25 do mês atual: as fotos saem iguais em qualquer dia, sem conta atrasada.
  const Real = Date, t = new Real(), shift = new Real(t.getFullYear(), t.getMonth(), 25, 10) - t;
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  const uid = "00000000-0000-4000-8000-000000000001", L = (a, b) => (en ? a : b);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = new Date(), month = (k = 0) => iso(new Date(now.getFullYear(), now.getMonth() + k, 1));
  const at = (day, k = 0) => iso(new Date(now.getFullYear(), now.getMonth() + k, day));
  const next = (day) => (day >= now.getDate() ? at(day) : at(day, 1));
  const base = { user_id: uid, created_at: `${month(-7)}T12:00:00Z`, updated_at: `${month(-1)}T12:00:00Z` };
  const sub = (id, name, value, day, card_id = null) => ({ ...base, id, name, value, frequency: "monthly", renewal_date: next(day), is_active: true, payment_method: "credit", card_id, website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: null });
  const card = (id, name, last4, p) => ({ ...base, id, name, last4, bank: null, network: "visa", format: "physical", kind: "credit", color: "preto", pattern: "relevo", closing_day: 3, due_day: 10, credit_limit: null, ...p });
  const inst = (id, name, installment_value, total, current, day, card_id) => ({ ...base, id, name, installment_value, total_value: installment_value * total, total_installments: total, current_installment: current, due_day: day, start_date: month(1 - current), end_date: month(total - current), is_active: true, alert_enabled: true, card_id, card_name: null, category: null });
  const bill = (id, card_id, card_name, amount, day, k, is_paid) => ({ ...base, id, card_id, card_name, amount, due_date: at(day, k), reference_month: month(k), is_paid, paid_at: null });
  const fixed = (id, name, category, amount, due_day, varies = false) => ({ ...base, id, name, category, amount, due_day, varies, card_id: null, start_month: month(-6), end_month: null });
  const DB = {
    profiles: [{ ...base, id: uid, full_name: L("Emily Carter", "Marina Souza"), email: "demo@example.com", avatar_url: null, monthly_income: 7200 }],
    user_subscriptions: [{ ...base, id: "u", plan: "premium", status: "active", current_period_end: `${month(8)}T00:00:00Z` }],
    subscriptions: [sub("s1", "Netflix", 44.9, 3, "k1"), sub("s2", "Spotify", 23.9, 5, "k1"), sub("s3", "YouTube Premium", 26.9, 17, "k2"), sub("s4", "iCloud+", 14.9, 10, "k1"), sub("s5", "Disney+", 46.9, 24, "k2"), sub("s6", "ChatGPT", 99.9, 27, "k2")],
    user_cards: [card("k1", L("Everyday", "Dia a dia"), "4821", { network: "mastercard", color: "verde", pattern: "luz", credit_limit: 6000 }), card("k2", L("Travel", "Viagens"), "0917", { closing_day: 20, due_day: 28 }), card("k3", L("Online purchases", "Compras online"), "3350", { format: "virtual", network: "mastercard", color: "grafite", due_day: 15 })],
    card_installments: [inst("p1", L("Refrigerator", "Geladeira"), 219.9, 12, 4, 10, "k1"), inst("p2", L("Laptop", "Notebook"), 389, 10, 7, 28, "k2"), inst("p3", L("Running shoes", "Tênis de corrida"), 89.9, 4, 3, 10, "k1")],
    credit_card_bills: [bill("f1", "k1", L("Everyday", "Dia a dia"), 1284.37, 10, 0, true), bill("f2", "k2", L("Travel", "Viagens"), 1642.9, 28, 0, false), ...[-1, -2, -3, -4, -5].flatMap((k, i) => [bill(`g${i}`, "k1", L("Everyday", "Dia a dia"), [1510.2, 1192.4, 1731.9, 1388.1, 1240.6][i], 10, k, true), bill(`h${i}`, "k2", L("Travel", "Viagens"), [1180.5, 1420.8, 990.3, 1301.7, 1088.2][i], 28, k, true)])],
    fixed_expenses: [fixed("x1", L("Rent", "Aluguel"), "Moradia", 1850, 5), fixed("x2", L("Electricity", "Luz"), "Contas da casa", 186.4, 14, true), fixed("x3", L("Internet", "Internet"), "Internet e celular", 109.9, 20), fixed("x4", L("Gym", "Academia"), "Saúde", 119.9, 8), fixed("x5", L("Health insurance", "Plano de saúde"), "Saúde", 420, 26)],
    fixed_expense_months: [["x1", 1850], ["x2", 186.4], ["x4", 119.9], ["x3", 109.9]].map(([id, amount], i) => ({ ...base, id: `fm${i}`, expense_id: id, fixed_id: id, fixed_expense_id: id, month: month(), amount, paid_at: `${at(6)}T12:00:00Z` })),
    user_dashboard_prefs: [{ user_id: uid, answers: { salary: { work: "clt", varies: false, months: {}, pays: [{ amount: 7200, when: { on: "fifth" } }] } } }],
    financings: [], loans: [], debts: [],
    tasks: [{ ...base, id: "t1", title: L("Cancel the free trial", "Cancelar o teste grátis"), completed: false, due_date: at(29), priority: "medium", category: null }],
    // admin só na foto do aviso, que ainda está em teste
    user_roles: location.search.includes("novidades") ? [{ role: "admin", user_id: uid }] : [],
    site_settings: [{ key: "development_banner", value: { enabled: false } }],
    plan_ticket_seen: [{ user_id: uid, signature: "premium:sem-stripe" }],
  };
  const realFetch = window.fetch.bind(window);
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Content-Range": "0-0/0" } });
  const user = { id: uid, aud: "authenticated", role: "authenticated", email: "demo@example.com", user_metadata: { full_name: DB.profiles[0].full_name }, app_metadata: {}, created_at: base.created_at };
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url ?? String(input), location.href);
    if (!/supabase\.(co|in)$/.test(url.hostname)) return realFetch(input, init);
    if (url.pathname.startsWith("/auth/")) return json(url.pathname.endsWith("/user") ? user : session);
    const m = /\/rest\/v1\/(\w+)$/.exec(url.pathname);
    if (!m) return json(url.pathname.includes("/rpc/") ? null : {});
    let rows = DB[m[1]] ?? [];
    const missing = !DB[m[1]]; if (missing) (window.__miss ??= []).push(m[1]);
    const h = new Headers(init?.headers ?? (typeof input === "object" ? input.headers : undefined));
    if ((h.get("accept") ?? "").includes("pgrst.object")) return rows.length ? json(rows[0]) : json({ code: "PGRST116", message: "0 rows", details: "The result contains 0 rows" }, 406);
    return json(rows);
  };
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 36000;
  const session = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: uid, exp, role: "authenticated" })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 36000, expires_at: exp, user };
  const get = Storage.prototype.getItem;
  Storage.prototype.getItem = function (k) { return /^sb-.*-auth-token$/.test(k) ? JSON.stringify(session) : k === "mc:lang" ? (en ? "en" : "pt-BR") : get.call(this, k); };
  localStorage.setItem("mc:salary-visible", "1"); // dados fictícios: a foto mostra tudo
  for (const k of ["mc:privacy-news-seen:", "mc:privacy-news-test-seen:", "mc:free-year-dismissed:", "mc:free-year-test-dismissed:"]) localStorage.setItem(k + uid, "1");
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = "#pl,[role=marquee],[aria-label='Dar feedback'],[aria-label='Give feedback']{display:none!important} ::-webkit-scrollbar{display:none} *{caret-color:transparent!important}";
    document.head.append(s);
  });
};

const port = 9333 + Math.floor(Math.random() * 300);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shots-"));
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
  const shoot = async (en, [name, query, v, clip]) => {
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const c = await connect(t.webSocketDebuggerUrl);
    await c.send("Page.enable");
    await c.send("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: v.scale, mobile: !!v.mobile });
    await c.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await c.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await c.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${mock})(${en})` });
    await c.send("Page.navigate", { url: `${BASE}${query}` });
    for (let i = 0; i < 60; i++) {
      await sleep(500);
      const r = await c.send("Runtime.evaluate", { expression: "document.querySelector('main')&&!document.querySelector('.animate-pulse')&&document.fonts.status==='loaded'", returnByValue: true });
      if (r.result.value) break;
    }
    // Espera a tela certa ficar pronta (três conferências seguidas).
    const want = JSON.stringify(query);
    let ok = 0;
    for (let i = 0; i < 40 && ok < 3; i++) {
      const r = await c.send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        if (location.pathname === "/auth") return false;
        if (location.pathname + location.search !== ${want}) { history.pushState({}, "", ${want}); dispatchEvent(new PopStateEvent("popstate")); return false; }
        const t = document.body.innerText;
        return t.length > 250 && /R\\$/.test(t + (${want}.includes("cartoes") ? "R$" : "")) && !/Loading\\.|Carregando|Somando|Adding up/.test(t) && !document.querySelector(".animate-pulse");
      })()` });
      ok = r.result.value ? ok + 1 : 0;
      await sleep(600);
    }
    if (ok < 3) throw new Error(`${name}: a tela não carregou`);
    await sleep(3000);
    const info = await c.send("Runtime.evaluate", { expression: "location.pathname+location.search", returnByValue: true });
    if (clip === "modal") {
      const r = await c.send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
        const s = document.createElement("style");
        s.textContent = "[data-free-year]{width:640px!important;border-radius:0!important;box-shadow:none!important;animation:none!important} [data-free-year] button,[data-free-year] [data-free-year-extra]{display:none!important}";
        document.head.append(s);
        const b = document.querySelector("[data-free-year]").getBoundingClientRect();
        return [b.x, b.y, b.width, b.height - 40];
      })()` });
      clip = r.result.value; await sleep(300);
    }
    const { data } = await c.send("Page.captureScreenshot", { ...(name === "free-year" ? { format: "png" } : { format: "webp", quality: 88 }), ...(clip && { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: 1 } }) });
    const file = name === "free-year" ? path.join(OUT, "..", "email", `free-year-${en ? "en" : "pt"}.png`) : path.join(OUT, en ? "en" : "pt", `${name}.webp`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    console.log(file, info.result.value);
    c.close(); await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
  };
  const jobs = [true, false].flatMap((en) => SHOTS.filter(([n]) => !ONLY || new RegExp(ONLY).test(n)).map((s) => [en, s]));
  const worker = async () => { for (let j; (j = jobs.shift());) await shoot(...j); };
  await Promise.all([worker(), worker(), worker(), worker()]);
} finally {
  proc.kill(); await sleep(500);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
