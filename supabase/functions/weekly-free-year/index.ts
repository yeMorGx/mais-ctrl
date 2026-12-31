import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { esc, FROM, SITE } from "../_shared/emailKit.ts";
import { freeYearEmail, subject, type EmailLang } from "./email.ts";

// Aviso semanal: quem assinar o +Premium antes do app chegar às lojas ganha 1 ano grátis no lançamento.
// Só o agendador chama (header x-cron-secret). Pula quem já é +Premium e quem desligou os e-mails.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!supabaseUrl || !serviceKey) throw new Error("Missing Supabase environment variables");
    if (!resendKey) throw new Error("RESEND_API_KEY is not set");

    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    let expected = Deno.env.get("CRON_SECRET");
    if (!expected) {
      const { data: stored } = await supabase.rpc("get_cron_secret");
      expected = (stored as string | null) ?? undefined;
    }
    if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Forbidden" }, 403);

    const url = new URL(req.url);
    const lang: EmailLang = url.searchParams.get("lang") === "pt" ? "pt" : "en";
    const dryRun = url.searchParams.get("dry") === "1";

    const [{ data: profiles }, { data: subs }, { data: prefs }] = await Promise.all([
      supabase.from("profiles").select("id, email, full_name"),
      supabase.from("user_subscriptions").select("user_id, plan, status, current_period_end"),
      supabase.from("user_notification_preferences").select("user_id, email_enabled"),
    ]);

    const now = Date.now();
    const premium = new Set<string>();
    for (const s of subs ?? []) {
      const live = s.status === "active" || (s.status === "canceled" && s.current_period_end && new Date(s.current_period_end).getTime() > now);
      if ((s.plan === "premium" && live) || (s.plan === "lifetime" && s.status === "active")) premium.add(s.user_id);
    }
    const emailOff = new Set((prefs ?? []).filter((x) => x.email_enabled === false).map((x) => x.user_id));

    // ?to=endereco envia só um e-mail de teste para esse endereço (ignora a lista de usuários).
    const testTo = url.searchParams.get("to");
    const targets = testTo
      ? [{ id: "test", email: testTo, full_name: "there" }]
      : (profiles ?? []).filter((u) => u.email && !premium.has(u.id) && !emailOff.has(u.id));
    if (dryRun) return json({ success: true, dry: true, recipients: targets.length });

    const resend = new Resend(resendKey);
    let sent = 0;
    for (let i = 0; i < targets.length; i += 100) {
      const chunk = targets.slice(i, i + 100).map((u) => ({
        from: FROM, to: [u.email as string], subject: subject(lang),
        html: freeYearEmail(SITE, esc((u.full_name || (lang === "pt" ? "cliente" : "there")).split(" ")[0]), lang),
      }));
      const { error } = await resend.batch.send(chunk);
      if (error) console.log("[WEEKLY-FREE-YEAR] batch failed", JSON.stringify(error));
      else sent += chunk.length;
    }
    console.log(`[WEEKLY-FREE-YEAR] sent ${sent} of ${targets.length}`);
    return json({ success: true, sent, recipients: targets.length });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.log("[WEEKLY-FREE-YEAR] ERROR", message);
    return json({ error: message }, 500);
  }
});
