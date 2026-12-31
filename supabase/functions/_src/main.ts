// Carrega os dados e envia. Só o agendador chama (header x-cron-secret).
// ?slot=morning: calcula os avisos do dia e põe na fila, cada um com a sua hora. open|close|evening: avisos do horário.
// Sem slot: o que acabou de acontecer, os avisos do painel e os da fila que já chegaram na hora. ?dry=1 mostra sem enviar.
// Gerar o arquivo publicado: npm run alerts:build
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { pushAccess, sendPush, type Device, type Note } from "../_shared/push";
import { bandOf, plan, type Queued } from "../_shared/spread";
import { blank, newsNote, pushWanted, scheduled, together, type News, type UserData } from "./rules";
import { readSetup } from "../../../src/lib/income";

declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;
type Out = { user: string; note: Note; skip?: string };
type Slot = "morning" | "open" | "close" | "evening";

const chunks = <T>(l: T[], size: number) => Array.from({ length: Math.ceil(l.length / size) }, (_, i) => l.slice(i * size, (i + 1) * size));
const group = (rows: Row[], key: string) => rows.reduce((m, r) => m.set(r[key], [...(m.get(r[key]) ?? []), r]), new Map<string, Row[]>());
/** Todas as linhas (o banco devolve no máximo mil por vez) de `table` em que `col` está em `ids`. */
const read = async (db: Db, table: string, col: string, ids: string[], cols = "*", order = "id") => {
  const rows: Row[] = [];
  for (const part of chunks(ids, 100)) for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(cols).in(col, part).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
};
const every = async (db: Db, table: string, cols: string, order: string) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(cols).order(order).range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
};

/** Cotação e proventos, direto da brapi, um pedido para cada 20 ativos. */
const quotes = async (symbols: string[]) => {
  const map = new Map<string, Row>(), token = Deno.env.get("BRAPI_TOKEN");
  if (!token) return map;
  for (const part of chunks(symbols, 20)) {
    try {
      const url = `https://brapi.dev/api/quote/${part.map(encodeURIComponent).join(",")}?token=${token}`;
      let res = await fetch(`${url}&dividends=true`);
      // Se o plano da brapi não der os proventos em lote, as cotações ainda vêm.
      if (!res.ok) res = await fetch(url);
      for (const r of res.ok ? (await res.json()).results ?? [] : []) map.set(r.symbol, r);
    } catch { console.log("[APP-ALERTS] sem cotação"); }
  }
  return map;
};

const agenda = async (db: Db, slot: Slot, today: string, dry: boolean, devices: Map<string, Row[]>): Promise<{ out: Out[]; queue: Queued[] }> => {
  const out: Out[] = [], queue: Queued[] = [], month = `${today.slice(0, 7)}-01`, since = new Date(Date.parse(today) - 62 * 864e5).toISOString().slice(0, 10);
  for (const ids of chunks([...devices.keys()], 100)) {
    const mine = (t: string, cols = "*", order = "id") => read(db, t, "user_id", ids, cols, order).then((r) => group(r, "user_id"));
    const [prefs, profiles, subs, payments, bills, installments, purchases, fixed, fixedMonths, financings, loans, debts, cards, dash, tasks, invest, state, days, earnings, costs, drivers, plans, emails, ownShare, inShare] = await Promise.all([
      mine("user_notification_preferences"), read(db, "profiles", "id", ids, "id, email"), mine("subscriptions"), mine("subscription_payments"), mine("credit_card_bills"), mine("card_installments"),
      mine("web_purchases"), mine("fixed_expenses"), mine("fixed_expense_months"), mine("financings"), mine("loans"), mine("debts"), mine("user_cards"), mine("user_dashboard_prefs", "user_id, answers", "user_id"),
      mine("tasks"), mine("investments"), mine("alert_state", "*", "user_id"), mine("driver_days"), mine("driver_earnings"), mine("driver_costs"), mine("driver_profiles", "*", "user_id"), mine("user_subscriptions"),
      mine("bank_transactions", "user_id, posted_on, id"), mine("shared_subscriptions"), mine("shared_subscription_partners"),
    ]);
    const groupIds = [...new Set([...[...ownShare.values()].flat().map((s) => s.id), ...[...inShare.values()].flat().map((p) => p.shared_subscription_id)])];
    const [groups, partners, marks, invites] = await Promise.all([
      read(db, "shared_subscriptions", "id", groupIds), read(db, "shared_subscription_partners", "shared_subscription_id", groupIds),
      read(db, "shared_payments", "shared_subscription_id", groupIds, "shared_subscription_id, partner_id, month", "partner_id"), read(db, "invites", "shared_subscription_id", groupIds),
    ]);
    const premium = new Set(ids.filter((u) => (plans.get(u) ?? []).some((p) => ["premium", "lifetime"].includes(p.plan) && (p.status === "active" || (p.status === "canceled" && p.current_period_end > new Date().toISOString())))));
    const live = slot === "evening" ? new Map<string, Row>() : await quotes([...new Set(ids.filter((u) => premium.has(u)).flatMap((u) => (invest.get(u) ?? []).map((a) => a.ticker).filter(Boolean)))] as string[]);
    const cities = [...new Set([...drivers.values()].flat().map((d) => d.city_key).filter(Boolean))] as string[];
    const fuel = slot === "morning" ? await read(db, "fuel_prices", "city_key", cities, "state, city_key, fuel, avg_price", "city_key") : [];

    for (const id of ids) {
      const u: UserData = blank(id), of = <T>(m: Map<string, Row[]>) => (m.get(id) ?? []) as unknown as T[];
      const p = prefs.get(id)?.[0], off: string[] = p?.push_off ?? [], email = profiles.find((x) => x.id === id)?.email?.toLowerCase();
      u.activity = { bills: of(bills), installments: of(installments), subscriptions: of<Row>(subs).filter((s) => s.is_active) as never, payments: of(payments), fixed: of(fixed), fixedMonths: of(fixedMonths) };
      u.purchases = of<Row>(purchases).map((x) => ({ ...x, amount: Number(x.amount) })) as never;
      u.sources = { ...u.activity, subscriptions: u.activity.subscriptions, purchases: u.purchases as never, financings: of<Row>(financings).filter((x) => x.status === "active") as never, loans: of<Row>(loans).filter((x) => x.status === "active") as never, debts: of<Row>(debts).filter((x) => x.type === "i_owe") as never };
      u.owed = of<Row>(debts).filter((d) => d.type === "they_owe" && !d.is_paid).map((d) => ({ person_name: d.person_name, amount: Number(d.installment_value ?? d.total_value), day: d.payment_date?.slice(0, 10) ?? null }));
      u.cards = of(cards);
      u.income = readSetup(dash.get(id)?.[0]?.answers?.salary);
      u.tasks = of(tasks);
      u.bankLast = of<Row>(emails).map((t) => t.posted_on).sort().pop() ?? null;
      u.seenOn = (devices.get(id) ?? []).map((d) => String(d.seen_at).slice(0, 10)).sort().pop() ?? null;
      u.goals = p?.alert_goals ?? {};
      u.driverOn = !!p?.push_driver;
      u.record = Number(state.get(id)?.[0]?.record ?? 0);

      const own = new Set((ownShare.get(id) ?? []).map((s) => s.id)), joined = new Set((inShare.get(id) ?? []).map((s) => s.shared_subscription_id));
      u.share = groups.filter((g) => g.is_active !== false && (own.has(g.id) || joined.has(g.id))).map((g) => {
        const list = partners.filter((x) => x.shared_subscription_id === g.id), me = list.find((x) => x.user_id === id);
        const due = `${today.slice(0, 7)}`, yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 7);
        const paid = (pid: string) => marks.some((m) => m.partner_id === pid && (m.month.slice(0, 7) === due || m.month.slice(0, 7) === yesterday));
        return {
          id: g.id, name: g.name, owner: g.user_id === id, renewal_date: g.renewal_date, frequency: g.frequency, mine: Number(me?.value ?? 0),
          others: list.filter((x) => x.user_id !== g.user_id && x.status === "active").map((x) => ({ id: x.user_id ?? x.id, name: String(x.name).split(" ")[0], paid: paid(x.id) })),
          tracked: marks.some((m) => m.shared_subscription_id === g.id),
          pendingSince: invites.filter((i) => i.shared_subscription_id === g.id && i.status === "pending" && i.to_email?.toLowerCase() !== email).map((i) => String(i.sent_at ?? i.created_at).slice(0, 10)),
        };
      });

      u.assets = of<Row>(invest).map((a) => {
        const q = a.ticker ? live.get(a.ticker) : undefined, qty = Number(a.quantity ?? 0);
        return {
          id: a.id, name: a.name, ticker: q ? a.ticker : null, qty: q ? qty : 0, maturity: a.maturity_date,
          value: q?.regularMarketPrice ? qty * q.regularMarketPrice : Number(a.current_amount ?? a.invested_amount ?? 0),
          changePct: q?.regularMarketChangePercent ?? null,
          dividends: (q?.dividendsData?.cashDividends ?? []).map((d: Row) => ({ exDate: d.lastDatePrior ?? null, paymentDate: d.paymentDate ?? null, rate: Number(d.rate) })),
        };
      });
      // Sem cotação para algum ativo, o total sairia menor: melhor não falar de recorde nem de meta.
      if (of<Row>(invest).some((a) => a.ticker && !live.has(a.ticker))) u.assets = u.assets.map((a) => (a.ticker ? a : { ...a, value: 0 }));

      const dp = drivers.get(id)?.[0];
      u.runs = of<Row>(days).filter((d) => d.work_date >= since).map((d) => {
        const earned = of<Row>(earnings).filter((e) => e.day_id === d.id).reduce((s, e) => s + Number(e.amount), 0);
        const burned = Number(d.km_per_liter) > 0 ? (Number(d.km) / Number(d.km_per_liter)) * Number(d.fuel_price ?? 0) : 0;
        const spent = of<Row>(costs).filter((c) => c.spent_on === d.work_date).reduce((s, c) => s + Number(c.amount), 0);
        return { work_date: d.work_date, km: Number(d.km), earned, spent: burned + spent };
      });
      u.lastOil = of<Row>(costs).filter((c) => c.category === "Óleo").map((c) => c.spent_on).sort().pop() ?? null;
      const price = dp && fuel.find((f) => f.city_key === dp.city_key && f.state === dp.state && f.fuel === dp.fuel);
      const seen = Number(state.get(id)?.[0]?.fuel ?? 0);
      if (price && seen > 0 && Number(price.avg_price) <= seen * 0.98) u.fuelDrop = { from: seen, to: Number(price.avg_price) };

      const alerts = scheduled(u, today, slot, off), note = slot === "morning" ? null : together(alerts, slot);
      if (slot === "morning") queue.push(...plan(alerts, (a) => bandOf(a.kind), together, id, "app", today));
      const keep = slot === "close" && u.assets.length ? { record: Math.max(u.record, u.assets.reduce((s, a) => s + a.value, 0)) } : slot === "morning" && price ? { fuel: Number(price.avg_price) } : null;
      if (keep && !dry) await db.from("alert_state").upsert({ user_id: id, ...keep }, { onConflict: "user_id" });
      if (!note) continue;
      // Marca antes de enviar: se o agendador repetir, a pessoa não recebe em dobro.
      if (!dry) { const { error } = await db.from("push_sent").insert({ key: `app:${slot}:${id}:${today}`, user_id: id }); if (error) continue; }
      out.push({ user: id, note });
    }
  }
  return { out, queue };
};

const justNow = async (db: Db, devices: Map<string, Row[]>): Promise<Out[]> => {
  const out: Out[] = [];
  const news = await db.rpc("claim_user_news");
  if (news.error) throw news.error;
  const rows = (news.data ?? []) as Row[];
  const off = group(await read(db, "user_notification_preferences", "user_id", [...new Set(rows.map((r) => r.user_id))] as string[], "user_id, push_off, push_driver", "user_id"), "user_id");
  for (const list of rows.reduce((m, r) => { const k = `${r.user_id}:${r.kind}`; return m.set(k, [...(m.get(k) ?? []), r]); }, new Map<string, Row[]>()).values()) {
    const { user_id: user, kind } = list[0], p = off.get(user)?.[0];
    // Convite aceito usa o mesmo botão de convite recebido; pagamento confirmado, o de alguém pagou. A meta só entra na fila de quem ligou o +Driver.
    if (!pushWanted(kind === "sh_joined" ? "sh_invite" : kind === "sh_ok" || kind === "sh_no" ? "sh_paid" : kind, p?.push_off ?? [], kind === "dr_goal" || !!p?.push_driver)) continue;
    const note = newsNote(list as unknown as News[]);
    if (note) out.push({ user, note, skip: kind === "ac_login" ? list[list.length - 1].data.token : undefined });
  }

  const queued = await db.rpc("claim_push_queue");
  if (queued.error) throw queued.error;
  out.push(...((queued.data ?? []) as Row[]).map((q) => ({ user: q.user_id as string, note: q.note as Note })));

  const campaigns = await db.rpc("claim_push_campaigns");
  if (campaigns.error) throw campaigns.error;
  for (const c of (campaigns.data ?? []) as Row[]) {
    let to = [...devices.keys()];
    if (c.audience === "me") to = to.filter((u) => u === c.created_by);
    else if (c.audience === "email") { const found = await db.from("profiles").select("id").ilike("email", String(c.email ?? "").replace(/[%_\\]/g, "\\$&")); to = to.filter((u) => found.data?.some((f: Row) => f.id === u)); }
    else if (c.audience === "couple") { const list = await every(db, "couples", "owner_id, partner_id, status, id", "id"); const set = new Set(list.filter((x) => x.status === "active").flatMap((x) => [x.owner_id, x.partner_id])); to = to.filter((u) => set.has(u)); }
    else if (c.audience === "driver") { const set = new Set((await read(db, "driver_profiles", "user_id", to, "user_id", "user_id")).map((x) => x.user_id)); to = to.filter((u) => set.has(u)); }
    else if (c.audience === "premium" || c.audience === "free") {
      const set = new Set((await read(db, "user_subscriptions", "user_id", to)).filter((x) => ["premium", "lifetime"].includes(x.plan) && x.status === "active").map((x) => x.user_id));
      to = to.filter((u) => set.has(u) === (c.audience === "premium"));
    }
    const note: Note = { pt: { title: c.title, body: c.body }, en: { title: c.title_en || c.title, body: c.body_en || c.body }, path: c.path, tag: `painel-${c.id}` };
    out.push(...to.map((user) => ({ user, note })));
    await db.from("push_campaigns").update({ sent_count: to.length }).eq("id", c.id);
  }
  return out;
};

Deno.serve(async (req) => {
  try {
    const db: Db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const expected = Deno.env.get("CRON_SECRET") || ((await db.rpc("get_cron_secret")).data as string | null);
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const params = new URL(req.url).searchParams, dry = params.get("dry") === "1", slot = params.get("slot") as Slot | null;
    // O acesso vem antes de pegar a fila: sem ele, os avisos continuam esperando.
    const access = await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT"));
    if (!access) return json({ error: "Falta o acesso do Firebase" }, 500);
    const devices = group(await every(db, "push_devices", "token, lang, user_id, seen_at", "token"), "user_id");
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const { out: notes, queue } = slot ? await agenda(db, slot, today, dry, devices) : { out: dry ? [] : await justNow(db, devices), queue: [] };
    if (dry) return json({ dry, count: notes.length + queue.length });
    // Se o agendador repetir, a chave igual fica como está.
    for (const part of chunks(queue, 500)) { const { error } = await db.from("push_queue").upsert(part, { onConflict: "user_id,key", ignoreDuplicates: true }); if (error) throw error; }
    let sent = 0;
    const gone: string[] = [];
    for (const part of chunks(notes, 20)) await Promise.all(part.map(async ({ user, note, skip }) => {
      const r = await sendPush(access, ((devices.get(user) ?? []) as unknown as Device[]).filter((d) => d.token !== skip), note);
      sent += r.sent; gone.push(...r.gone);
    }));
    if (gone.length) await db.from("push_devices").delete().in("token", gone);
    if (slot === "morning") await db.from("push_queue").delete().lt("created_at", new Date(Date.now() - 7 * 864e5).toISOString());
    if (slot === "morning") await db.from("user_news").delete().lt("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
    return json({ success: true, sent, queued: queue.length });
  } catch (e) {
    console.error("[APP-ALERTS]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "Não deu para enviar os avisos" }, 500);
  }
});
