import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { FROM } from "../_shared/emailKit.ts";
import { joinEmail } from "../_shared/joinEmail.ts";

// E-mail para quem convidou quando alguém entra no +Share ou no +Couple. Só o agendador chama (header x-cron-secret).
// O banco põe o e-mail na fila join_emails; o que falhar volta sozinho depois de 10 minutos, até 5 vezes.
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
type Mail = { id: number; user_id: string; kind: string; data: Record<string, unknown> };

Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const expected = Deno.env.get("CRON_SECRET") || ((await db.rpc("get_cron_secret")).data as string | null);
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "Falta a chave do Resend" }, 500);

    const { data, error } = await db.rpc("claim_join_emails");
    if (error) throw error;
    const mails = (data ?? []) as Mail[], ids = [...new Set(mails.map((m) => m.user_id))];
    if (!mails.length) return json({ success: true, sent: 0 });
    const [people, prefs] = await Promise.all([
      db.from("profiles").select("id, full_name, email").in("id", ids),
      db.from("user_notification_preferences").select("user_id, email_enabled").in("user_id", ids),
    ]);
    if (people.error) throw people.error;
    if (prefs.error) throw prefs.error;

    let sent = 0, failed = 0;
    for (const m of mails) {
      const to = people.data.find((x) => x.id === m.user_id), off = prefs.data.some((x) => x.user_id === m.user_id && x.email_enabled === false);
      const mail = to?.email && !off ? joinEmail(m.kind, to.full_name ?? "", m.data) : null;
      if (mail) {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          // A mesma chave na nova tentativa: o Resend não manda duas vezes.
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `join-email-${m.id}` },
          body: JSON.stringify({ from: FROM, to: [to!.email], subject: mail.subject, html: mail.html }),
        }).catch(() => null);
        if (!res?.ok) { failed++; console.error("[JOIN-EMAILS] recusado", res?.status ?? "sem resposta"); continue; }
        sent++;
      }
      const done = await db.from("join_emails").update({ sent_at: new Date().toISOString() }).eq("id", m.id);
      if (done.error) console.error("[JOIN-EMAILS] não marcou", done.error.message);
    }
    return json({ success: true, sent, failed });
  } catch (e) {
    console.error("[JOIN-EMAILS]", e instanceof Error ? e.message : JSON.stringify(e));
    return json({ error: "Não deu para enviar" }, 500);
  }
});
