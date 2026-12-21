import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { FROM } from "../_shared/emailKit.ts";
import {
  cancelRevertedEmail, cancelScheduledEmail, changedEmail, classifyUpdate, createdEmail, endedEmail,
  periodEnd, planOf, renewedEmail, type Email,
} from "../_shared/planEmails.ts";
import { isFreeYearClaim, parseCutoff, readInvoice } from "../_shared/freeYear.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

// Manda um dos e-mails do plano. Falha no envio fica no log e não derruba o webhook.
const sendEmail = async (resend: Resend, to: string, kind: string, mail: Email) => {
  try {
    const { error } = await resend.emails.send({ from: FROM, to: [to], subject: mail.subject, html: mail.html });
    if (error) {
      logStep("Email send error", { kind, error });
      return false;
    }
    logStep("Email sent", { kind });
    return true;
  } catch (err) {
    logStep("Email send exception", { kind, error: String(err) });
    return false;
  }
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Webhook received");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const resendKey = Deno.env.get("RESEND_API_KEY");
    
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    if (!resendKey) throw new Error("RESEND_API_KEY is not set");

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Marca quem pagou o Premium antes do corte: ganha 1 ano grátis no lançamento (cupom, aplicado depois).
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const recordFreeYearClaim = async (invoice: Stripe.Invoice) => {
      const { subscriptionId: subId, premium } = readInvoice(invoice);
      if (!subId || !premium || !invoice.customer) return;
      const { data: cut, error: cutErr } = await supabase.from("site_settings").select("value").eq("key", "free_year_cutoff").maybeSingle();
      if (cutErr) throw cutErr;
      const { data: existing, error: exErr } = await supabase.from("free_year_claims").select("stripe_subscription_id").eq("stripe_subscription_id", subId).maybeSingle();
      if (exErr) throw exErr;
      const paidAt = (invoice.status_transitions?.paid_at ?? invoice.created) * 1000;
      if (!isFreeYearClaim({ amountPaid: invoice.amount_paid, alreadyClaimed: !!existing, paidAt, cutoff: parseCutoff(cut?.value) })) return;

      // Quem pagou: o e-mail da conta do MaisCtrl é o que liga a cobrança à pessoa.
      const customer = await stripe.customers.retrieve(invoice.customer as string) as Stripe.Customer;
      const { data: profile, error: pErr } = customer.email
        ? await supabase.from("profiles").select("id").eq("email", customer.email.trim().toLowerCase()).maybeSingle()
        : { data: null, error: null };
      if (pErr) throw pErr;
      if (!profile) { logStep("Free-year: pagamento sem conta MaisCtrl", { customer: customer.id }); return; }

      const { error } = await supabase.from("free_year_claims").upsert({
        stripe_subscription_id: subId, user_id: profile.id, stripe_customer_id: customer.id,
        stripe_invoice_id: invoice.id, amount_paid: invoice.amount_paid, paid_at: new Date(paidAt).toISOString(),
      }, { onConflict: "stripe_subscription_id", ignoreDuplicates: true });
      if (error) throw error; // o Stripe tenta de novo
      logStep("Free-year: pagamento marcado", { user: profile.id });
    };
    const resend = new Resend(resendKey);

    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      logStep("ERROR: STRIPE_WEBHOOK_SECRET is not set");
      return new Response(JSON.stringify({ error: "Webhook secret not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!signature) {
      return new Response(JSON.stringify({ error: "Missing stripe-signature header" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      logStep("Signature verification failed", { error: String(err) });
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    
    logStep("Event type", { type: event.type });

    switch (event.type) {
      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        const plan = planOf(subscription);
        const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
        if (customer.email && plan) {
          await sendEmail(resend, customer.email, "created", createdEmail(customer.name || "Cliente", plan, periodEnd(subscription)));
        }
        break;
      }

      // troca de plano, cancelamento agendado e cancelamento desfeito
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        // deno-lint-ignore no-explicit-any
        const prev = (event.data as any).previous_attributes;
        const kind = classifyUpdate(subscription, prev);
        const plan = planOf(subscription);
        if (!kind || !plan) break;
        const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
        if (!customer.email) break;
        const name = customer.name || "Cliente";
        if (kind === "cancel_scheduled") {
          await sendEmail(resend, customer.email, kind, cancelScheduledEmail(name, plan, periodEnd(subscription)));
        } else if (kind === "cancel_reverted") {
          await sendEmail(resend, customer.email, kind, cancelRevertedEmail(name, plan, periodEnd(subscription)));
        } else {
          // o plano antigo vem em previous_attributes.items
          const from = planOf({ items: prev?.items });
          if (from) await sendEmail(resend, customer.email, kind, changedEmail(name, from, plan, periodEnd(subscription)));
        }
        break;
      }

      // fim do plano: o período cancelado acabou ou a assinatura foi encerrada na hora
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
        if (customer.email) {
          await sendEmail(resend, customer.email, "ended", endedEmail(customer.name || "Cliente", planOf(subscription)));
        }
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        await recordFreeYearClaim(invoice);
        // renovação: só nas cobranças de ciclo (a primeira já tem o e-mail de assinatura)
        if (invoice.billing_reason === 'subscription_cycle' && invoice.customer) {
          const customer = await stripe.customers.retrieve(invoice.customer as string) as Stripe.Customer;
          const subId = readInvoice(invoice).subscriptionId;
          const subscription = subId ? await stripe.subscriptions.retrieve(subId) : null;
          if (customer.email) {
            await sendEmail(resend, customer.email, "renewed",
              renewedEmail(customer.name || "Cliente", subscription ? planOf(subscription) : null, subscription ? periodEnd(subscription) : null));
          }
        }
        break;
      }

      default:
        logStep("Unhandled event type", { type: event.type });
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in webhook", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
