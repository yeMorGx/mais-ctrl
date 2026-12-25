import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

import { box, button, esc, FROM, p, shell } from "../_shared/emailKit.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface Body {
  email: string;
  link: string;
  couple_name?: string;
  sender_name?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { email, link, couple_name, sender_name } = (await req.json()) as Body;
    if (!email || !link) {
      return new Response(JSON.stringify({ error: "email e link são obrigatórios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY ausente" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const who = sender_name ? `<strong>${esc(sender_name)}</strong>` : "Alguém especial";
    const name = couple_name ? ` <em>${esc(couple_name)}</em>` : "";
    const safeLink = esc(link);

    const html = shell({
      title: "Convite para o Couple",
      preheader: "Aceite o convite para entrar no espaço do casal.",
      content: `
        <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.3;font-weight:700;color:#141414;">Você foi convidado(a) para o Couple</h1>
        ${p(`${who} está criando um espaço compartilhado${name} no MaisCtrl para organizar as finanças do casal: contas, sonhos, investimentos e patrimônio, tudo em um lugar.`)}
        ${p("Aceite o convite para entrar no espaço:")}
        ${button("Aceitar convite", link)}
        <p style="margin:0 0 16px 0;font-size:12px;line-height:1.6;color:#8A8A86;">Se o botão não funcionar, copie e cole este endereço no navegador:<br><a href="${safeLink}" style="color:#0E9F68;word-break:break-all;">${safeLink}</a></p>`,
      footer: "Se você não esperava este convite, pode ignorar este e-mail.",
    });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [email],
        subject: "Você foi convidado(a) para o Couple no MaisCtrl",
        html,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Resend error", data);
      return new Response(JSON.stringify({ error: data }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ ok: true, id: data.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
