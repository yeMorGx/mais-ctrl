import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { FROM } from "../_shared/emailKit.ts";
import { isNewYear, newYearEmail, SUBJECT } from "../_shared/newYear.ts";

// E-mail de Ano Novo para todos, uma vez só. Só o agendador chama (header x-cron-secret). Pula quem desligou os e-mails.
// ?dry=1 só conta quem receberia.
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const expected = Deno.env.get("CRON_SECRET") || ((await db.rpc("get_cron_secret")).data as string | null);
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "Falta a chave do Resend" }, 500);

    const [people, prefs] = await Promise.all([
      db.from("profiles").select("id, full_name, email"),
      db.from("user_notification_preferences").select("user_id").eq("email_enabled", false),
    ]);
    if (people.error) throw people.error;
    if (prefs.error) throw prefs.error;
    const off = new Set(prefs.data.map((x) => x.user_id)), to = people.data.filter((x) => x.email && !off.has(x.id));
    if (new URL(req.url).searchParams.get("dry") === "1") return json({ success: true, dry: true, recipients: to.length });
    if (!isNewYear(new Date())) return json({ error: "Fora do dia" }, 409);

    let sent = 0, failed = 0;
    for (const person of to) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        // A mesma chave em outra chamada no mesmo dia: o Resend não manda duas vezes.
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `new-year-2027-${person.id}` },
        body: JSON.stringify({ from: FROM, to: [person.email], subject: SUBJECT, html: newYearEmail(person.full_name) }),
      }).catch(() => null);
      if (res?.ok) sent++;
      else { failed++; console.error("[NEW-YEAR] recusado", res?.status ?? "sem resposta"); }
      // O Resend aceita poucos pedidos por segundo.
      await new Promise((r) => setTimeout(r, 600));
    }
    return json({ success: true, sent, failed });
  } catch (e) {
    console.error("[NEW-YEAR]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "Não deu para enviar" }, 500);
  }
});
