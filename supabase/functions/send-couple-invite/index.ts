import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

import { button, esc, FROM, p, shell, SITE } from "../_shared/emailKit.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const PER_DAY = 10;

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return reply(401, { error: "Entre na sua conta para convidar" });

    const body = await req.json().catch(() => null);
    const invited = typeof body?.link === "string" ? body.link.match(/[?&]couple_token=([^&#]+)/)?.[1] : null;
    if (!invited) return reply(400, { error: "Convite inválido" });

    // Do navegador vem só qual é o convite. E-mail, link e nomes saem do banco.
    const { data: invite, error: inviteError } = await db.from("couple_invites")
      .select("token, invitee_email, couples!inner(couple_name, owner_id)")
      .eq("token", invited).eq("sender_id", user.id).eq("status", "pending").eq("couples.owner_id", user.id).maybeSingle();
    if (inviteError) throw new Error(inviteError.message);
    if (!invite) return reply(404, { error: "Convite não encontrado" });

    const { count, error: countError } = await db.from("email_sends").select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("kind", "couple_invite").gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
    if (countError) throw new Error(countError.message);
    if ((count ?? 0) >= PER_DAY) return reply(429, { error: "Muitos convites hoje. Compartilhe o link com seu par." });

    const { data: me } = await db.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    const email = invite.invitee_email as string;
    const link = `${SITE}/mais2?couple_token=${encodeURIComponent(invite.token)}`;
    const couple_name = (invite.couples as unknown as { couple_name: string | null }).couple_name;
    const sender_name = me?.full_name || user.email;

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

    const { error: logError } = await db.from("email_sends").insert({ user_id: user.id, kind: "couple_invite" });
    if (logError) throw new Error(logError.message);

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
