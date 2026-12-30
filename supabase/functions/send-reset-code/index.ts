import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { box, code as codeBox, p, shell } from "../_shared/emailKit.ts";
import { isEmail } from "../_shared/emailGuard.ts";
import { newResetCode } from "../_shared/resetCode.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const getEmailTemplate = (code: string) => shell({
  title: "Código de verificação",
  preheader: "Use o código para redefinir a sua senha. Ele expira em 10 minutos.",
  content: `
    <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:700;color:#141414;">Redefinição de senha</h1>
    ${p("Você pediu para redefinir a sua senha. Digite este código no MaisCtrl para continuar:")}
    ${codeBox(code)}
    ${box("warning", "O código expira em 10 minutos", "Passado esse prazo, peça um novo código.")}
    ${p("Se você não pediu a redefinição, ignore este e-mail. Sua senha continua a mesma.", { muted: true })}`,
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!isEmail(email)) {
      return new Response(JSON.stringify({ error: "E-mail inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // O banco guarda o código, cancela os anteriores e conta os pedidos de cada e-mail.
    const code = newResetCode();
    const { data: result, error: createError } = await supabase.rpc("create_reset_code", { _email: email, _code: code });
    if (createError) throw createError;

    if (result === "limit") {
      return new Response(
        JSON.stringify({ error: "Muitos pedidos de código. Tente de novo mais tarde." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (result !== "ok") {
      // Mesma resposta de quando existe, para não revelar quem tem conta.
      return new Response(
        JSON.stringify({ message: "Código enviado com sucesso" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send email with Resend
    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
    const { error: emailError } = await resend.emails.send({
      from: "MaisCtrl Segurança <noreply@maisctrl.com>",
      to: [email],
      subject: "Seu código para redefinir a senha",
      html: getEmailTemplate(code),
    });

    if (emailError) {
      console.error("Error sending email:", emailError);
      throw emailError;
    }

    console.log("Reset code email sent");

    return new Response(
      JSON.stringify({ message: "Código enviado com sucesso" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in send-reset-code:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
