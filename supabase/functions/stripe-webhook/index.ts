import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { box, button, FROM, greeting, list, p, shell, SITE } from "../_shared/emailKit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

const BASIC_PRICE_IDS = new Set(["price_1UnyyQRx6z0kwL9SZJnC7Y6p", "price_1UnyyRRx6z0kwL9SH1kmueK5"]);

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

const sendSubscriptionEmail = async (
  resend: Resend,
  email: string,
  type: 'cancelled' | 'renewed' | 'created',
  customerName?: string,
  plan: 'basic' | 'premium' = 'premium'
) => {
  const name = customerName || 'Cliente';
  
  const subjects = {
    cancelled: 'Sua assinatura foi cancelada',
    renewed: 'Sua assinatura foi renovada',
    created: plan === 'basic' ? 'Bem-vindo ao MaisCtrl Básico' : 'Bem-vindo ao MaisCtrl Premium',
  };

  const dash = button('Abrir meu painel', `${SITE}/dashboard`);
  const messages = {
    cancelled: shell({
      title: subjects.cancelled, preheader: 'Você ainda tem acesso até o fim do período atual.',
      content: `${greeting(name)}
        ${p('Sua assinatura do plano +Premium foi cancelada.')}
        ${box('info', 'O acesso continua', 'Você ainda usa os recursos premium até o fim do período atual.')}
        ${p('Se mudar de ideia, dá para assinar de novo a qualquer momento pelo painel.')}
        ${dash}`,
    }),
    renewed: shell({
      title: subjects.renewed, preheader: 'Sua assinatura Premium foi renovada.',
      content: `${greeting(name)}
        ${box('success', 'Assinatura renovada', 'Seu plano +Premium foi renovado com sucesso.')}
        ${p('Obrigado por continuar com o MaisCtrl.')}
        ${dash}`,
    }),
    created: plan === 'basic' ? shell({
      title: subjects.created, preheader: 'Seu plano +Básico está ativo.',
      content: `${greeting(name)}
        ${box('success', 'Plano +Básico ativo', 'Sua assinatura foi ativada com sucesso.')}
        ${p('Agora você tem acesso a:')}
        ${list(['Até 15 assinaturas', 'Calendário de vencimentos e alertas', 'Cartões e parcelas', 'Dívidas e empréstimos'])}
        ${dash}`,
    }) : shell({
      title: subjects.created, preheader: 'Seu plano +Premium está ativo.',
      content: `${greeting(name)}
        ${box('success', 'Plano +Premium ativo', 'Sua assinatura foi ativada com sucesso.')}
        ${p('Agora você tem acesso a:')}
        ${list(['Assinaturas ilimitadas', 'Relatórios detalhados', 'Análise financeira avançada', '+Share: divida assinaturas', '+Invest: carteira e cotações', 'Suporte prioritário'])}
        ${dash}`,
    }),
  };

  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: [email],
      subject: subjects[type],
      html: messages[type],
    });

    if (error) {
      logStep('Email send error', { error });
      return false;
    }
    
    logStep('Email sent successfully', { type, email });
    return true;
  } catch (err) {
    logStep('Email send exception', { error: err });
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
        const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
        
        if (customer.email) {
          await sendSubscriptionEmail(resend, customer.email, 'created', customer.name || undefined,
            (subscription.items?.data ?? []).some((i) => BASIC_PRICE_IDS.has(i.price?.id)) ? 'basic' : 'premium');
        }
        break;
      }
      
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customer = await stripe.customers.retrieve(subscription.customer as string) as Stripe.Customer;
        
        if (customer.email) {
          await sendSubscriptionEmail(resend, customer.email, 'cancelled', customer.name || undefined);
        }
        break;
      }
      
      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        // Only send renewal email for subscription invoices (not the first one)
        if (invoice.billing_reason === 'subscription_cycle' && invoice.customer) {
          const customer = await stripe.customers.retrieve(invoice.customer as string) as Stripe.Customer;
          
          if (customer.email) {
            await sendSubscriptionEmail(resend, customer.email, 'renewed', customer.name || undefined);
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
