// supabase/functions/_src/main.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

// supabase/functions/_shared/push.ts
var toFcm = (token, lang, n) => {
  const t = lang === "en" ? n.en : n.pt;
  return { message: { token, android: { priority: "HIGH", ttl: "86400s" }, data: { title: t.title, body: t.body, path: n.path, tag: n.tag, ...t.action && n.actionPath && { action: t.action, action_path: n.actionPath } } } };
};
var sendPush = async (to, devices, note2) => {
  const post = to.post ?? fetch, gone = [];
  let sent = 0;
  await Promise.all(devices.map(async (d) => {
    try {
      const res = await post(`https://fcm.googleapis.com/v1/projects/${to.project}/messages:send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${to.token}`, "Content-Type": "application/json" },
        body: JSON.stringify(toFcm(d.token, d.lang, note2))
      });
      const answer = await res.text();
      if (res.ok) sent++;
      else if (answer.includes("UNREGISTERED")) gone.push(d.token);
      else console.log(`[PUSH] recusado ${res.status}`);
    } catch {
      console.log("[PUSH] sem resposta");
    }
  }));
  return { sent, gone };
};
var b64 = (b) => btoa(typeof b === "string" ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var pushAccess = async (secret) => {
  if (!secret) return null;
  try {
    const key = JSON.parse(secret), now = Math.floor(Date.now() / 1e3);
    const pem = atob(key.private_key.replace(/-----[^-]+-----|\s/g, ""));
    const signer = await crypto.subtle.importKey("pkcs8", Uint8Array.from(pem, (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    const head = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }))}`;
    const sign = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signer, new TextEncoder().encode(head));
    const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${b64(sign)}` }) });
    if (!res.ok) {
      console.log(`[PUSH] acesso recusado ${res.status}`);
      return null;
    }
    return { project: key.project_id, token: (await res.json()).access_token };
  } catch {
    console.log("[PUSH] chave de servi\xE7o inv\xE1lida");
    return null;
  }
};

// supabase/functions/_shared/spread.ts
var BANDS = {
  early: [8 * 60, 9 * 60],
  morning: [9 * 60 + 30, 11 * 60 + 30],
  lunch: [12 * 60, 13 * 60 + 30],
  afternoon: [14 * 60 + 30, 16 * 60 + 30],
  dusk: [17 * 60 + 30, 19 * 60],
  night: [19 * 60 + 30, 20 * 60 + 30]
};
var ORDER = Object.keys(BANDS);
var KIND_BAND = {
  // O que é para fazer ou lembrar hoje.
  me_salary: "early",
  me_today: "early",
  me_task: "early",
  me_arrives: "early",
  in_exdate: "early",
  me_summary: "morning",
  me_debt: "morning",
  me_invoice: "morning",
  me_lastpart: "morning",
  me_over: "morning",
  in_dividend: "morning",
  in_contrib: "morning",
  sh_remind: "morning",
  me_bestday: "lunch",
  me_pricier: "lunch",
  me_closed: "lunch",
  me_limit: "lunch",
  sh_late: "lunch",
  dr_fuel: "lunch",
  dr_bestday: "lunch",
  me_return: "afternoon",
  me_similar: "afternoon",
  me_statement: "afternoon",
  me_more: "afternoon",
  me_less: "afternoon",
  sh_pending: "afternoon",
  in_maturity: "afternoon",
  dr_oil: "afternoon",
  ac_recap: "afternoon",
  sh_due: "dusk",
  me_away: "dusk",
  me_tip: "night",
  me_unused: "night"
};
var bandOf = (kind) => KIND_BAND[kind] ?? "morning";
var chance = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ h >>> 16, 73244475);
  h = Math.imul(h ^ h >>> 16, 73244475);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
var at = (today, minute) => new Date(Date.parse(`${today}T00:00:00-03:00`) + minute * 6e4).toISOString();
var sendAt = (band, seed, today, now = /* @__PURE__ */ new Date()) => {
  const [from, to] = BANDS[band], when = at(today, from + Math.floor(chance(`${seed}:${today}:${band}`) * (to - from)));
  return when > now.toISOString() ? when : now.toISOString();
};
var plan = (list, bandFor, join, user, source, today, now = /* @__PURE__ */ new Date()) => ORDER.flatMap((band) => {
  const note2 = join(list.filter((a) => bandFor(a) === band), band);
  return note2 ? [{ user_id: user, key: `${source}:${band}:${today}`, note: note2, send_at: sendAt(band, `${user}:${source}`, today, now) }] : [];
});

// src/lib/fixedExpenses.ts
var ym = (iso) => iso.slice(0, 7);
var fixedIn = (row, months, month) => {
  if (ym(month) < ym(row.start_month) || row.end_month && ym(month) > ym(row.end_month)) return null;
  const entry = months.find((m) => m.expense_id === row.id && ym(m.month) === ym(month));
  return { amount: Number(entry?.amount ?? row.amount), paid: !!entry?.paid_at, entry };
};

// src/lib/cardMonth.ts
var index = (iso) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
var fromIndex = (i) => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, "0")}-01`;
var shiftMonth = (month, by) => fromIndex(index(month) + by);
var paidCount = (i) => i.is_active ? Math.min(i.current_installment - 1, i.total_installments) : i.total_installments;
var numberIn = (i, month) => index(month) - index(i.start_date) + 1;
var subscriptionIn = (s, month) => {
  if (s.created_at && index(month) < index(s.created_at)) return null;
  const gap = index(month) - index(s.renewal_date);
  const every2 = { annual: 12, yearly: 12, semiannual: 6, quarterly: 3 }[s.frequency] ?? 1;
  if (gap % every2 !== 0) return null;
  const value = gap >= 0 && s.next_value != null ? s.next_value : s.value;
  return Number(value) * ({ weekly: 4, daily: 30 }[s.frequency] ?? 1);
};
var cents = (n) => Math.round(n * 100) / 100;
var cardMonth = (cardId, data, month) => {
  const bill = data.bills.find((b) => b.card_id === cardId && b.reference_month.slice(0, 7) === month.slice(0, 7)) ?? null;
  const items = [];
  for (const row of data.installments) {
    if (row.card_id !== cardId) continue;
    const number = numberIn(row, month);
    if (number < 1 || number > row.total_installments) continue;
    items.push({ key: `i-${row.id}`, kind: "installment", row, number, name: row.name, amount: Number(row.installment_value), paid: number <= paidCount(row) });
  }
  for (const row of data.subscriptions) {
    if (row.card_id !== cardId) continue;
    const amount = subscriptionIn(row, month);
    if (amount == null) continue;
    const paid2 = data.payments.some((p) => p.subscription_id === row.id && p.month.slice(0, 7) === month.slice(0, 7));
    items.push({ key: `s-${row.id}`, kind: "subscription", row, name: row.name, amount, paid: paid2, website: row.website });
  }
  for (const row of data.fixed) {
    const now = row.card_id === cardId ? fixedIn(row, data.fixedMonths, month) : null;
    if (now) items.push({ key: `g-${row.id}`, kind: "fixed", row, name: row.name, amount: now.amount, paid: now.paid });
  }
  const known = cents(items.reduce((s, i) => s + i.amount, 0));
  const total = bill ? Number(bill.amount) : known;
  const paidItems = cents(items.filter((i) => i.paid).reduce((s, i) => s + i.amount, 0));
  const paid = bill?.is_paid ? total : Math.min(total, paidItems);
  return { bill, items, known, total, paid, left: cents(total - paid), other: bill ? Math.max(0, cents(total - known)) : 0 };
};

// src/lib/income.ts
var WORK_LABEL = { clt: "CLT", pj: "PJ", autonomo: "Aut\xF4nomo", beneficio: "Aposentadoria ou benef\xEDcio", outro: "Outro" };
var pad = (n) => String(n).padStart(2, "0");
var easter = (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
};
var HOLIDAYS = /* @__PURE__ */ new Set(["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"]);
var isHoliday = (d) => {
  if (HOLIDAYS.has(`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)) return true;
  const good = easter(d.getFullYear());
  good.setDate(good.getDate() - 2);
  return good.getMonth() === d.getMonth() && good.getDate() === d.getDate();
};
var fifthBusinessDay = (year, month) => {
  const d = new Date(year, month, 1);
  for (let n = 0; ; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && !isHoliday(d)) n++;
    if (n === 5) break;
  }
  while (d.getDay() === 6 || d.getDay() === 0 || isHoliday(d)) d.setDate(d.getDate() - 1);
  return d;
};
var payDate = (when, month) => {
  const [y, m] = [month.getFullYear(), month.getMonth()];
  if (when.on === "fifth") return fifthBusinessDay(y, m);
  return new Date(y, m, Math.min(Math.max(when.day, 1), new Date(y, m + 1, 0).getDate()));
};
var readSetup = (raw) => {
  const r = raw;
  if (!r || typeof r !== "object" || !Array.isArray(r.pays)) return null;
  const pays = r.pays.filter((p) => !!p && Number(p.amount) > 0 && (p.when?.on === "fifth" || p.when?.on === "day" && Number(p.when.day) >= 1 && Number(p.when.day) <= 31));
  if (!pays.length) return null;
  const months = Object.fromEntries(Object.entries(r.months ?? {}).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && Number(v) >= 0));
  return { work: r.work && r.work in WORK_LABEL ? r.work : "outro", pays, varies: !!r.varies, months };
};

// src/lib/monthTotal.ts
var plain = (s) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
var monthCharges = (src, month) => {
  const ym2 = month.slice(0, 7);
  const [year, m] = [Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1];
  const last = new Date(year, m + 1, 0).getDate();
  const at2 = (day) => new Date(year, m, Math.min(Math.max(day || 1, 1), last));
  const dayOf = (iso) => Number(iso.slice(8, 10));
  const list = [];
  for (const b of src.bills) {
    if (b.reference_month.slice(0, 7) !== ym2) continue;
    const due = b.due_date?.slice(0, 7) === ym2 ? at2(dayOf(b.due_date)) : at2(last);
    list.push({ id: `c-${b.id}`, name: b.card_name, kind: "card", value: Number(b.amount) || 0, dueDate: due, paid: b.is_paid });
  }
  const billed = new Set(src.bills.filter((b) => b.card_id && b.reference_month.slice(0, 7) === ym2).map((b) => b.card_id));
  const inBill = (cardId) => !!cardId && billed.has(cardId);
  for (const f of src.fixed) {
    const now = inBill(f.card_id) ? null : fixedIn(f, src.fixedMonths, month);
    if (now) list.push({ id: `g-${f.id}`, name: f.name, kind: "fixed", value: now.amount, dueDate: at2(f.due_day), paid: now.paid });
  }
  for (const s of src.subscriptions) {
    if (!s.renewal_date || inBill(s.card_id)) continue;
    const value = subscriptionIn({ website: null, card_id: null, next_value: null, ...s, created_at: null }, month);
    if (value == null) continue;
    const dueDate = at2(dayOf(s.renewal_date));
    if (s.trial_end_date && new Date(s.trial_end_date) > dueDate) continue;
    list.push({ id: `s-${s.id}`, name: s.name, website: s.website, kind: "subscription", value, dueDate, paid: src.payments.some((p) => p.subscription_id === s.id && p.month.slice(0, 7) === ym2) });
  }
  for (const i of src.installments) {
    const n = numberIn(i, month);
    if (n < 1 || n > i.total_installments || inBill(i.card_id)) continue;
    list.push({ id: `i-${i.id}`, name: i.name, kind: "installment", value: Number(i.installment_value) || 0, dueDate: at2(i.due_day), paid: n <= paidCount(i) });
  }
  for (const f of src.financings) {
    const n = numberIn(f, month);
    if (n < 1 || n > f.term_months) continue;
    list.push({ id: `f-${f.id}`, name: f.name, kind: "financing", value: Number(f.installment_value) || 0, dueDate: at2(f.due_day), paid: n < f.current_installment });
  }
  for (const l of src.loans) {
    const n = numberIn(l, month);
    if (n < 1 || n > l.total_installments) continue;
    list.push({ id: `l-${l.id}`, name: l.name, kind: "loan", value: Number(l.installment_value) || 0, dueDate: at2(l.due_day), paid: n <= l.paid_installments });
  }
  for (const d of src.debts) {
    const when = d.is_paid ? d.paid_at ?? d.payment_date : d.payment_date;
    if (when?.slice(0, 7) !== ym2) continue;
    list.push({ id: `d-${d.id}`, name: d.debt_name || d.person_name, kind: "debt", value: Number(d.is_installment && d.installment_value ? d.installment_value : d.total_value) || 0, dueDate: at2(dayOf(when)), paid: d.is_paid });
  }
  const names = new Set(src.subscriptions.map((s) => plain(s.name)));
  for (const p of src.purchases) {
    if (p.purchased_on.slice(0, 7) !== ym2 || p.kind === "subscription" && names.has(plain(p.store))) continue;
    list.push({ id: `p-${p.id}`, name: p.store, kind: "purchase", value: p.amount, dueDate: at2(dayOf(p.purchased_on)), paid: true });
  }
  return list.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
};

// supabase/functions/_src/rules.ts
var blank = (id) => ({
  id,
  sources: { subscriptions: [], payments: [], bills: [], installments: [], purchases: [], fixed: [], fixedMonths: [], financings: [], loans: [], debts: [] },
  activity: { bills: [], installments: [], subscriptions: [], payments: [], fixed: [], fixedMonths: [] },
  cards: [],
  income: null,
  tasks: [],
  owed: [],
  purchases: [],
  bankLast: null,
  seenOn: null,
  share: [],
  assets: [],
  record: 0,
  goals: {},
  runs: [],
  lastOil: null,
  driverOn: false,
  fuelDrop: null
});
var pushWanted = (kind, off, driverOn) => !off.includes(kind) && (!kind.startsWith("dr_") || driverOn);
var brl = (v, l = "pt") => `R$ ${Number(v).toLocaleString(l === "pt" ? "pt-BR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
var both = (v) => [brl(v), brl(v, "en")];
var note = (pt, en, path, tag) => ({ pt: { title: pt[0], body: pt[1] }, en: { title: en[0], body: en[1] }, path, tag });
var ms = (iso) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
var addDays = (iso, n) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);
var between = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
var weekday = (iso) => new Date(ms(iso)).getUTCDay();
var monthStart = (iso) => `${iso.slice(0, 7)}-01`;
var sum = (l) => Math.round(l.reduce((s, c) => s + c.value, 0) * 100) / 100;
var local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var dayIn = (month, day) => `${month.slice(0, 7)}-${String(Math.min(day, new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate())).padStart(2, "0")}`;
var monthName = (iso, lang) => (/* @__PURE__ */ new Date(`${iso.slice(0, 7)}-15T12:00:00Z`)).toLocaleDateString(lang, { month: "long", timeZone: "UTC" });
var WEEK = [["domingo", "Sunday"], ["segunda", "Monday"], ["ter\xE7a", "Tuesday"], ["quarta", "Wednesday"], ["quinta", "Thursday"], ["sexta", "Friday"], ["s\xE1bado", "Saturday"]];
var FAMILIES = [
  ["v\xEDdeo", "video", /netflix|disney|prime video|hbo|\bmax\b|globoplay|paramount|apple tv|crunchyroll|mubi/i],
  ["m\xFAsica", "music", /spotify|deezer|apple music|youtube music|tidal|amazon music/i],
  ["nuvem", "cloud storage", /google one|icloud|dropbox|onedrive/i]
];
var TIPS = [
  ["Antes de comprar parcelado, veja quanto do m\xEAs que vem j\xE1 est\xE1 comprometido.", "Before buying in installments, check how much of next month is already committed."],
  ["Assinatura anual s\xF3 compensa se voc\xEA usa o ano todo.", "A yearly plan only pays off if you use it all year."],
  ["Pagar a fatura inteira evita o juro mais caro que existe.", "Paying the whole card bill avoids the most expensive interest there is."],
  ["Guarde no dia em que o sal\xE1rio cai, n\xE3o no que sobrar.", "Save on payday, not from what is left."],
  ["Revise os gastos fixos: um plano de celular menor vale o ano inteiro.", "Review fixed costs: a cheaper phone plan pays off all year."],
  ["Compra por impulso? Espere um dia antes de fechar.", "Impulse buy? Wait a day before paying."],
  ["Uma reserva de tr\xEAs meses de contas tira o peso de um imprevisto.", "Three months of bills saved takes the weight off surprises."],
  ["Use o cart\xE3o logo depois do fechamento: a conta demora mais a chegar.", "Use the card right after it closes: the bill takes longer to arrive."]
];
var scheduled = (u, today, slot, off = []) => {
  const list = [];
  const add = (kind, n) => {
    if (pushWanted(kind, off, u.driverOn)) list.push({ kind, note: n });
  };
  const day = +today.slice(8), wd = weekday(today), month = monthStart(today), portfolio = sum(u.assets);
  if (slot === "open" || slot === "close") {
    const listed = u.assets.filter((a) => a.ticker && a.qty > 0 && a.changePct != null);
    if (!listed.length) return list;
    const [v, ve] = both(portfolio);
    if (slot === "open") {
      add("in_market", note(["A bolsa abriu", `Sua carteira come\xE7a o dia em ${v}.`], ["The market is open", `Your portfolio starts the day at ${ve}.`], "/investimentos", "bolsa"));
      return list;
    }
    const total = sum(listed), change = total ? listed.reduce((s, a) => s + a.value * a.changePct, 0) / total : 0;
    const pct = (n, l) => `${n > 0 ? "+" : ""}${n.toLocaleString(l, { maximumFractionDigits: 1 })}%`;
    add("in_market", note(["A bolsa fechou", `Seus ativos: ${pct(change, "pt-BR")} hoje. Carteira em ${v}.`], ["The market closed", `Your assets: ${pct(change, "en-US")} today. Portfolio at ${ve}.`], "/investimentos", "bolsa"));
    for (const a of listed.filter((x) => Math.abs(x.changePct) >= 5).slice(0, 3))
      add("in_move", note([`${a.ticker} ${a.changePct > 0 ? "subiu" : "caiu"} ${pct(Math.abs(a.changePct), "pt-BR").slice(1)}`, "Movimento forte hoje."], [`${a.ticker} is ${a.changePct > 0 ? "up" : "down"} ${pct(Math.abs(a.changePct), "en-US").slice(1)}`, "A big move today."], "/investimentos", `ativo-${a.ticker}`));
    if (u.record > 0 && portfolio > u.record * 1.005) add("in_record", note(["Sua carteira bateu recorde", `${v}, o maior valor at\xE9 hoje.`], ["Portfolio record", `${ve}, your highest so far.`], "/investimentos", "recorde"));
    const goal = u.goals.net_worth ?? 0;
    if (goal > 0 && portfolio >= goal && u.record < goal) add("in_goal", note(["Meta de patrim\xF4nio atingida!", `Voc\xEA passou de ${brl(goal)}.`], ["Net worth goal reached!", `You are past ${brl(goal, "en")}.`], "/investimentos", "meta"));
    if (wd === 5) add("in_week", note(["Sua semana na bolsa", `Carteira em ${v}. Veja o que mais mexeu.`], ["Your week in the market", `Portfolio at ${ve}. See what moved.`], "/investimentos", "semana-bolsa"));
    return list;
  }
  if (slot === "evening") {
    const run = u.runs.find((r) => r.work_date === today);
    if (run && run.earned > 0) {
      const [g, ge] = both(run.earned), [c, ce] = both(run.spent), [l, le] = both(run.earned - run.spent);
      add("dr_day", note(["Resumo do seu dia", `Ganhou ${g}, gastou ${c}, sobrou ${l}.`], ["Your day", `Earned ${ge}, spent ${ce}, kept ${le}.`], "/corridas", "dia-driver"));
    }
    return list;
  }
  const charges = (m) => monthCharges(u.sources, m);
  const now = charges(month);
  const unpaidOn = (from, to) => [.../* @__PURE__ */ new Set([monthStart(from), monthStart(to)])].flatMap((m) => charges(m)).filter((c) => !c.paid && local(c.dueDate) >= from && local(c.dueDate) <= to);
  if (u.income && u.income.pays.length) {
    const when = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, 1);
    const pays = u.income.pays.filter((p) => local(payDate(p.when, when)) === today);
    if (pays.length) {
      const [v, ve] = both(pays.reduce((s, p) => s + p.amount, 0));
      add("me_salary", note(["Hoje cai o sal\xE1rio", `${v} previstos.`], ["Payday", `${ve} expected.`], "/dashboard", "salario"));
    }
  }
  const todays = unpaidOn(today, today);
  if (todays.length >= 2) add("me_today", note([`Hoje vencem ${todays.length} contas`, `Hoje saem ${brl(sum(todays))} em ${todays.length} contas.`], [`${todays.length} bills due today`, `${brl(sum(todays), "en")} across ${todays.length} bills.`], "/vencimentos", "hoje"));
  if (wd === 1) {
    const week = unpaidOn(today, addDays(today, 6));
    if (week.length) add("me_summary", note(["Sua semana", `${week.length} ${week.length === 1 ? "conta vence" : "contas vencem"}, ${brl(sum(week))} no total.`], ["Your week", `${week.length} ${week.length === 1 ? "bill" : "bills"} due, ${brl(sum(week), "en")} in total.`], "/vencimentos", "resumo"));
  }
  if (day === 1) {
    const last = shiftMonth(month, -1), a = charges(last), b = charges(shiftMonth(month, -2));
    const [total, before] = [sum(a), sum(b)];
    if (total > 0) add("me_summary", note([`Resumo de ${monthName(last, "pt-BR")}`, `${brl(total)} em ${a.length} lan\xE7amentos.`], [`${monthName(last, "en-US")} summary`, `${brl(total, "en")} across ${a.length} entries.`], "/dashboard", "resumo"));
    if (a.length && a.every((c) => c.paid)) add("me_closed", note(["M\xEAs fechado com tudo pago", `Nenhuma conta de ${monthName(last, "pt-BR")} ficou para tr\xE1s.`], ["Month closed, all paid", `No ${monthName(last, "en-US")} bill was left behind.`], "/dashboard", "fechado"));
    const diff = before > 0 ? Math.round((total - before) / before * 100) : 0;
    if (diff >= 10) add("me_more", note([`Voc\xEA gastou ${diff}% a mais`, `${brl(total - before)} acima do m\xEAs anterior.`], [`You spent ${diff}% more`, `${brl(total - before, "en")} above the month before.`], "/dashboard", "comparacao"));
    if (diff <= -10) add("me_less", note([`Parab\xE9ns, gastou ${-diff}% a menos`, `${brl(before - total)} abaixo do m\xEAs anterior.`], [`Well done, ${-diff}% less`, `${brl(before - total, "en")} below the month before.`], "/dashboard", "comparacao"));
  }
  const earns = u.income ? u.income.months[today.slice(0, 7)] ?? u.income.pays.reduce((s, p) => s + p.amount, 0) : 0;
  if (day === 5 && earns > 0 && sum(now) > earns) add("me_over", note(["As contas passam da renda", `${brl(sum(now))} neste m\xEAs, ${brl(sum(now) - earns)} a mais do que entra.`], ["Bills exceed income", `${brl(sum(now), "en")} this month, ${brl(sum(now) - earns, "en")} more than you earn.`], "/dashboard", "renda"));
  const tasks = u.tasks.filter((t) => !t.completed && t.due_date?.slice(0, 10) === today);
  if (tasks.length) add("me_task", note([tasks.length === 1 ? "Tarefa de hoje" : `${tasks.length} tarefas hoje`, tasks.map((t) => t.title).slice(0, 3).join(", ")], [tasks.length === 1 ? "Today's task" : `${tasks.length} tasks today`, tasks.map((t) => t.title).slice(0, 3).join(", ")], "/tarefas", "tarefa"));
  for (const t of u.tasks.filter((t2) => !t2.completed && t2.reminder_enabled && t2.reminder_date?.slice(0, 10) === today && t2.due_date?.slice(0, 10) !== today).slice(0, 3)) {
    const [, m, d] = t.due_date?.slice(0, 10).split("-") ?? [];
    add("me_task", note([`Lembrete: ${t.title}`, d ? `\xC9 para ${d}/${m}.` : "Voc\xEA pediu para lembrar hoje."], [`Reminder: ${t.title}`, d ? `Due on ${m}/${d}.` : "You asked to be reminded today."], "/tarefas", `lembrete-${t.title.slice(0, 40)}`));
  }
  for (const d of u.owed.filter((o) => o.day === today).slice(0, 3))
    add("me_debt", note([`Dia de cobrar ${d.person_name}`, `${brl(d.amount)} a receber hoje.`], [`Time to collect from ${d.person_name}`, `${brl(d.amount, "en")} due to you today.`], "/dividas", `cobrar-${d.person_name.slice(0, 40)}`));
  for (const card of u.cards) {
    const closed = card.closing_day && today === addDays(dayIn(addDays(today, -1), card.closing_day), 1);
    const due = card.closing_day && card.due_day ? shiftMonth(monthStart(addDays(today, -1)), card.due_day > card.closing_day ? 0 : 1) : month;
    if (closed) {
      const m = cardMonth(card.id, u.activity, due);
      if (m.total > 0) add("me_invoice", note([`Fatura do ${card.name} fechou`, `${brl(m.total)}${card.due_day ? `, vence dia ${card.due_day}` : ""}.`], [`${card.name} bill closed`, `${brl(m.total, "en")}${card.due_day ? `, due on day ${card.due_day}` : ""}.`], "/cartoes", `fatura-${card.id}`));
      add("me_bestday", note([`Melhor dia para usar o ${card.name}`, "A fatura acabou de fechar: o que comprar agora s\xF3 vence na pr\xF3xima."], [`Best day to use ${card.name}`, "It just closed: purchases now fall on the next bill."], "/cartoes", `melhor-${card.id}`));
    }
    if (wd === 1 && card.credit_limit) {
      const used = cardMonth(card.id, u.activity, month).left, pct = Math.round(used / Number(card.credit_limit) * 100);
      if (pct >= 90) add("me_limit", note([`Limite do ${card.name} quase no fim`, `${pct}% j\xE1 est\xE1 ocupado.`], [`${card.name} limit almost used`, `${pct}% is already taken.`], "/cartoes", `limite-${card.id}`));
    }
  }
  for (const i of u.sources.installments) {
    const n = (+today.slice(0, 4) - +i.start_date.slice(0, 4)) * 12 + +today.slice(5, 7) - +i.start_date.slice(5, 7) + 1;
    if (n === i.total_installments && today === dayIn(month, i.due_day))
      add("me_lastpart", note([`\xDAltima parcela: ${i.name}`, `Acabou! Sobram ${brl(Number(i.installment_value))} por m\xEAs.`], [`Last installment: ${i.name}`, `Done! ${brl(Number(i.installment_value), "en")} a month freed up.`], "/cartoes/parcelas", `parcela-${i.id}`));
  }
  const subs = u.sources.subscriptions;
  for (const s of subs) {
    if (s.next_value != null && Number(s.next_value) > Number(s.value) && between(today, s.renewal_date) === 10)
      add("me_pricier", note([`${s.name} vai ficar mais cara`, `De ${brl(Number(s.value))} para ${brl(Number(s.next_value))} em 10 dias.`], [`${s.name} is getting pricier`, `From ${brl(Number(s.value), "en")} to ${brl(Number(s.next_value), "en")} in 10 days.`], "/assinaturas", `preco-${s.id}`));
  }
  if (day === 15 && subs.length >= 2) {
    const s = [...subs].sort((a, b) => a.name.localeCompare(b.name))[+today.slice(5, 7) % subs.length];
    add("me_unused", note([`Voc\xEA ainda usa ${s.name}?`, `S\xE3o ${brl(Number(s.value))}. Vale conferir.`], [`Still using ${s.name}?`, `It is ${brl(Number(s.value), "en")}. Worth a check.`], "/assinaturas", "uso"));
  }
  if (day === 20) for (const [pt, en, re] of FAMILIES) {
    const same = subs.filter((s) => re.test(s.name));
    if (same.length >= 2) {
      add("me_similar", note([`${same.length} assinaturas de ${pt}`, `${same.map((s) => s.name).join(" e ")}: ${brl(sum(same.map((s) => ({ value: Number(s.value) }))))} juntas.`], [`${same.length} ${en} subscriptions`, `${same.map((s) => s.name).join(" and ")}: ${brl(sum(same.map((s) => ({ value: Number(s.value) }))), "en")} together.`], "/assinaturas", "parecidas"));
      break;
    }
  }
  for (const p of u.purchases) {
    const what = p.item || p.store;
    if (p.arrives_on === today) add("me_arrives", note(["Chega hoje", `${what}, da ${p.store}.`], ["Arriving today", `${what}, from ${p.store}.`], "/compras", `chega-${p.id}`));
    if (p.kind !== "subscription" && today === addDays(p.arrives_on ?? p.purchased_on, p.arrives_on ? 6 : 5))
      add("me_return", note(["Prazo de desist\xEAncia acabando", `${what}: compra pela internet pode ser devolvida em at\xE9 7 dias do recebimento.`], ["Return window closing", `${what}: online purchases can usually be returned within 7 days of delivery.`], "/compras", `devolver-${p.id}`));
  }
  if (day === 3 && u.bankLast && between(u.bankLast, today) > 30) add("me_statement", note(["Hora de importar o extrato", "O \xFAltimo lan\xE7amento tem mais de um m\xEAs."], ["Time to import your statement", "The latest entry is over a month old."], "/extrato", "extrato"));
  if (wd === 3 && (subs.length || u.sources.fixed.length || u.cards.length)) {
    const [pt, en] = TIPS[Math.floor(ms(today) / 6048e5) % TIPS.length];
    add("me_tip", note(["Dica da semana", pt], ["Tip of the week", en], "/ctrl-ai", "dica"));
  }
  if (wd === 4 && u.seenOn && between(u.seenOn, today) >= 5) {
    const week = unpaidOn(today, addDays(today, 6));
    if (week.length) add("me_away", note([`${week.length} ${week.length === 1 ? "conta vence" : "contas vencem"} esta semana`, `Faz uns dias que voc\xEA n\xE3o abre o app. S\xE3o ${brl(sum(week))}.`], [`${week.length} ${week.length === 1 ? "bill" : "bills"} due this week`, `You have not opened the app in a few days. ${brl(sum(week), "en")} in total.`], "/vencimentos", "sumido"));
  }
  for (const g of u.share) {
    const yearly = g.frequency === "yearly" || g.frequency === "annual";
    const due = (offset) => {
      const d = addDays(today, offset);
      return yearly ? d.slice(5) === g.renewal_date.slice(5, 10) : d === dayIn(d, +g.renewal_date.slice(8, 10));
    };
    if (!g.owner && due(1)) add("sh_due", note([`Sua parte de ${g.name} vence amanh\xE3`, `${brl(g.mine)}.`], [`Your ${g.name} share is due tomorrow`, `${brl(g.mine, "en")}.`], "/divididas", `parte-${g.id}`));
    const late = g.others.filter((o) => !o.paid);
    if (g.tracked && due(-1)) {
      if (g.owner && late.length) add("sh_late", note([`${g.name}: falta gente pagar`, `${late.map((o) => o.name).join(", ")} ainda n\xE3o ${late.length === 1 ? "marcou" : "marcaram"} o pagamento.`], [`${g.name}: still waiting`, `${late.map((o) => o.name).join(", ")} ${late.length === 1 ? "has" : "have"} not marked it paid.`], "/divididas", `atraso-${g.id}`));
      if (!g.owner && late.some((o) => o.id === u.id)) add("sh_remind", note([`Falta sua parte de ${g.name}`, `${brl(g.mine)} venceu ontem. J\xE1 pagou? Marque no app.`], [`Your ${g.name} share is pending`, `${brl(g.mine, "en")} was due yesterday. Paid it? Mark it in the app.`], "/divididas", `atraso-${g.id}`));
    }
    if (g.owner && g.pendingSince.some((s) => between(s, today) === 3)) add("sh_pending", note([`Convite de ${g.name} sem resposta`, "J\xE1 faz 3 dias. Vale mandar o link de novo."], [`${g.name} invite unanswered`, "It has been 3 days. Worth resending the link."], "/divididas", `convite-${g.id}`));
  }
  for (const a of u.assets) {
    for (const d of a.dividends) {
      if (a.qty <= 0) break;
      const [v, ve] = both(a.qty * d.rate);
      if (d.paymentDate?.slice(0, 10) === today) add("in_dividend", note([`Provento de ${a.ticker} caiu`, `Cerca de ${v}, pela sua quantidade de hoje.`], [`${a.ticker} dividend paid`, `About ${ve}, based on what you hold today.`], "/investimentos", `provento-${a.ticker}`));
      if (d.exDate?.slice(0, 10) === today) add("in_exdate", note([`Hoje \xE9 a data com de ${a.ticker}`, `Quem tem o ativo hoje recebe o provento (${v} para voc\xEA).`], [`Today is ${a.ticker}'s record date`, `Holders today get the dividend (${ve} for you).`], "/investimentos", `datacom-${a.ticker}`));
    }
    const left = a.maturity ? between(today, a.maturity) : -1;
    if (left === 7 || left === 0) add("in_maturity", note([left ? `${a.name} vence em 7 dias` : `${a.name} vence hoje`, "Pense onde reaplicar."], [left ? `${a.name} matures in 7 days` : `${a.name} matures today`, "Plan where to reinvest."], "/investimentos", `vence-${a.id}`));
  }
  if (u.goals.invest_day && today === dayIn(month, u.goals.invest_day)) add("in_contrib", note(["Dia de aportar", "O dia que voc\xEA escolheu para investir chegou."], ["Contribution day", "Today is the day you picked to invest."], "/investimentos", "aporte"));
  if (wd === 1 && u.runs.length >= 8) {
    const by = WEEK.map((_, i) => {
      const l = u.runs.filter((r) => weekday(r.work_date) === i);
      return { i, avg: l.length >= 2 ? l.reduce((s, r) => s + r.earned - r.spent, 0) / l.length : 0 };
    }).sort((a, b) => b.avg - a.avg)[0];
    if (by.avg > 0) add("dr_bestday", note([`Seu melhor dia \xE9 ${WEEK[by.i][0]}`, `M\xE9dia de ${brl(by.avg)} l\xEDquidos nas \xFAltimas semanas.`], [`Your best day is ${WEEK[by.i][1]}`, `Average of ${brl(by.avg, "en")} net over recent weeks.`], "/corridas", "melhor-dia"));
  }
  if (u.fuelDrop) add("dr_fuel", note(["Combust\xEDvel baixou na sua cidade", `M\xE9dia de ${brl(u.fuelDrop.from)} para ${brl(u.fuelDrop.to)}.`], ["Fuel got cheaper in your city", `Average went from ${brl(u.fuelDrop.from, "en")} to ${brl(u.fuelDrop.to, "en")}.`], "/corridas", "combustivel"));
  if (u.goals.oil_km && u.lastOil) {
    const km = u.runs.filter((r) => r.work_date > u.lastOil).reduce((s, r) => s + r.km, 0), before = u.runs.filter((r) => r.work_date > u.lastOil && r.work_date < addDays(today, -1)).reduce((s, r) => s + r.km, 0);
    if (km >= u.goals.oil_km && before < u.goals.oil_km) add("dr_oil", note(["Hora de trocar o \xF3leo", `Voc\xEA rodou ${Math.round(km).toLocaleString("pt-BR")} km desde a \xFAltima troca.`], ["Time for an oil change", `${Math.round(km).toLocaleString("en-US")} km since the last one.`], "/corridas", "oleo"));
  }
  if (today.slice(5) === "12-15") add("ac_recap", note(["Seu Recap ficou pronto", "Veja como foi o seu ano."], ["Your Recap is ready", "See how your year went."], "/recap", "recap"));
  return list;
};
var together = (list, slot) => {
  if (!list.length) return null;
  const [first, ...rest] = list.map((a) => a.note);
  if (!rest.length) return first;
  const text = (l) => ({ title: first[l].title, body: [first[l].body, ...rest.map((n) => n[l].title)].join("\n") });
  return { pt: text("pt"), en: text("en"), path: first.path, tag: `app-${slot}` };
};
var newsNote = (list) => {
  if (!list.length) return null;
  const { kind, data } = list[list.length - 1], n = list.length, s = (k) => String(data[k] ?? ""), v = (k) => Number(data[k] ?? 0);
  const name = s("name"), who = s("who") || "Algu\xE9m";
  switch (kind) {
    case "sh_invite":
      return note([`${who} te chamou para dividir`, `${name}. Toque para ver o convite.`], [`${who} invited you to split`, `${name}. Tap to see the invite.`], s("path") || "/divididas", "convite");
    case "sh_joined":
      return note([`${who} aceitou o convite`, `Agora divide ${name} com voc\xEA.`], [`${who} accepted the invite`, `Now splitting ${name} with you.`], "/divididas", "convite");
    case "sh_price":
      return note([`${name} mudou de valor`, `De ${brl(v("from"))} para ${brl(v("to"))} no total.`], [`${name} changed price`, `From ${brl(v("from"), "en")} to ${brl(v("to"), "en")} in total.`], "/divididas", `valor-${name.slice(0, 40)}`);
    case "sh_left":
      return note([`${who} saiu de ${name}`, data.owner ? "H\xE1 uma vaga no grupo e a divis\xE3o mudou." : "Sua parte pode ter mudado."], [`${who} left ${name}`, data.owner ? "There is a spot open and the split changed." : "Your share may have changed."], "/divididas", `saiu-${name.slice(0, 40)}`);
    case "sh_paid":
      return n === 1 && data.check ? note([`${who} disse que pagou`, `${name}. Confira e confirme.`], [`${who} says it's paid`, `${name}. Check and confirm.`], "/divididas", "pagou") : note([n > 1 ? `${n} pagamentos marcados` : `${who} pagou a parte`, name], [n > 1 ? `${n} payments marked` : `${who} paid their share`, name], "/divididas", "pagou");
    case "sh_ok":
      return note(["Pagamento confirmado", `Sua parte de ${name} est\xE1 acertada.`], ["Payment confirmed", `Your ${name} share is settled.`], "/divididas", `parte-${name.slice(0, 40)}`);
    case "sh_no":
      return note(["Seu pagamento n\xE3o foi confirmado", `${name}: quem \xE9 dono ainda n\xE3o recebeu. Confira e marque de novo.`], ["Your payment was not confirmed", `${name}: the owner has not received it yet. Check and mark it again.`], "/divididas", `parte-${name.slice(0, 40)}`);
    case "sh_all":
      return note([`${name} est\xE1 paga`, "Todo mundo pagou a sua parte. Aproveite!"], [`${name} is paid`, "Everyone paid their share. Enjoy!"], "/divididas", "pagou");
    case "in_target":
      return note([`${name} chegou no seu pre\xE7o`, `Agora em ${brl(v("price"))}.`], [`${name} hit your target`, `Now at ${brl(v("price"), "en")}.`], "/investimentos", `alvo-${name}`);
    case "dr_goal": {
      const hit = v("total") >= v("goal");
      return note(
        [hit ? "Meta do dia batida!" : "Falta pouco para a meta", hit ? `Voc\xEA j\xE1 fez ${brl(v("total"))} hoje.` : `S\xF3 mais ${brl(v("goal") - v("total"))}.`],
        [hit ? "Daily goal reached!" : "Almost at your goal", hit ? `You made ${brl(v("total"), "en")} today.` : `Just ${brl(v("goal") - v("total"), "en")} to go.`],
        "/corridas",
        "meta-dia"
      );
    }
    case "ac_login":
      return note(["Entraram na sua conta em outro celular", "Se n\xE3o foi voc\xEA, troque a senha agora."], ["New phone signed in to your account", "If it was not you, change your password now."], "/conta/aparelhos", "login");
    case "ac_plan":
      return note(["O pagamento do plano n\xE3o passou", "Atualize o cart\xE3o para n\xE3o perder o +Premium."], ["Your plan payment failed", "Update your card to keep +Premium."], "/conta/plano", "plano");
    case "ac_news":
      return note(["Novidade no +Ctrl", name], ["New in +Ctrl", s("name_en") || name], "/changelog", "novidade");
    default:
      return null;
  }
};

// supabase/functions/_src/main.ts
var json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
var chunks = (l, size) => Array.from({ length: Math.ceil(l.length / size) }, (_, i) => l.slice(i * size, (i + 1) * size));
var group = (rows, key) => rows.reduce((m, r) => m.set(r[key], [...m.get(r[key]) ?? [], r]), /* @__PURE__ */ new Map());
var read = async (db, table, col, ids, cols = "*", order = "id") => {
  const rows = [];
  for (const part of chunks(ids, 100)) for (let from = 0; ; from += 1e3) {
    const { data, error } = await db.from(table).select(cols).in(col, part).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1e3) break;
  }
  return rows;
};
var every = async (db, table, cols, order) => {
  const rows = [];
  for (let from = 0; ; from += 1e3) {
    const { data, error } = await db.from(table).select(cols).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1e3) return rows;
  }
};
var quotes = async (symbols) => {
  const map = /* @__PURE__ */ new Map(), token = Deno.env.get("BRAPI_TOKEN");
  if (!token) return map;
  for (const part of chunks(symbols, 20)) {
    try {
      const url = `https://brapi.dev/api/quote/${part.map(encodeURIComponent).join(",")}?token=${token}`;
      let res = await fetch(`${url}&dividends=true`);
      if (!res.ok) res = await fetch(url);
      for (const r of res.ok ? (await res.json()).results ?? [] : []) map.set(r.symbol, r);
    } catch {
      console.log("[APP-ALERTS] sem cota\xE7\xE3o");
    }
  }
  return map;
};
var agenda = async (db, slot, today, dry, devices) => {
  const out = [], queue = [], month = `${today.slice(0, 7)}-01`, since = new Date(Date.parse(today) - 62 * 864e5).toISOString().slice(0, 10);
  for (const ids of chunks([...devices.keys()], 100)) {
    const mine = (t, cols = "*", order = "id") => read(db, t, "user_id", ids, cols, order).then((r) => group(r, "user_id"));
    const [prefs, profiles, subs, payments, bills, installments, purchases, fixed, fixedMonths, financings, loans, debts, cards, dash, tasks, invest, state, days, earnings, costs, drivers, plans, emails, ownShare, inShare] = await Promise.all([
      mine("user_notification_preferences"),
      read(db, "profiles", "id", ids, "id, email"),
      mine("subscriptions"),
      mine("subscription_payments"),
      mine("credit_card_bills"),
      mine("card_installments"),
      mine("web_purchases"),
      mine("fixed_expenses"),
      mine("fixed_expense_months"),
      mine("financings"),
      mine("loans"),
      mine("debts"),
      mine("user_cards"),
      mine("user_dashboard_prefs", "user_id, answers", "user_id"),
      mine("tasks"),
      mine("investments"),
      mine("alert_state", "*", "user_id"),
      mine("driver_days"),
      mine("driver_earnings"),
      mine("driver_costs"),
      mine("driver_profiles", "*", "user_id"),
      mine("user_subscriptions"),
      mine("bank_transactions", "user_id, posted_on, id"),
      mine("shared_subscriptions"),
      mine("shared_subscription_partners")
    ]);
    const groupIds = [.../* @__PURE__ */ new Set([...[...ownShare.values()].flat().map((s) => s.id), ...[...inShare.values()].flat().map((p) => p.shared_subscription_id)])];
    const [groups, partners, marks, invites] = await Promise.all([
      read(db, "shared_subscriptions", "id", groupIds),
      read(db, "shared_subscription_partners", "shared_subscription_id", groupIds),
      read(db, "shared_payments", "shared_subscription_id", groupIds, "shared_subscription_id, partner_id, month", "partner_id"),
      read(db, "invites", "shared_subscription_id", groupIds)
    ]);
    const premium = new Set(ids.filter((u) => (plans.get(u) ?? []).some((p) => ["premium", "lifetime"].includes(p.plan) && (p.status === "active" || p.status === "canceled" && p.current_period_end > (/* @__PURE__ */ new Date()).toISOString()))));
    const live = slot === "evening" ? /* @__PURE__ */ new Map() : await quotes([...new Set(ids.filter((u) => premium.has(u)).flatMap((u) => (invest.get(u) ?? []).map((a) => a.ticker).filter(Boolean)))]);
    const cities = [...new Set([...drivers.values()].flat().map((d) => d.city_key).filter(Boolean))];
    const fuel = slot === "morning" ? await read(db, "fuel_prices", "city_key", cities, "state, city_key, fuel, avg_price", "city_key") : [];
    for (const id of ids) {
      const u = blank(id), of = (m) => m.get(id) ?? [];
      const p = prefs.get(id)?.[0], off = p?.push_off ?? [], email = profiles.find((x) => x.id === id)?.email?.toLowerCase();
      u.activity = { bills: of(bills), installments: of(installments), subscriptions: of(subs).filter((s) => s.is_active), payments: of(payments), fixed: of(fixed), fixedMonths: of(fixedMonths) };
      u.purchases = of(purchases).map((x) => ({ ...x, amount: Number(x.amount) }));
      u.sources = { ...u.activity, subscriptions: u.activity.subscriptions, purchases: u.purchases, financings: of(financings).filter((x) => x.status === "active"), loans: of(loans).filter((x) => x.status === "active"), debts: of(debts).filter((x) => x.type === "i_owe") };
      u.owed = of(debts).filter((d) => d.type === "they_owe" && !d.is_paid).map((d) => ({ person_name: d.person_name, amount: Number(d.installment_value ?? d.total_value), day: d.payment_date?.slice(0, 10) ?? null }));
      u.cards = of(cards);
      u.income = readSetup(dash.get(id)?.[0]?.answers?.salary);
      u.tasks = of(tasks);
      u.bankLast = of(emails).map((t) => t.posted_on).sort().pop() ?? null;
      u.seenOn = (devices.get(id) ?? []).map((d) => String(d.seen_at).slice(0, 10)).sort().pop() ?? null;
      u.goals = p?.alert_goals ?? {};
      u.driverOn = !!p?.push_driver;
      u.record = Number(state.get(id)?.[0]?.record ?? 0);
      const own = new Set((ownShare.get(id) ?? []).map((s) => s.id)), joined = new Set((inShare.get(id) ?? []).map((s) => s.shared_subscription_id));
      u.share = groups.filter((g) => g.is_active !== false && (own.has(g.id) || joined.has(g.id))).map((g) => {
        const list = partners.filter((x) => x.shared_subscription_id === g.id), me = list.find((x) => x.user_id === id);
        const due = `${today.slice(0, 7)}`, yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 7);
        const paid = (pid) => marks.some((m) => m.partner_id === pid && (m.month.slice(0, 7) === due || m.month.slice(0, 7) === yesterday));
        return {
          id: g.id,
          name: g.name,
          owner: g.user_id === id,
          renewal_date: g.renewal_date,
          frequency: g.frequency,
          mine: Number(me?.value ?? 0),
          others: list.filter((x) => x.user_id !== g.user_id && x.status === "active").map((x) => ({ id: x.user_id ?? x.id, name: String(x.name).split(" ")[0], paid: paid(x.id) })),
          tracked: marks.some((m) => m.shared_subscription_id === g.id),
          pendingSince: invites.filter((i) => i.shared_subscription_id === g.id && i.status === "pending" && i.to_email?.toLowerCase() !== email).map((i) => String(i.sent_at ?? i.created_at).slice(0, 10))
        };
      });
      u.assets = of(invest).map((a) => {
        const q = a.ticker ? live.get(a.ticker) : void 0, qty = Number(a.quantity ?? 0);
        return {
          id: a.id,
          name: a.name,
          ticker: q ? a.ticker : null,
          qty: q ? qty : 0,
          maturity: a.maturity_date,
          value: q?.regularMarketPrice ? qty * q.regularMarketPrice : Number(a.current_amount ?? a.invested_amount ?? 0),
          changePct: q?.regularMarketChangePercent ?? null,
          dividends: (q?.dividendsData?.cashDividends ?? []).map((d) => ({ exDate: d.lastDatePrior ?? null, paymentDate: d.paymentDate ?? null, rate: Number(d.rate) }))
        };
      });
      if (of(invest).some((a) => a.ticker && !live.has(a.ticker))) u.assets = u.assets.map((a) => a.ticker ? a : { ...a, value: 0 });
      const dp = drivers.get(id)?.[0];
      u.runs = of(days).filter((d) => d.work_date >= since).map((d) => {
        const earned = of(earnings).filter((e) => e.day_id === d.id).reduce((s, e) => s + Number(e.amount), 0);
        const burned = Number(d.km_per_liter) > 0 ? Number(d.km) / Number(d.km_per_liter) * Number(d.fuel_price ?? 0) : 0;
        const spent = of(costs).filter((c) => c.spent_on === d.work_date).reduce((s, c) => s + Number(c.amount), 0);
        return { work_date: d.work_date, km: Number(d.km), earned, spent: burned + spent };
      });
      u.lastOil = of(costs).filter((c) => c.category === "\xD3leo").map((c) => c.spent_on).sort().pop() ?? null;
      const price = dp && fuel.find((f) => f.city_key === dp.city_key && f.state === dp.state && f.fuel === dp.fuel);
      const seen = Number(state.get(id)?.[0]?.fuel ?? 0);
      if (price && seen > 0 && Number(price.avg_price) <= seen * 0.98) u.fuelDrop = { from: seen, to: Number(price.avg_price) };
      const alerts = scheduled(u, today, slot, off), note2 = slot === "morning" ? null : together(alerts, slot);
      if (slot === "morning") queue.push(...plan(alerts, (a) => bandOf(a.kind), together, id, "app", today));
      const keep = slot === "close" && u.assets.length ? { record: Math.max(u.record, u.assets.reduce((s, a) => s + a.value, 0)) } : slot === "morning" && price ? { fuel: Number(price.avg_price) } : null;
      if (keep && !dry) await db.from("alert_state").upsert({ user_id: id, ...keep }, { onConflict: "user_id" });
      if (!note2) continue;
      if (!dry) {
        const { error } = await db.from("push_sent").insert({ key: `app:${slot}:${id}:${today}`, user_id: id });
        if (error) continue;
      }
      out.push({ user: id, note: note2 });
    }
  }
  return { out, queue };
};
var justNow = async (db, devices) => {
  const out = [];
  const news = await db.rpc("claim_user_news");
  if (news.error) throw news.error;
  const rows = news.data ?? [];
  const off = group(await read(db, "user_notification_preferences", "user_id", [...new Set(rows.map((r) => r.user_id))], "user_id, push_off, push_driver", "user_id"), "user_id");
  for (const list of rows.reduce((m, r) => {
    const k = `${r.user_id}:${r.kind}`;
    return m.set(k, [...m.get(k) ?? [], r]);
  }, /* @__PURE__ */ new Map()).values()) {
    const { user_id: user, kind } = list[0], p = off.get(user)?.[0];
    if (!pushWanted(kind === "sh_joined" ? "sh_invite" : kind === "sh_ok" || kind === "sh_no" ? "sh_paid" : kind, p?.push_off ?? [], kind === "dr_goal" || !!p?.push_driver)) continue;
    const note2 = newsNote(list);
    if (note2) out.push({ user, note: note2, skip: kind === "ac_login" ? list[list.length - 1].data.token : void 0 });
  }
  const queued = await db.rpc("claim_push_queue");
  if (queued.error) throw queued.error;
  out.push(...(queued.data ?? []).map((q) => ({ user: q.user_id, note: q.note })));
  const campaigns = await db.rpc("claim_push_campaigns");
  if (campaigns.error) throw campaigns.error;
  for (const c of campaigns.data ?? []) {
    let to = [...devices.keys()];
    if (c.audience === "me") to = to.filter((u) => u === c.created_by);
    else if (c.audience === "email") {
      const found = await db.from("profiles").select("id").ilike("email", String(c.email ?? "").replace(/[%_\\]/g, "\\$&"));
      to = to.filter((u) => found.data?.some((f) => f.id === u));
    } else if (c.audience === "couple") {
      const list = await every(db, "couples", "owner_id, partner_id, status, id", "id");
      const set = new Set(list.filter((x) => x.status === "active").flatMap((x) => [x.owner_id, x.partner_id]));
      to = to.filter((u) => set.has(u));
    } else if (c.audience === "driver") {
      const set = new Set((await read(db, "driver_profiles", "user_id", to, "user_id", "user_id")).map((x) => x.user_id));
      to = to.filter((u) => set.has(u));
    } else if (c.audience === "premium" || c.audience === "free") {
      const set = new Set((await read(db, "user_subscriptions", "user_id", to)).filter((x) => ["premium", "lifetime"].includes(x.plan) && x.status === "active").map((x) => x.user_id));
      to = to.filter((u) => set.has(u) === (c.audience === "premium"));
    }
    const note2 = { pt: { title: c.title, body: c.body }, en: { title: c.title_en || c.title, body: c.body_en || c.body }, path: c.path, tag: `painel-${c.id}` };
    out.push(...to.map((user) => ({ user, note: note2 })));
    await db.from("push_campaigns").update({ sent_count: to.length }).eq("id", c.id);
  }
  return out;
};
Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const expected = Deno.env.get("CRON_SECRET") || (await db.rpc("get_cron_secret")).data;
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const params = new URL(req.url).searchParams, dry = params.get("dry") === "1", slot = params.get("slot");
    const access = await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT"));
    if (!access) return json({ error: "Falta o acesso do Firebase" }, 500);
    const devices = group(await every(db, "push_devices", "token, lang, user_id, seen_at", "token"), "user_id");
    const today = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const { out: notes, queue } = slot ? await agenda(db, slot, today, dry, devices) : { out: dry ? [] : await justNow(db, devices), queue: [] };
    if (dry) return json({ dry, count: notes.length + queue.length });
    for (const part of chunks(queue, 500)) {
      const { error } = await db.from("push_queue").upsert(part, { onConflict: "user_id,key", ignoreDuplicates: true });
      if (error) throw error;
    }
    let sent = 0;
    const gone = [];
    for (const part of chunks(notes, 20)) await Promise.all(part.map(async ({ user, note: note2, skip }) => {
      const r = await sendPush(access, (devices.get(user) ?? []).filter((d) => d.token !== skip), note2);
      sent += r.sent;
      gone.push(...r.gone);
    }));
    if (gone.length) await db.from("push_devices").delete().in("token", gone);
    if (slot === "morning") await db.from("push_queue").delete().lt("created_at", new Date(Date.now() - 7 * 864e5).toISOString());
    if (slot === "morning") await db.from("user_news").delete().lt("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
    return json({ success: true, sent, queued: queue.length });
  } catch (e) {
    console.error("[APP-ALERTS]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "N\xE3o deu para enviar os avisos" }, 500);
  }
});
