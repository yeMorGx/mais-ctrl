import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { box, FROM, greeting, p, shell } from "../_shared/emailKit.ts";
import { pushAccess, sendPush } from "../_shared/push.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

// Normalize a phone number to E.164. If input already has '+', trust the
// country code present; otherwise default to Brazil (+55).
function toE164(raw: string): string {
  const trimmed = (raw || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.startsWith("55")) return `+${digits}`;
  return `+55${digits}`;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SEND-TEST-NOTIFICATION] ${step}${detailsStr}`);
};

interface TestNotificationRequest {
  channels: {
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
    push?: boolean;
  };
  email: string;
  phone_number: string;
  name: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    // Require authentication — test notifications must only run for the logged-in user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const authedEmail = (claimsData.claims as { email?: string }).email;

    const { channels, email, phone_number, name }: TestNotificationRequest = await req.json();

    // Only allow test notifications addressed to the caller's own email
    if (!authedEmail || email.toLowerCase() !== authedEmail.toLowerCase()) {
      return new Response(
        JSON.stringify({ error: "Test notifications must be sent to your own email" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    logStep("Request received", { channels, email, phone_number: phone_number ? "***" : null, name });

    const results: { channel: string; success: boolean; error?: string }[] = [];

    // Test Email
    if (channels.email && email) {
      try {
        const resendKey = Deno.env.get("RESEND_API_KEY");
        if (!resendKey) throw new Error("RESEND_API_KEY not configured");
        
        const resend = new Resend(resendKey);
        
        const { error } = await resend.emails.send({
          from: FROM,
          to: [email],
          subject: 'Teste de notificação',
          html: shell({
            title: "Teste de notificação",
            preheader: "Seu e-mail de lembretes está funcionando.",
            content: `${greeting(name)}
              ${box("success", "Teste feito com sucesso", "Suas notificações por e-mail estão configuradas corretamente.")}
              ${p("Os lembretes de pagamento vão chegar neste e-mail.")}`,
          }),
        });

        if (error) throw new Error(error.message);
        results.push({ channel: 'email', success: true });
        logStep("Email sent successfully");
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        results.push({ channel: 'email', success: false, error: errorMsg });
        logStep("Email failed", { error: errorMsg });
      }
    }

    // Test SMS
    if (channels.sms && phone_number) {
      try {
        const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
        const twilioAuth = Deno.env.get("TWILIO_AUTH_TOKEN");
        const twilioPhone = Deno.env.get("TWILIO_PHONE_NUMBER");

        if (!twilioSid || !twilioAuth || !twilioPhone) {
          throw new Error("Twilio não está configurado");
        }

        // Clean phone number
        const formattedPhone = toE164(phone_number);
        

        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
        const smsBody = `✅ +Ctrl: Teste de SMS bem-sucedido! Olá ${name}, suas notificações por SMS estão configuradas corretamente.`;

        const response = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${btoa(`${twilioSid}:${twilioAuth}`)}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            To: formattedPhone,
            From: twilioPhone,
            Body: smsBody,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const detail = errorData.message || errorData.detail || `HTTP ${response.status}`;
          const code = errorData.code ? ` (Twilio ${errorData.code})` : '';
          throw new Error(`${detail}${code}`);
        }

        results.push({ channel: 'sms', success: true });
        logStep("SMS sent successfully");
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        results.push({ channel: 'sms', success: false, error: errorMsg });
        logStep("SMS failed", { error: errorMsg });
      }
    }

    // Test WhatsApp
    if (channels.whatsapp && phone_number) {
      try {
        const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
        const twilioAuth = Deno.env.get("TWILIO_AUTH_TOKEN");
        const twilioPhone = Deno.env.get("TWILIO_PHONE_NUMBER");

        if (!twilioSid || !twilioAuth || !twilioPhone) {
          throw new Error("Twilio não está configurado");
        }

        // Clean phone number
        const formattedPhone = toE164(phone_number);
        

        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
        const whatsappBody = `✅ +Ctrl: Teste de WhatsApp bem-sucedido! Olá ${name}, suas notificações por WhatsApp estão configuradas corretamente.`;

        const response = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${btoa(`${twilioSid}:${twilioAuth}`)}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            To: `whatsapp:${formattedPhone}`,
            From: `whatsapp:${twilioPhone}`,
            Body: whatsappBody,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const detail = errorData.message || errorData.detail || `HTTP ${response.status}`;
          const code = errorData.code ? ` (Twilio ${errorData.code})` : '';
          const hint = errorData.code === 63007 || errorData.code === 63016
            ? ' — número não está no sandbox do WhatsApp. Envie "join <sandbox-code>" para o número do Twilio primeiro.'
            : '';
          throw new Error(`${detail}${code}${hint}`);
        }

        results.push({ channel: 'whatsapp', success: true });
        logStep("WhatsApp sent successfully");
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        results.push({ channel: 'whatsapp', success: false, error: errorMsg });
        logStep("WhatsApp failed", { error: errorMsg });
      }
    }

    // Teste no celular: só nos aparelhos da própria pessoa.
    if (channels.push) {
      const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
      const { data: devices } = await db.from("push_devices").select("token, lang").eq("user_id", claimsData.claims.sub);
      const access = devices?.length ? await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT")) : null;
      const { sent } = access ? await sendPush(access, devices!, {
        pt: { title: "Tudo certo por aqui", body: "Os avisos do MaisCtrl vão aparecer assim." },
        en: { title: "All set", body: "MaisCtrl alerts will show up like this." },
        path: "/conta/avisos", tag: "teste",
      }) : { sent: 0 };
      results.push({ channel: "push", success: sent > 0 });
    }

    logStep("All tests completed", { results });

    return new Response(
      JSON.stringify({ success: true, results }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
