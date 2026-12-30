import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { box, facts, greeting, p, shell } from "../_shared/emailKit.ts";
import { supportInput } from "../_shared/emailGuard.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Quem abusa do formulário para aqui: por e-mail e no total, por hora.
const PER_EMAIL = 3;
const PER_HOUR = 40;

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const getAdminEmailTemplate = (rawName: string, rawEmail: string, rawSubject: string, rawMessage: string) => {
  const message = escapeHtml(rawMessage).replace(/\n/g, '<br>');
  const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  return shell({
    title: 'Nova mensagem de suporte',
    preheader: `${rawName}: ${rawSubject}`,
    content: `
      <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:700;color:#141414;">Nova mensagem de suporte</h1>
      ${facts([['Nome', escapeHtml(rawName)], ['E-mail', escapeHtml(rawEmail)], ['Assunto', escapeHtml(rawSubject)]])}
      <div style="margin:0 0 18px 0;padding:16px 18px;border-radius:12px;background:#F1F1EE;font-size:15px;line-height:1.65;color:#3F3F3D;">${message}</div>
      ${box('success', 'Para responder', 'Basta responder a este e-mail. A resposta vai direto para quem escreveu.')}`,
    footer: `MaisCtrl Suporte. Recebido em ${when}.`,
  });
};

// Sem nome nem assunto: quem preenche o formulário pode ter posto o e-mail de outra pessoa.
const getConfirmationEmailTemplate = () => shell({
  title: 'Recebemos sua mensagem',
  preheader: 'Sua mensagem chegou ao suporte do MaisCtrl.',
  content: `${greeting("tudo bem?")}
    ${p('Recebemos a sua mensagem e vamos responder o mais rápido possível, neste mesmo e-mail.')}
    ${p('Não precisa enviar de novo. Se quiser acrescentar algo, responda a este e-mail.', { muted: true })}`,
  footer: 'Você recebeu este e-mail porque enviou uma mensagem para o suporte do MaisCtrl.',
});

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const refuse = (status: number, error: string) =>
      new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json", ...corsHeaders } });
    const input = supportInput(await req.json().catch(() => null));
    if (!input) return refuse(400, "Confira o nome, o e-mail, o assunto e a mensagem.");
    const { name, email, subject, message } = input;

    // Store in database
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const recent = () => supabase.from('support_contacts').select('id', { count: 'exact', head: true }).gte('created_at', hourAgo);
    const [mine, all] = await Promise.all([recent().eq('email', email), recent()]);
    if (mine.error || all.error) throw mine.error ?? all.error;
    if ((mine.count ?? 0) >= PER_EMAIL || (all.count ?? 0) >= PER_HOUR) return refuse(429, "Muitas mensagens em pouco tempo. Tente de novo mais tarde.");

    const { error: dbError } = await supabase
      .from('support_contacts')
      .insert({
        name,
        email,
        subject,
        message,
        status: 'pending'
      });

    if (dbError) {
      console.error("Error saving to database:", dbError);
      throw dbError;
    }

    // Send email to admin
    await resend.emails.send({
      from: "MaisCtrl Suporte <suporte@maisctrl.com>",
      to: ["maisctrlsuporte@gmail.com"],
      replyTo: email,
      subject: `[Suporte] ${subject}`,
      html: getAdminEmailTemplate(name, email, subject, message),
    });

    // Send confirmation email to user
    await resend.emails.send({
      from: "MaisCtrl Suporte <suporte@maisctrl.com>",
      to: [email],
      subject: "Recebemos sua mensagem",
      html: getConfirmationEmailTemplate(),
    });

    console.log("Emails sent successfully");

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: unknown) {
    console.error("Error in send-support-email function:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
