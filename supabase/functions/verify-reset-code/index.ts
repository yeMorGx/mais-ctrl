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
    const { email, code, newPassword } = await req.json();

    if (!email || !code || !newPassword) {
      throw new Error("Email, código e nova senha são obrigatórios");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find valid code
    const { data: resetCode, error: findError } = await supabase
      .from("password_reset_codes")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("code", code)
      .eq("used", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (findError) {
      console.error("Error finding code:", findError);
      throw findError;
    }

    if (!resetCode) {
      return new Response(
        JSON.stringify({ error: "Código inválido ou expirado" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get user by email
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("email", email.toLowerCase())
      .single();

    if (!profile) {
      throw new Error("Usuário não encontrado");
    }

    // Update password
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      profile.id,
      { password: newPassword }
    );

    if (updateError) {
      console.error("Error updating password:", updateError);
      throw updateError;
    }

    // Mark code as used
    await supabase
      .from("password_reset_codes")
      .update({ used: true })
      .eq("id", resetCode.id);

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
            content: `${greeting(profile.full_name || "Cliente")}
              ${p("A senha da sua conta foi alterada com sucesso. A nova senha já está valendo.")}
              ${box("danger", "Não foi você?", "Se você não fez essa alteração, entre em contato com o suporte agora.")}`,
          }),
        });
        console.log("Password change notification sent to:", email);
      }
    } catch (notifError) {
      console.error("Failed to send password change notification:", notifError);
    }

    console.log("Password reset successfully for:", email);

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
