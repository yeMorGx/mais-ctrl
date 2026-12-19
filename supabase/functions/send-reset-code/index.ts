import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { box, code as codeBox, p, shell } from "../_shared/emailKit.ts";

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
    const { email } = await req.json();

    if (!email) {
      throw new Error("Email is required");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user exists
    const { data: profiles } = await supabase
      .from("profiles")
      .select("email")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    if (!profiles) {
      // Don't reveal if email exists or not for security
      return new Response(
        JSON.stringify({ message: "Se o email existir, um código foi enviado" }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Generate 4-digit code
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    // Do not log the reset code — it would expose a credential in logs.

    // Store code in database (expires in 10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const { error: insertError } = await supabase
      .from("password_reset_codes")
      .insert({
        email: email.toLowerCase(),
        code,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      console.error("Error inserting code:", insertError);
      throw insertError;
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

    console.log("Email sent successfully to:", email);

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
