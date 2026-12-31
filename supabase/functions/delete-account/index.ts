import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { button, FROM, greeting, p, shell, SITE } from "../_shared/emailKit.ts";

/**
 * Exclui a conta de quem chamou. Ordem: cancela a cobrança, apaga os arquivos, apaga os dados e o login.
 * Cada passo pode ser repetido: se um falhar, a pessoa ainda entra na conta e tenta de novo.
 */
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const log = (step: string, details?: unknown) => console.log(`[DELETE-ACCOUNT] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);

const OWNER_ID = "0aa7f072-7169-48f3-9389-170100fb2418";
const ENDED = new Set(["canceled", "incomplete_expired"]);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let step = "auth";
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return reply(401, { code: "auth" });

    const { confirm } = await req.json().catch(() => ({}));
    if (confirm !== "delete-my-account") return reply(400, { code: "confirm" });

    // Quem administra o site sai por outro caminho; quem tem comissão a receber não pode perder o dinheiro.
    step = "check";
    const { data: roles, error: rolesError } = await db.from("user_roles").select("role").eq("user_id", user.id);
    if (rolesError) throw rolesError;
    if (user.id === OWNER_ID || roles?.some((r) => r.role === "admin")) return reply(409, { code: "admin" });

    const { data: affiliate, error: affiliateError } = await db.from("affiliates").select("id").eq("user_id", user.id).maybeSingle();
    if (affiliateError) throw affiliateError;
    if (affiliate) {
      const { count, error } = await db.from("commissions").select("id", { count: "exact", head: true })
        .eq("affiliate_id", affiliate.id).in("status", ["pending", "available"]);
      if (error) throw error;
      // Ao pedir o saque a comissão já vira "paid": o pedido aberto também conta.
      const payouts = await db.from("payout_requests").select("id", { count: "exact", head: true })
        .eq("affiliate_id", affiliate.id).in("status", ["requested", "processing"]);
      if (payouts.error) throw payouts.error;
      if (count || payouts.count) return reply(409, { code: "commission" });
    }

    step = "stripe";
    const { data: plan, error: planError } = await db.from("user_subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (planError) throw planError;
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2025-08-27.basil" });
    const customers = new Set<string>();
    if (plan?.stripe_customer_id) customers.add(plan.stripe_customer_id);
    if (user.email && user.email_confirmed_at) {
      for (const c of (await stripe.customers.list({ email: user.email, limit: 100 })).data) customers.add(c.id);
    }
    for (const customer of customers) {
      for (const sub of (await stripe.subscriptions.list({ customer, status: "all", limit: 100 })).data) {
        if (ENDED.has(sub.status)) continue;
        await stripe.subscriptions.cancel(sub.id);
        log("Plano cancelado", { sub: sub.id });
      }
    }

    step = "files";
    const { data: couples, error: couplesError } = await db.from("couples").select("id").eq("owner_id", user.id);
    if (couplesError) throw couplesError;
    // Comprovantes do +Share: os que a pessoa enviou e os das divisões dela.
    const [mine, owned] = await Promise.all([db.from("shared_subscription_partners").select("id, shared_subscription_id").eq("user_id", user.id), db.from("shared_subscriptions").select("shared_subscription_partners(id, shared_subscription_id)").eq("user_id", user.id)]);
    if (mine.error || owned.error) throw mine.error ?? owned.error;
    const parts = new Set([...(mine.data ?? []), ...(owned.data ?? []).flatMap((s) => s.shared_subscription_partners)].map((x) => `${x.shared_subscription_id}/${x.id}`));
    const folders: [string, string][] = [["avatars", user.id], ["business-files", user.id], ...(couples ?? []).map((c): [string, string] => ["couple-covers", c.id]), ...[...parts].map((f): [string, string] => ["share-receipts", f])];
    for (const [bucket, folder] of folders) {
      // De mil em mil: quem guarda comprovantes pode ter mais que isso.
      for (;;) {
        const { data: files, error } = await db.storage.from(bucket).list(folder, { limit: 1000 });
        if (error) throw error;
        if (!files?.length) break;
        const removed = await db.storage.from(bucket).remove(files.map((f) => `${folder}/${f.name}`));
        if (removed.error) throw removed.error;
        if (!removed.data?.length) throw new Error(`Arquivos de ${bucket} não foram apagados`);
      }
    }

    // Convidada de um Couple: o espaço continua com o par, sem as fotos dos desejos dela.
    const { data: wishes, error: wishesError } = await db.from("couple_wishes").select("image_path").eq("member_id", user.id).not("image_path", "is", null);
    if (wishesError) throw wishesError;
    if (wishes?.length) {
      const removed = await db.storage.from("couple-covers").remove(wishes.map((w) => w.image_path));
      if (removed.error) throw removed.error;
    }

    step = "data";
    const name = String(user.user_metadata?.full_name ?? "").trim() || "tudo bem?";
    const { error } = await db.rpc("delete_account", { _user_id: user.id });
    if (error) throw error;
    log("Conta excluída", { userId: user.id });

    // A conta já não existe: se o e-mail falhar, a exclusão continua valendo.
    try {
      const key = Deno.env.get("RESEND_API_KEY");
      if (key && user.email) {
        await new Resend(key).emails.send({
          from: FROM, to: [user.email], subject: "Sua conta foi excluída",
          html: shell({
            title: "Sua conta foi excluída", preheader: "Seus dados foram apagados.",
            content: greeting(name) + p("Sua conta no +Ctrl foi excluída e os seus dados foram apagados. Se você tinha um plano pago, a cobrança foi cancelada.")
              + p("Se não foi você, fale com o suporte.", { muted: true }) + button("Falar com o suporte", `${SITE}/support`, "dark"),
            footer: "Você recebeu este e-mail porque tinha uma conta no +Ctrl.",
          }),
        });
      }
    } catch (e) { log("E-mail falhou", { message: e instanceof Error ? e.message : String(e) }); }

    return reply(200, { ok: true });
  } catch (e) {
    log("ERRO", { step, message: e instanceof Error ? e.message : JSON.stringify(e) });
    return reply(500, { code: step });
  }
});
