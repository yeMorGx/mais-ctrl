// Avisos do calendário do Couple: um e-mail por pessoa por dia, com tudo o que está chegando.
// Só o agendador chama (header x-cron-secret), todo dia às 8h. ?dry=1 conta sem enviar.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { button, esc, FROM, greeting, shell, SITE } from "../_shared/emailKit.ts";
import { addDays, remindersFor, type Remindable, type Reminder } from "../_shared/calendar.ts";
import { reminderContent, reminderSubject } from "./email.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const dayIn = (iso: string) => new Date(iso).toISOString().slice(0, 10);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
/** O banco devolve no máximo mil linhas por vez. */
const all = async (page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) return rows;
  }
};

Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) expected = ((await db.rpc("get_cron_secret")).data as string | null) ?? undefined;
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "Falta RESEND_API_KEY" }, 500);

    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }), week = addDays(today, 7);
    const [couples, events, outings, dates] = await Promise.all([
      all((a, b) => db.from("couples").select("id, owner_id, partner_id, started_at, created_at").not("partner_id", "is", null).order("id").range(a, b)),
      all((a, b) => db.from("couple_events").select("id, couple_id, member_id, title, starts_on, ends_on, at_time, repeats, place, remind").not("remind", "is", null).lte("starts_on", week).or(`repeats.neq.none,starts_on.gte.${today}`).order("id").range(a, b)),
      all((a, b) => db.from("couple_outings").select("id, couple_id, title, scheduled_on, at_time").is("done_at", null).gte("scheduled_on", today).lte("scheduled_on", addDays(today, 1)).order("id").range(a, b)),
      all((a, b) => db.from("couple_dates").select("id, couple_id, member_id, title, day, yearly").or(`yearly.is.true,and(day.gte.${today},day.lte.${week})`).order("id").range(a, b)),
    ]);
    const pair = new Map(couples.map((c) => [c.id, [c.owner_id, c.partner_id] as string[]]));
    const both = (id: string) => pair.get(id) ?? [];
    const items: Remindable[] = [
      ...events.map((e): Remindable => ({ id: e.id, kind: "event", title: e.title, starts_on: e.starts_on, ends_on: e.ends_on, repeats: e.repeats, at_time: e.at_time, place: e.place, to: both(e.couple_id).filter((u) => !e.member_id || u === e.member_id), leads: [e.remind] })),
      ...outings.map((o): Remindable => ({ id: o.id, kind: "outing", title: o.title, starts_on: o.scheduled_on, repeats: "none", at_time: o.at_time, to: both(o.couple_id), leads: [1] })),
      // O aniversário avisa só o par: é quem precisa lembrar.
      ...dates.map((d): Remindable => ({ id: d.id, kind: "date", title: d.title, starts_on: d.day, repeats: d.yearly ? "yearly" : "none", to: both(d.couple_id).filter((u) => u !== d.member_id), leads: [7, 1] })),
      // Aniversário de namoro, só quando o casal informou o dia.
      ...couples.filter((c) => c.started_at && dayIn(c.started_at) < dayIn(c.created_at)).map((c): Remindable => ({ id: c.id, kind: "date", title: "Aniversário de namoro", starts_on: dayIn(c.started_at), repeats: "yearly", to: both(c.id), leads: [7, 1] })),
    ];
    const byUser = new Map<string, Reminder[]>();
    for (const r of remindersFor(items, today)) byUser.set(r.user, [...(byUser.get(r.user) ?? []), r]);

    const resend = new Resend(key), dry = new URL(req.url).searchParams.get("dry") === "1";
    let sent = 0, failed = 0;
    for (const [user, due] of byUser) {
      const [{ data: prefs }, { data: profile }, { data: done, error }] = await Promise.all([
        db.from("user_notification_preferences").select("email_enabled").eq("user_id", user).maybeSingle(),
        db.from("profiles").select("email, full_name").eq("id", user).maybeSingle(),
        db.from("couple_reminders_sent").select("key").eq("user_id", user).gte("occurs_on", today),
      ]);
      if (error) { failed++; continue; }
      const old = new Set((done ?? []).map((d) => d.key)), list = due.filter((r) => !old.has(r.key));
      if (!list.length || !profile?.email || prefs?.email_enabled === false) continue;
      if (dry) { sent++; continue; }
      // Marca antes de enviar: se o agendador repetir, a pessoa não recebe em dobro. Se o envio falhar, desmarca.
      const { error: taken } = await db.from("couple_reminders_sent").insert(list.map((r) => ({ user_id: user, key: r.key, occurs_on: r.on })));
      if (taken) { failed++; continue; }
      const subject = reminderSubject(list);
      const ok = await resend.emails.send({
        from: FROM, to: [profile.email], subject,
        html: shell({
          title: subject, preheader: list.map((r) => r.title).slice(0, 3).join(", "),
          content: `${greeting((profile.full_name || "Cliente").split(" ")[0])}${reminderContent(list, esc)}${button("Abrir o calendário", `${SITE}/mais2/calendario`)}`,
          footer: "Você recebe este aviso porque usa o calendário do Couple. Para parar, desligue os e-mails em Conta, Avisos, dentro do MaisCtrl.",
        }),
      }).then((r) => !r.error, () => false);
      if (ok) sent++;
      else {
        failed++;
        await db.from("couple_reminders_sent").delete().eq("user_id", user).in("key", list.map((r) => r.key));
      }
    }
    if (!dry) await db.from("couple_reminders_sent").delete().lt("occurs_on", addDays(today, -30));
    console.log(`[COUPLE-REMINDERS] sent ${sent}, failed ${failed}`);
    return json({ success: true, dry, sent, failed });
  } catch (e) {
    console.error("[COUPLE-REMINDERS]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "Não deu para enviar os avisos" }, 500);
  }
});
