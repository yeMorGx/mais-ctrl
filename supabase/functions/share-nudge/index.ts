import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { button, esc, facts, FROM, greeting, p, shell, SITE } from "../_shared/emailKit.ts";
import { pushAccess, sendPush } from "../_shared/push.ts";
import { dayText, money, nudge, nudgeNote } from "../_shared/shareNudge.ts";

// +Share: o dono avisa quem ainda não pagou a parte. Vai pelo celular; sem celular cadastrado, por e-mail.
// De quem chama vem só qual é a parte: nome, valor, vencimento e endereço saem do banco. Uma vez por dia por pessoa.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const PER_DAY = 20;
const first = (name: unknown) => String(name ?? "").trim().split(/\s+/)[0].slice(0, 40);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
    if (!user) return reply({ error: "Entre na sua conta de novo" }, 401);
    const { partner: id } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: "Pedido inválido" }, 400);

    const { data: partner, error } = await db.from("shared_subscription_partners").select("id, user_id, status, value, created_at, shared_subscription_id").eq("id", id).maybeSingle();
    if (error) throw error;
    const { data: sub, error: subError } = partner ? await db.from("shared_subscriptions").select("id, user_id, name, renewal_date, frequency, is_active, created_at").eq("id", partner.shared_subscription_id).maybeSingle() : { data: null, error: null };
    if (subError) throw subError;
    if (!partner || !sub) return reply({ error: "Divisão não encontrada" }, 404);
    const { data: paid, error: paidError } = await db.from("shared_payments").select("month").eq("partner_id", id);
    if (paidError) throw paidError;

    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const may = nudge({ caller: user.id, today, sub, partner, paidMonths: (paid ?? []).map((r) => String(r.month).slice(0, 10)) });
    if (!may.ok) return reply({ error: may.error }, may.status);

    const { count, error: countError } = await db.from("push_sent").select("key", { count: "exact", head: true }).eq("user_id", user.id).like("key", `nudge:%:${today}`);
    if (countError) throw countError;
    if ((count ?? 0) >= PER_DAY) return reply({ error: "Você já mandou muitos avisos hoje" }, 429);
    // Marca antes de enviar: dois toques seguidos não mandam dois avisos.
    const { error: repeated } = await db.from("push_sent").insert({ key: may.key, user_id: user.id });
    if (repeated) return repeated.code === "23505" ? reply({ error: "Você já avisou hoje. Amanhã dá para avisar de novo.", already: true }, 429) : reply({ error: "Não deu para avisar" }, 500);

    let by: "push" | "email" | null = null;
    try {
      const [{ data: people }, { data: prefs }, { data: devices }] = await Promise.all([
        db.from("profiles").select("id, full_name, email").in("id", [user.id, partner.user_id]),
        db.from("user_notification_preferences").select("push_off, email_enabled").eq("user_id", partner.user_id).maybeSingle(),
        db.from("push_devices").select("token, lang").eq("user_id", partner.user_id),
      ]);
      const from = first(people?.find((x) => x.id === user.id)?.full_name) || "Quem divide com você", to = people?.find((x) => x.id === partner.user_id);
      const name = String(sub.name).slice(0, 60), value = Number(partner.value);

      if (devices?.length && !(prefs?.push_off ?? []).includes("sh_remind")) {
        const access = await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT"));
        if (access) {
          const { sent, gone } = await sendPush(access, devices, nudgeNote(from, name, value, may.due, sub.id));
          if (gone.length) await db.from("push_devices").delete().in("token", gone);
          if (sent) by = "push";
        }
      }
      const key = Deno.env.get("RESEND_API_KEY");
      if (!by && key && to?.email && prefs?.email_enabled !== false) {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: FROM, to: [to.email], subject: `Falta sua parte do ${name}`.replace(/[\r\n]+/g, " "),
            html: shell({
              title: `Falta sua parte do ${name}`, preheader: `${from} está esperando ${money(value)}.`,
              content: `${greeting(first(to.full_name) || "tudo bem?")}${p(`<strong>${esc(from)}</strong> divide o <strong>${esc(name)}</strong> com você e ainda não viu a sua parte deste mês.`)}
                ${facts([["Sua parte", money(value)], ["Venceu em", dayText(may.due)]])}
                ${button("Já paguei", `${SITE}/divididas`)}${p("Se você já pagou, marque no +Ctrl para o aviso parar.", { muted: true })}`,
              footer: "Você recebeu este e-mail porque divide uma assinatura no +Ctrl.",
            }),
          }),
        });
        if (res.ok) by = "email"; else console.error("[SHARE-NUDGE] e-mail recusado", res.status);
      }
    } finally {
      // Nada saiu: libera para tentar de novo.
      if (!by) await db.from("push_sent").delete().eq("key", may.key);
    }
    return by ? reply({ by }) : reply({ error: "Não deu para avisar por aqui. Mande uma mensagem direto." , unreachable: true }, 422);
  } catch (e) {
    console.error("[SHARE-NUDGE]", e instanceof Error ? e.message : String(e));
    return reply({ error: "Não deu para avisar" }, 500);
  }
});
