import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { box, FROM, greeting, p, shell } from "../_shared/emailKit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    const refuse = (error: string) =>
      new Response(JSON.stringify({ error }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    if (!email || !code || !newPassword) return refuse("Email, código e nova senha são obrigatórios");
    if (newPassword.length < 8) return refuse("A senha precisa de pelo menos 8 caracteres");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Cada chamada gasta uma das 5 tentativas do código. Só devolve a pessoa quando ele confere.
    const { data: userId, error: checkError } = await supabase.rpc("check_reset_code", { _email: email, _code: code });
    if (checkError) throw checkError;
    if (!userId) return refuse("Código inválido ou expirado");

    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle();

    // Update password
    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, { password: newPassword });

    if (updateError) {
      console.error("Error updating password:", updateError);
      throw updateError;
    }

    // Mark code as used
    const { error: usedError } = await supabase
      .from("password_reset_codes")
      .update({ used: true })
      .eq("email", email);
    if (usedError) console.error("Error marking code as used:", usedError);

    // Send password changed notification
    try {
      const resendKey = Deno.env.get("RESEND_API_KEY");
      if (resendKey) {
        const resend = new Resend(resendKey);
        await resend.emails.send({
          from: FROM,
          to: [email],
          subject: 'Sua senha foi alterada',
          html: shell({
            title: "Sua senha foi alterada",
            preheader: "A senha da sua conta MaisCtrl acabou de ser alterada.",
            content: `${greeting(profile?.full_name || "Cliente")}
              ${p("A senha da sua conta foi alterada com sucesso. A nova senha já está valendo.")}
              ${box("danger", "Não foi você?", "Se você não fez essa alteração, entre em contato com o suporte agora.")}`,
          }),
        });
        console.log("Password change notification sent");
      }
    } catch (notifError) {
      console.error("Failed to send password change notification:", notifError);
    }

    console.log("Password reset successfully");

    return new Response(
      JSON.stringify({ message: "Senha redefinida com sucesso" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in verify-reset-code:", error);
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
