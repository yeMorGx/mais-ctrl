/**
 * Backend falso do /demo: responde ao Supabase em memória, com dados totalmente fictícios.
 * Nada sai do navegador e nada é gravado no banco. Recarregar a página volta ao começo.
 * Só é instalado quando o endereço começa com /demo (ver install.ts).
 */
export const DEMO_USER_ID = "d3m0-0000-4000-8000-000000000001";

type Row = Record<string, any>;
const uuid = (n: number) => `d3m0-${String(n).padStart(4, "0")}-4000-8000-000000000000`;
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const monthStart = (k = 0) => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth() + k, 1)); };
const day = (n: number, k = 0) => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth() + k, n)); };
const now = () => new Date().toISOString();

const base = (id: number) => ({ id: uuid(id), user_id: DEMO_USER_ID, created_at: `${monthStart(-7)}T12:00:00Z`, updated_at: now() });

/* ---- dados fictícios ---- */
const SEED: Record<string, Row[]> = {
  profiles: [{ id: DEMO_USER_ID, full_name: "Marina Souza", email: "marina@exemplo.com", avatar_url: null, created_at: `${monthStart(-7)}T12:00:00Z` }],
  user_subscriptions: [{ ...base(1), user_id: DEMO_USER_ID, plan: "premium", status: "active", current_period_end: addDays(240) + "T00:00:00Z" }],
  user_roles: [],
  site_settings: [{ key: "development_banner", value: { enabled: false } }, { key: "free_year_cutoff", value: null }],
  plan_ticket_seen: [{ user_id: DEMO_USER_ID, signature: "premium:sem-stripe" }],
  user_dashboard_prefs: [{ user_id: DEMO_USER_ID, answers: { salary: { work: "clt", varies: false, months: {}, pays: [{ amount: 7200, when: { on: "fifth" } }] } }, layout: {} }],
  user_notification_preferences: [],
  subscriptions: [
    { ...base(10), name: "StreamBox", value: 44.9, frequency: "monthly", renewal_date: day(3), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(11), name: "MusicPlus", value: 23.9, frequency: "monthly", renewal_date: day(5), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(12), name: "VideoClub Kids", value: 26.9, frequency: "monthly", renewal_date: day(17), is_active: true, payment_method: "credit", card_id: uuid(31), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(13), name: "CloudSpace", value: 14.9, frequency: "monthly", renewal_date: day(10), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(14), name: "Cursos Online Aprenda", value: 359.9, frequency: "yearly", renewal_date: day(26), is_active: true, payment_method: "credit", card_id: null, website: null, next_value: null, plan_to_cancel: true, trial_end_date: null, category: "Assinaturas" },
    { ...base(15), name: "Assistente Texto Pro", value: 99.9, frequency: "monthly", renewal_date: day(27), is_active: true, payment_method: "credit", card_id: uuid(31), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
  ],
  user_cards: [
    { ...base(30), name: "Dia a dia", bank: "Banco Azul", last4: "4821", network: "mastercard", format: "physical", kind: "credit", color: "verde", pattern: "luz", closing_day: 3, due_day: 10, credit_limit: 6000, card_name: null },
    { ...base(31), name: "Viagens", bank: "Nexo", last4: "0917", network: "visa", format: "physical", kind: "credit", color: "preto", pattern: "relevo", closing_day: 20, due_day: 28, credit_limit: 9000 },
    { ...base(32), name: "Compras online", bank: "Verde Bank", last4: "3350", network: "mastercard", format: "virtual", kind: "credit", color: "grafite", pattern: "liso", closing_day: 3, due_day: 15, credit_limit: 2500 },
  ],
  credit_card_bills: [
    { ...base(40), card_id: uuid(30), card_name: "Dia a dia", amount: 1284.37, due_date: day(10), reference_month: monthStart(), is_paid: false, paid_at: null },
    { ...base(41), card_id: uuid(31), card_name: "Viagens", amount: 1642.9, due_date: day(28), reference_month: monthStart(), is_paid: false, paid_at: null },
    ...[-1, -2, -3, -4, -5].flatMap((k, i) => [
      { ...base(50 + i), card_id: uuid(30), card_name: "Dia a dia", amount: [1510.2, 1192.4, 1731.9, 1388.1, 1240.6][i], due_date: day(10, k), reference_month: monthStart(k), is_paid: true, paid_at: day(10, k) },
      { ...base(60 + i), card_id: uuid(31), card_name: "Viagens", amount: [1180.5, 1420.8, 990.3, 1301.7, 1088.2][i], due_date: day(28, k), reference_month: monthStart(k), is_paid: true, paid_at: day(28, k) },
    ]),
  ],
  card_installments: [
    { ...base(70), name: "Geladeira", card_id: uuid(30), card_name: "Dia a dia", installment_value: 219.9, total_value: 2638.8, total_installments: 12, current_installment: 5, due_day: 10, start_date: monthStart(-4), end_date: monthStart(7), is_active: true, alert_enabled: true, category: "Casa" },
    { ...base(71), name: "Notebook", card_id: uuid(31), card_name: "Viagens", installment_value: 389, total_value: 3890, total_installments: 10, current_installment: 8, due_day: 28, start_date: monthStart(-7), end_date: monthStart(2), is_active: true, alert_enabled: true, category: "Eletrônicos" },
    { ...base(72), name: "Tênis de corrida", card_id: uuid(30), card_name: "Dia a dia", installment_value: 89.9, total_value: 359.6, total_installments: 4, current_installment: 4, due_day: 10, start_date: monthStart(-3), end_date: monthStart(0), is_active: true, alert_enabled: true, category: "Lazer" },
  ],
  fixed_expenses: [
    { ...base(80), name: "Aluguel", category: "Moradia", amount: 1850, due_day: 5, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(81), name: "Luz", category: "Contas da casa", amount: 186.4, due_day: 14, varies: true, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(82), name: "Internet", category: "Internet e celular", amount: 109.9, due_day: 20, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(83), name: "Academia", category: "Saúde", amount: 119.9, due_day: 8, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(84), name: "Plano de saúde", category: "Saúde", amount: 420, due_day: 26, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
  ],
  fixed_expense_months: [
    { ...base(90), expense_id: uuid(80), month: monthStart(), amount: null, paid_at: `${day(5)}T12:00:00Z` },
    { ...base(91), expense_id: uuid(81), month: monthStart(), amount: 186.4, paid_at: `${day(14)}T12:00:00Z` },
    { ...base(92), expense_id: uuid(83), month: monthStart(), amount: null, paid_at: `${day(8)}T12:00:00Z` },
  ],
  financings: [],
  loans: [{ ...base(100), name: "Empréstimo Pessoal Exemplo", installment_value: 412.5, total_installments: 24, paid_installments: 9, due_day: 12, status: "active", institution: "Banco Azul", start_date: monthStart(-9) }],
  debts: [
    { ...base(110), type: "i_owe", person_name: "Carlos", debt_name: "Empréstimo de um amigo", total_value: 600, is_installment: false, installment_value: null, payment_date: day(18), is_paid: false, paid_at: null, alert_enabled: true },
    { ...base(111), type: "they_owe", person_name: "Júlia", debt_name: "Jantar", total_value: 180, is_installment: false, installment_value: null, payment_date: day(-3), is_paid: false, paid_at: null, alert_enabled: true },
  ],
  tasks: [
    { ...base(120), title: "Cancelar o teste do VideoClub", completed: false, due_date: day(9), priority: "medium", category: "Pessoal" },
    { ...base(121), title: "Comparar planos de internet", completed: false, due_date: day(20), priority: "low", category: "Casa" },
    { ...base(122), title: "Revisar gastos do cartão", completed: true, due_date: day(-2), priority: "high", category: "Financeiro" },
  ],
  web_purchases: [
    { ...base(130), store: "Loja Exemplo", item: "Fone sem fio", amount: 129.9, purchased_on: day(-2), kind: "purchase", billing_cycle: null, category: "Compras", url: null, source: "manual" },
    { ...base(131), store: "Mercado Virtual", item: "Livro de receitas", amount: 54.9, purchased_on: day(-6), kind: "purchase", billing_cycle: null, category: "Educação", url: null, source: "extension" },
    { ...base(132), store: "Loja Exemplo", item: "Capa para celular", amount: 49.9, purchased_on: monthStart(-1), kind: "purchase", billing_cycle: null, category: "Compras", url: null, source: "extension" },
  ],
  investments: [
    { ...base(140), name: "ABCD3", type: "acao", ticker: "ABCD3", institution: "Corretora Exemplo", quantity: 100, avg_price: 31.2, invested_amount: null, current_amount: null, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
    { ...base(141), name: "FIIX11", type: "fii", ticker: "FIIX11", institution: "Corretora Exemplo", quantity: 20, avg_price: 158, invested_amount: null, current_amount: null, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
    { ...base(142), name: "CDB Banco Exemplo", type: "cdb", ticker: null, institution: "Banco Azul", quantity: null, avg_price: null, invested_amount: 5000, current_amount: null, rate_mode: "cdi", rate_value: 110, start_date: day(-400), maturity_date: day(700) },
    { ...base(143), name: "Reserva de emergência", type: "reserva", ticker: null, institution: "Nexo", quantity: null, avg_price: null, invested_amount: 2000, current_amount: 2000, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
  ],
  investment_trades: [
    { ...base(150), investment_id: uuid(140), side: "buy", traded_on: "2026-02-10", quantity: 100, price: 31.2, fees: 0, estimated: false },
    { ...base(151), investment_id: uuid(141), side: "buy", traded_on: "2026-03-05", quantity: 20, price: 158, fees: 0, estimated: false },
    { ...base(152), investment_id: uuid(142), side: "buy", traded_on: day(-400), quantity: 1, price: 5000, fees: 0, estimated: true },
    { ...base(153), investment_id: uuid(143), side: "buy", traded_on: day(-200), quantity: 1, price: 2000, fees: 0, estimated: true },
  ],
  invites: [], couples: [], couple_split: [], couple_invites: [], couple_activities: [], shared_subscriptions: [], shared_subscription_partners: [],
  affiliates: [], commissions: [], payout_requests: [], referrals: [], changelog: [], changelog_reads: [], support_messages: [], support_contacts: [],
  chat_sessions: [], user_feedback: [], subscription_plans: [], bank_transactions: [], pluggy_items: [], pluggy_accounts: [], pluggy_transactions: [],
  price_targets: [], asset_watchlist: [], investment_targets: [], financing_payments: [], loan_payments: [], extension_tokens: [],
};

const FUNCTIONS: Record<string, (body: any) => unknown> = {
  "check-subscription": () => ({ subscribed: true, plan: "premium", status: "active" }),
  "market-quotes": () => ({ quotes: {}, factors: {}, indices: { cdi: 13.65, selic: 13.75, ipca12m: 4.47 }, brapiToken: false, marketOpen: false }),
  "asset-detail": () => ({ error: "Dados de mercado indisponíveis no demo." }),
  "ctrl-ai-chat": () => ({ reply: "Este é o demo: as respostas da Ctrl AI são fictícias." }),
};

/* ---- tabelas em memória ---- */
const store: Record<string, Row[]> = Object.fromEntries(Object.entries(SEED).map(([k, v]) => [k, structuredClone(v)]));
const tableOf = (t: string) => (store[t] ??= []);

type Filter = (r: Row) => boolean;
const parseFilters = (params: URLSearchParams): { filters: Filter[]; order?: [string, boolean]; limit?: number; onConflict?: string } => {
  const filters: Filter[] = [];
  let order: [string, boolean] | undefined;
  let limit: number | undefined;
  for (const [k, raw] of params) {
    if (k === "select" || k === "columns") continue;
    if (k === "order") { const [col, dir] = raw.split("."); order = [col, dir !== "desc"]; continue; }
    if (k === "limit") { limit = Number(raw); continue; }
    if (k === "offset" || k === "on_conflict") continue;
    const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|is|in)\.(.*)$/.exec(raw);
    if (!m) continue;
    const [, neg, op, val] = m;
    const test = (r: Row): boolean => {
      const v = r[k];
      switch (op) {
        case "eq": return String(v) === val;
        case "neq": return String(v) !== val;
        case "gt": return v != null && v > val;
        case "gte": return v != null && v >= val;
        case "lt": return v != null && v < val;
        case "lte": return v != null && v <= val;
        case "is": return val === "null" ? v == null : String(v) === val;
        case "in": return val.replace(/[()]/g, "").split(",").includes(String(v));
      }
      return true;
    };
    filters.push(neg ? (r) => !test(r) : test);
  }
  return { filters, order, limit, onConflict: params.get("on_conflict") ?? undefined };
};

const json = (body: unknown, status = 200, count?: number) => new Response(body === undefined ? null : JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", ...(count !== undefined ? { "Content-Range": `0-${Math.max(count - 1, 0)}/${count}` } : {}) },
});

const session = () => {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 36000;
  const user = { id: DEMO_USER_ID, aud: "authenticated", role: "authenticated", email: "marina@exemplo.com", user_metadata: { full_name: "Marina Souza" }, app_metadata: {}, created_at: `${monthStart(-7)}T12:00:00Z` };
  return { user, s: { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: DEMO_USER_ID, exp, role: "authenticated" })}.demo`, refresh_token: "demo", token_type: "bearer", expires_in: 36000, expires_at: exp, user } };
};

export const handle = async (url: URL, init: RequestInit | undefined, input: RequestInfo | URL): Promise<Response | null> => {
  const method = (init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
  const bodyText = typeof init?.body === "string" ? init.body : "";
  const body = bodyText ? JSON.parse(bodyText) : undefined;

  if (url.pathname.startsWith("/auth/v1/")) {
    const { user, s } = session();
    if (url.pathname.endsWith("/user")) return json(user);
    if (url.pathname.endsWith("/token")) return json(s);
    return json({});
  }
  const fn = /^\/functions\/v1\/([a-z-]+)/.exec(url.pathname);
  if (fn) return json((FUNCTIONS[fn[1]] ?? (() => ({ success: true, demo: true })))(body));
  if (url.pathname.startsWith("/rest/v1/rpc/")) return json(null);
  const rest = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname);
  if (!rest) return null;
  const table = rest[1];
  const rows = tableOf(table);
  const { filters, order, limit, onConflict } = parseFilters(url.searchParams);
  const single = (init?.headers ? new Headers(init.headers) : new Headers()).get("accept")?.includes("pgrst.object");
  const pick = (list: Row[]) => {
    let out = list.filter((r) => filters.every((f) => f(r)));
    if (order) out = [...out].sort((a, b) => (a[order[0]] > b[order[0]] ? 1 : -1) * (order[1] ? 1 : -1));
    if (limit) out = out.slice(0, limit);
    return out;
  };

  if (method === "GET" || method === "HEAD") {
    const out = pick(rows);
    if (single) return out.length ? json(out[0]) : json({ code: "PGRST116", message: "0 rows" }, 406);
    return json(out, 200, out.length);
  }
  const prefer = new Headers(init?.headers).get("prefer") ?? "";
  if (method === "POST") {
    const list: Row[] = Array.isArray(body) ? body : [body];
    const inserted: Row[] = [];
    for (const r of list) {
      const keys = onConflict ? onConflict.split(",") : null;
      const hit = keys ? rows.find((x) => keys.every((k) => String(x[k]) === String(r[k]))) : undefined;
      if (hit) {
        if (prefer.includes("ignore-duplicates")) continue;
        Object.assign(hit, r, { updated_at: now() }); inserted.push(hit); continue;
      }
      const row = { id: crypto.randomUUID(), user_id: DEMO_USER_ID, created_at: now(), updated_at: now(), ...r };
      rows.push(row); inserted.push(row);
    }
    return prefer.includes("return=representation") ? json(single ? inserted[0] : inserted, 201) : new Response(null, { status: 201 });
  }
  if (method === "PATCH") {
    const hits = pick(rows);
    hits.forEach((h) => Object.assign(h, body, { updated_at: now() }));
    return prefer.includes("return=representation") ? json(hits, 200) : new Response(null, { status: 204 });
  }
  if (method === "DELETE") {
    const hits = pick(rows);
    store[table] = rows.filter((r) => !hits.includes(r));
    return prefer.includes("return=representation") ? json(hits, 200) : new Response(null, { status: 204 });
  }
  return null;
};

export const sessionKey = /^sb-.*-auth-token$/;
export const sessionValue = () => JSON.stringify(session().s);
