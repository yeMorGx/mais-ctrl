// +Invest: avisa quando a cotação cruza o preço-alvo. Chamada pelo agendador (pg_cron) a cada 15 min com a bolsa aberta.
// Cada alvo avisa uma vez; editar o alvo no app arma o aviso de novo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const log = (step: string, d?: unknown) => console.log(`[PRICE-ALERTS] ${step}${d ? ` - ${JSON.stringify(d)}` : ""}`);

const toE164 = (raw: string) => {
  const t = (raw || "").trim(), digits = t.replace(/\D/g, "");
  if (!digits) return "";
  return t.startsWith("+") || digits.startsWith("55") ? `+${digits}` : `+55${digits}`;
};
const twilioSend = async (kind: "SMS" | "WhatsApp", to: string, message: string) => {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID"), auth = Deno.env.get("TWILIO_AUTH_TOKEN"), from = Deno.env.get("TWILIO_PHONE_NUMBER");
  if (!sid || !auth || !from) return false;
  const wa = kind === "WhatsApp" ? "whatsapp:" : "";
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Basic " + btoa(`${sid}:${auth}`) },
      body: new URLSearchParams({ To: `${wa}${toE164(to)}`, From: `${wa}${from}`, Body: message }),
    });
    return res.ok;
  } catch { return false; }
};

Deno.serve(async (req) => {
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const supabase = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

    // Só o agendador chama: segredo compartilhado no header x-cron-secret.
    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) {
      const { data } = await supabase.rpc("get_cron_secret");
      expected = (data as string | null) ?? undefined;
    }
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);

    const token = Deno.env.get("BRAPI_TOKEN");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!token || !resendKey) return json({ error: "Faltam BRAPI_TOKEN ou RESEND_API_KEY" }, 500);

    const { data: targets } = await supabase.from("price_targets")
      .select("id, user_id, symbol, target_price, direction").eq("alert_enabled", true).is("triggered_at", null);
    if (!targets?.length) return json({ success: true, checked: 0 });

    // Só Premium recebe.
    const userIds = [...new Set(targets.map((t) => t.user_id))];
    const { data: plans } = await supabase.from("user_subscriptions").select("user_id, plan, status, current_period_end").in("user_id", userIds);
    const premium = new Set((plans ?? []).filter((p) => {
      const notExpired = !p.current_period_end || new Date(p.current_period_end) > new Date();
      return (p.plan === "lifetime" && p.status === "active") || (p.plan === "premium" && (p.status === "active" || (p.status === "canceled" && notExpired)));
    }).map((p) => p.user_id));
    const active = targets.filter((t) => premium.has(t.user_id));

    // Cotações em lotes de 20 ativos por chamada.
    const symbols = [...new Set(active.map((t) => t.symbol))];
    const prices = new Map<string, number>();
    for (let i = 0; i < symbols.length; i += 20) {
      const batch = symbols.slice(i, i + 20);
      try {
        const res = await fetch(`https://brapi.dev/api/quote/${batch.map(encodeURIComponent).join(",")}?token=${token}`);
        const j = res.ok ? await res.json() : null;
        for (const r of j?.results ?? []) if (typeof r.regularMarketPrice === "number") prices.set(r.symbol, r.regularMarketPrice);
      } catch (e) { log("quote error", { batch, e: String(e) }); }
    }

    const hits = active.filter((t) => {
      const p = prices.get(t.symbol);
      if (p == null) return false;
      return t.direction === "above" ? p >= Number(t.target_price) : p <= Number(t.target_price);
    });
    if (!hits.length) return json({ success: true, checked: active.length, triggered: 0 });

    const { data: profiles } = await supabase.from("profiles").select("id, email, full_name").in("id", [...new Set(hits.map((h) => h.user_id))]);
    const { data: prefsRows } = await supabase.from("user_notification_preferences").select("*").in("user_id", [...new Set(hits.map((h) => h.user_id))]);
    const prof = new Map((profiles ?? []).map((p) => [p.id, p]));
    const prefs = new Map((prefsRows ?? []).map((p) => [p.user_id, p]));
    const resend = new Resend(resendKey);
    let sent = 0;

    for (const h of hits) {
      const p = prices.get(h.symbol)!;
      const target = Number(h.target_price);
      const profile = prof.get(h.user_id);
      const pr = prefs.get(h.user_id);
      const name = profile?.full_name || "Cliente";
      const verb = h.direction === "above" ? "subiu até" : "caiu até";
      const text = `${h.symbol} ${verb} o seu preço-alvo de ${brl(target)}. Cotação agora: ${brl(p)}.`;
      if ((pr?.email_enabled ?? true) && profile?.email) {
        try {
          await resend.emails.send({
            from: "+Ctrl <noreply@maisctrl.com>", to: [profile.email], subject: `🎯 ${h.symbol} chegou ao preço-alvo`,
            html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;"><h1 style="color: #1FD18A;">+Ctrl</h1></div>
              <h2>Olá ${name}!</h2>
              <div style="background: #DCFCE7; border-radius: 8px; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; font-size: 16px;"><strong>🎯 ${h.symbol} chegou ao preço-alvo</strong></p>
                <p style="margin: 10px 0 0 0;">${text}</p>
              </div>
              <p>Para receber de novo, defina um novo alvo no +Invest. Informativo, não é recomendação de investimento.</p>
              <br><p><strong>Equipe +Ctrl</strong></p></div>`,
          });
          sent++;
        } catch (e) { log("email failed", { e: String(e) }); }
      }
      if (pr?.sms_enabled && pr?.phone_number && await twilioSend("SMS", pr.phone_number, `+Ctrl: ${text}`)) sent++;
      if (pr?.whatsapp_enabled && pr?.phone_number && await twilioSend("WhatsApp", pr.phone_number, `+Ctrl: ${text}`)) sent++;
      await supabase.from("price_targets").update({ triggered_at: new Date().toISOString() }).eq("id", h.id);
    }

    log("done", { checked: active.length, triggered: hits.length, sent });
    return json({ success: true, checked: active.length, triggered: hits.length, sent });
  } catch (e) {
    log("ERROR", { e: e instanceof Error ? e.message : String(e) });
    return json({ error: e instanceof Error ? e.message : "Erro" }, 500);
  }
});
