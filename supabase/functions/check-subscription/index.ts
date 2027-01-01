import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { stripePeriod } from "../_shared/stripePeriod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Preços do plano +Essential no Stripe (produto prod_VpeGRTuuh7m2r1). Qualquer outro preço pago é +Premium.
const BASIC_PRICE_IDS = new Set([
  "price_1UtEFJRx6z0kwL9SlfXK8dyX", // mensal R$ 16,90
  "price_1UtEFJRx6z0kwL9SGBzRI0v7", // anual R$ 149,90
  "price_1UnyyQRx6z0kwL9SZJnC7Y6p", // mensal antigo R$ 12,90
  "price_1UnyyRRx6z0kwL9SH1kmueK5", // anual antigo R$ 99,90
]);
const planOfSubscription = (sub: any): 'basic' | 'premium' =>
  (sub?.items?.data ?? []).some((i: any) => BASIC_PRICE_IDS.has(i?.price?.id)) ? 'basic' : 'premium';

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    {
      global: {
        headers: { Authorization: req.headers.get('Authorization')! },
      },
    }
  );

  // O plano só é gravado com a chave de serviço: a regra do banco não deixa a pessoa mudar o próprio plano.
  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      logStep("No authorization header provided");
      return new Response(JSON.stringify({ error: "Unauthorized", subscribed: false, plan: 'free' }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !userData.user) {
      logStep("Authentication failed", { error: userError?.message });
      return new Response(JSON.stringify({ error: "Session expired or invalid", subscribed: false, plan: 'free' }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    
    const user = userData.user;
    if (!user?.email) {
      logStep("User has no email");
      return new Response(JSON.stringify({ error: "User not authenticated", subscribed: false, plan: 'free' }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    
    logStep("User authenticated", { userId: user.id });

    // Permanent (lifetime) access granted by admin must never be overwritten by Stripe sync
    const { data: currentSub } = await supabaseClient
      .from('user_subscriptions')
      .select('plan, status, current_period_end, stripe_subscription_id')
      .eq('user_id', user.id)
      .maybeSingle();

    // +Premium granted manually by an admin (no Stripe subscription behind it) is also preserved.
    // This covers both full premium grants and admin-configured trials (status = 'trialing').
    const adminGrantedPremium =
      (currentSub?.plan === 'premium' || currentSub?.plan === 'basic') &&
      (currentSub?.status === 'active' || currentSub?.status === 'trialing') &&
      !currentSub?.stripe_subscription_id &&
      (!currentSub?.current_period_end || new Date(currentSub.current_period_end) > new Date());


    if (currentSub?.plan === 'lifetime' && currentSub?.status === 'active') {
      logStep("Lifetime plan detected, skipping Stripe sync");
      return new Response(JSON.stringify({
        subscribed: true,
        plan: 'lifetime',
        lifetime: true,
        subscription_end: null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Comprado na App Store: quem renova, cancela e encerra é a função apple-subscription.
    const { data: apple } = await admin.from('apple_subscriptions').select('plan, auto_renew, is_trial, expires_at')
      .eq('user_id', user.id).is('revoked_at', null).gt('expires_at', new Date().toISOString()).limit(1).maybeSingle();
    if (apple) {
      return new Response(JSON.stringify({
        subscribed: true, plan: apple.plan, status: apple.auto_renew ? 'active' : 'canceled', subscription_end: apple.expires_at,
        is_trialing: apple.is_trial, is_canceled: !apple.auto_renew, trial_end: apple.is_trial ? apple.expires_at : null,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });

    
    if (customers.data.length === 0) {
      logStep("No customer found");

      if (adminGrantedPremium) {
        logStep("Admin-granted premium preserved (no Stripe customer)");
        return new Response(JSON.stringify({
          subscribed: true,
          plan: currentSub!.plan,
          subscription_end: currentSub?.current_period_end ?? null,
          is_trialing: currentSub?.status === 'trialing',
          trial_end: currentSub?.status === 'trialing' ? currentSub?.current_period_end ?? null : null,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      
      // Update user subscription to free
      await admin
        .from('user_subscriptions')
        .update({ 
          plan: 'free',
          status: 'active',
          stripe_customer_id: null,
          stripe_subscription_id: null
        })
        .eq('user_id', user.id)
        .neq('plan', 'lifetime');
      
      return new Response(JSON.stringify({ subscribed: false, plan: 'free' }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found customer", { customerId });

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 10,
    });

    // Check for active, trialing, or canceled (but still valid until period end) subscriptions
    const activeSubscription = subscriptions.data.find(
      (sub: any) => sub.status === 'active' || sub.status === 'trialing'
    );
    
    // Check for recently canceled subscriptions that might still have access
    const canceledSubscription = subscriptions.data.find(
      (sub: any) => sub.status === 'canceled' && 
        (stripePeriod(sub).end ?? 0) * 1000 > Date.now()
    );

    // Prioritize active over canceled
    const subscription = activeSubscription || canceledSubscription;

    if (!subscription) {
      logStep("No active, trialing, or valid canceled subscription");

      if (adminGrantedPremium) {
        logStep("Admin-granted premium preserved (no Stripe subscription)");
        return new Response(JSON.stringify({
          subscribed: true,
          plan: currentSub!.plan,
          subscription_end: currentSub?.current_period_end ?? null,
          is_trialing: currentSub?.status === 'trialing',
          trial_end: currentSub?.status === 'trialing' ? currentSub?.current_period_end ?? null : null,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      
      await admin
        .from('user_subscriptions')
        .update({ 
          plan: 'free',
          status: 'active',
          stripe_customer_id: customerId,
          stripe_subscription_id: null,
          current_period_start: null,
          current_period_end: null
        })
        .eq('user_id', user.id);
      
      return new Response(JSON.stringify({ 
        subscribed: false, 
        plan: 'free' 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isTrialing = subscription.status === 'trialing';
    const isCanceled = subscription.status === 'canceled' || subscription.cancel_at_period_end === true;
    
    // Handle subscription dates
    let subscriptionEnd: string;
    let periodStart: string;
    
    if (isTrialing && subscription.trial_end) {
      subscriptionEnd = new Date(subscription.trial_end * 1000).toISOString();
      periodStart = new Date(subscription.created * 1000).toISOString();
    } else {
      const period = stripePeriod(subscription);
      if (!period.start || !period.end) throw new Error("Stripe subscription without billing period");
      subscriptionEnd = new Date(period.end * 1000).toISOString();
      periodStart = new Date(period.start * 1000).toISOString();
    }
    
    // Determine the status to save
    const dbStatus = isCanceled ? 'canceled' : 'active';
    
    logStep("Processing subscription", { 
      id: subscription.id, 
      status: subscription.status,
      cancel_at_period_end: subscription.cancel_at_period_end,
      isTrialing,
      isCanceled,
      dbStatus,
      period_end: subscriptionEnd,
      period_start: periodStart
    });

    // Read previous plan to detect transition free -> premium
    const { data: prevSub } = await supabaseClient
      .from('user_subscriptions')
      .select('plan, status')
      .eq('user_id', user.id)
      .maybeSingle();
    const subPlan = planOfSubscription(subscription);
    const wasPremium = prevSub?.plan === subPlan && prevSub?.status === 'active';

    // Update user subscription status
    const { error: updateError } = await admin
      .from('user_subscriptions')
      .update({
        plan: subPlan,
        status: dbStatus,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscription.id,
        current_period_start: periodStart,
        current_period_end: subscriptionEnd
      })
      .eq('user_id', user.id);
      
    if (updateError) {
      logStep("ERROR updating subscription", { error: updateError });
      throw new Error(`Failed to update subscription: ${updateError.message}`);
    }
    
    logStep("Subscription updated successfully", { plan: subPlan, status: dbStatus });

    // First-time premium activation → send confirmation email (best effort)
    const justActivated = !wasPremium && dbStatus === 'active';
    if (justActivated) {
      try {
        const { data: profile } = await supabaseClient
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .maybeSingle();
        const notifType = isTrialing ? 'trial_started' : 'subscription_created';
        await supabaseClient.functions.invoke('send-notification', {
          body: {
            type: notifType,
            email: user.email,
            data: {
              name: profile?.full_name || user.email?.split('@')[0] || 'Cliente',
              plan: subPlan === 'basic' ? '+Essential' : '+Premium',
              subscription_end: subscriptionEnd,
            },
          },
        });
        logStep("Activation email queued", { type: notifType });
      } catch (e) {
        logStep("Activation email failed (non-fatal)", { error: String(e) });
      }
    }


    return new Response(JSON.stringify({
      subscribed: true,
      plan: subPlan,
      status: dbStatus,
      subscription_end: subscriptionEnd,
      is_trialing: isTrialing,
      is_canceled: isCanceled,
      just_activated: justActivated,
      trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});