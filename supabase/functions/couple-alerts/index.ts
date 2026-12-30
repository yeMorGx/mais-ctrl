import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { dailyFor, joinNews, together, type CoupleDay } from "../_shared/coupleAlerts.ts";
import { coupleBand, plan, type Queued } from "../_shared/spread.ts";
import { pushAccess, sendPush, type Device, type Note } from "../_shared/push.ts";

// Avisos do +Couple no celular. Só o agendador chama (header x-cron-secret):
// a cada minuto, o que o par acabou de fazer; com ?daily=1, às 8h, as datas e as contas vão para a fila push_queue,
// cada uma com a sua hora, e a função app-alerts envia. ?dry=1 mostra sem enviar.
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Page = PromiseLike<{ data: Row[] | null; error: unknown }>;
/** O banco devolve no máximo mil linhas por vez. */
const all = async (page: (from: number, to: number) => Page) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) return rows;
  }
};
const chunks = <T>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const first = (name: string | null) => (name ?? "").trim().split(/\s+/)[0] || "Seu par";
const group = (rows: Row[], key: string) => rows.reduce((m, r) => m.set(r[key], [...(m.get(r[key]) ?? []), r]), new Map<string, Row[]>());

Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) expected = ((await db.rpc("get_cron_secret")).data as string | null) ?? undefined;
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const params = new URL(req.url).searchParams, dry = params.get("dry") === "1", daily = params.get("daily") === "1";
    if (daily) {
      const queue = await morning(db);
      if (dry) return json({ dry, count: queue.length });
      // Se o agendador repetir, a chave igual fica como está.
      for (const part of chunks(queue, 500)) { const { error } = await db.from("push_queue").upsert(part as never, { onConflict: "user_id,key", ignoreDuplicates: true }); if (error) throw error; }
      await db.from("couple_news").delete().lt("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
      return json({ success: true, queued: queue.length });
    }
    // O acesso vem antes de pegar a fila: sem ele, os avisos continuam esperando.
    const access = await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT"));
    if (!access) return json({ error: "Falta o acesso do Firebase" }, 500);
    const notes = dry ? [] : await justNow(db);
    if (dry) return json({ dry, count: notes.length });

    const devices = group((await Promise.all(chunks([...new Set(notes.map((n) => n.user))], 100).map((ids) =>
      all((a, b) => db.from("push_devices").select("token, lang, user_id").in("user_id", ids).order("token").range(a, b))))).flat(), "user_id");
    let sent = 0;
    const gone: string[] = [];
    for (const part of chunks(notes, 20)) await Promise.all(part.map(async ({ user, note }) => {
      const r = await sendPush(access, (devices.get(user) ?? []) as unknown as Device[], note);
      sent += r.sent; gone.push(...r.gone);
    }));
    if (gone.length) await db.from("push_devices").delete().in("token", gone);
    return json({ success: true, sent });
  } catch (e) {
    console.error("[COUPLE-ALERTS]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "Não deu para enviar os avisos" }, 500);
  }
});

type Db = ReturnType<typeof createClient>;
type Out = { user: string; note: Note };

const namesOf = async (db: Db, ids: string[]) => new Map((await Promise.all(chunks([...new Set(ids)], 100).map((part) =>
  all((a, b) => db.from("profiles").select("id, full_name").in("id", part).order("id").range(a, b) as unknown as Page)))).flat().map((p) => [p.id as string, first(p.full_name)]));

const justNow = async (db: Db): Promise<Out[]> => {
  const { data, error } = await db.rpc("claim_couple_news" as never);
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  const names = await namesOf(db, rows.map((r) => r.actor_id));
  return [...rows.reduce((m, r) => { const k = `${r.user_id}:${r.kind}`; return m.set(k, [...(m.get(k) ?? []), r]); }, new Map<string, Row[]>()).values()].flatMap((list) => {
    const note = joinNews(list as { kind: string; data: Record<string, unknown> }[], names.get(list[0].actor_id) ?? "Seu par");
    return note ? [{ user: list[0].user_id as string, note }] : [];
  });
};

const morning = async (db: Db): Promise<Queued[]> => {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const holders = new Set((await all((a, b) => db.from("push_devices").select("user_id").order("token").range(a, b) as unknown as Page)).map((d) => d.user_id as string));
  const couples = (await all((a, b) => db.from("couples").select("id, owner_id, partner_id, started_at, created_at").eq("status", "active").not("partner_id", "is", null).order("id").range(a, b) as unknown as Page))
    .filter((c) => holders.has(c.owner_id) || holders.has(c.partner_id));
  const out: Queued[] = [];
  for (const part of chunks(couples, 50)) {
    const ids = part.map((c) => c.id), people = part.flatMap((c) => [c.owner_id, c.partner_id]);
    const read = async (table: string, cols: string) => group(await all((a, b) => db.from(table).select(cols).in("couple_id", ids).order(table === "couple_split" ? "couple_id" : "id").range(a, b) as unknown as Page), "couple_id");
    const [names, prefs, dates, events, outings, places, votes, wishes, bills, months, incomes, settlements, split] = await Promise.all([
      namesOf(db, people),
      all((a, b) => db.from("user_notification_preferences").select("user_id, push_couple, push_off").in("user_id", people).order("user_id").range(a, b) as unknown as Page),
      read("couple_dates", "id, couple_id, member_id, title, day, yearly"),
      read("couple_events", "id, couple_id, member_id, title, starts_on, ends_on, at_time, repeats, place, remind"),
      read("couple_outings", "id, couple_id, title, scheduled_on, at_time, place_id, done_at"),
      read("couple_places", "id, couple_id, name, address, visited_on"),
      read("couple_place_votes", "id, couple_id, place_id, member_id, want"),
      read("couple_wishes", "id, couple_id, member_id, given_at"),
      read("couple_bills", "*"), read("couple_bill_months", "*"), read("couple_incomes", "*"), read("couple_settlements", "*"), read("couple_split", "*"),
    ]);
    const choice = new Map(prefs.map((p) => [p.user_id as string, p]));
    for (const c of part) {
      const of = (m: Map<string, Row[]>) => (m.get(c.id) ?? []) as never[];
      const started = String(c.started_at ?? "").slice(0, 10), createdOn = String(c.created_at).slice(0, 10);
      const day: CoupleDay = {
        id: c.id, owner: c.owner_id, partner: c.partner_id, names: Object.fromEntries([c.owner_id, c.partner_id].map((u) => [u, names.get(u) ?? "Seu par"])),
        // A data que o banco preenche sozinho, igual à da criação do espaço, não diz nada.
        started: started && started < createdOn ? started : null, createdOn,
        dates: of(dates), events: of(events), outings: of(outings), places: of(places), votes: of(votes), wishes: of(wishes),
        money: { bills: of(bills), months: of(months), incomes: of(incomes), settlements: of(settlements), split: (split.get(c.id)?.[0] as never) ?? { mode: "equal", owner_pct: 50 } },
      };
      for (const user of [c.owner_id, c.partner_id] as string[]) {
        const p = choice.get(user);
        if (!holders.has(user) || p?.push_couple === false) continue;
        out.push(...plan(dailyFor(day, user, today, p?.push_off ?? []), (a) => coupleBand(a.kind, a.note), together, user, "couple", today));
      }
    }
  }
  return out;
};
