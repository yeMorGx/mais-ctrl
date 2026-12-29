import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { partnerPush, pushAccess, sendPush } from "../_shared/push.ts";

// Avisa o par no celular: a pessoa ligou a localização, ou criou uma conta dos dois.
// O texto sai do banco, nunca de quem chama. Cada coisa avisa uma vez.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
    if (!user) return reply({ error: "Unauthorized" }, 401);
    const { what, id } = await req.json().catch(() => ({}));
    if (what !== "where" && what !== "bill") return reply({ error: "Pedido inválido" }, 400);

    const { data: couple } = await db.from("couples").select("id, owner_id, partner_id").eq("status", "active").or(`owner_id.eq.${user.id},partner_id.eq.${user.id}`).limit(1).maybeSingle();
    const other = couple && (couple.owner_id === user.id ? couple.partner_id : couple.owner_id);
    if (!other) return reply({ sent: 0 });
    const { data: prefs } = await db.from("user_notification_preferences").select("push_couple").eq("user_id", other).maybeSingle();
    if (prefs?.push_couple === false) return reply({ sent: 0 });

    let key: string, bill: { name: string; amount: number } | null = null;
    if (what === "where") {
      const { data: on } = await db.from("couple_where").select("user_id").eq("couple_id", couple.id);
      // Só é um pedido enquanto o par não ligou.
      if (!on?.some((r) => r.user_id === user.id) || on.some((r) => r.user_id === other)) return reply({ sent: 0 });
      key = `where:${user.id}:${new Date().toISOString().slice(0, 10)}`;
    } else {
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: "Pedido inválido" }, 400);
      const { data } = await db.from("couple_bills").select("name, amount, created_at").eq("id", id).eq("couple_id", couple.id).eq("created_by", user.id).maybeSingle();
      if (!data || Date.now() - Date.parse(data.created_at) > 10 * 60_000) return reply({ sent: 0 });
      bill = data; key = `bill:${id}`;
    }
    const { data: devices } = await db.from("push_devices").select("token, lang").eq("user_id", other);
    if (!devices?.length) return reply({ sent: 0 });
    const access = await pushAccess(Deno.env.get("FIREBASE_SERVICE_ACCOUNT"));
    if (!access) return reply({ sent: 0 });
    const { error: repeated } = await db.from("push_sent").insert({ key, user_id: user.id });
    if (repeated) return reply({ sent: 0 });

    const { data: me } = await db.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    const name = (me?.full_name ?? "").trim().split(/\s+/)[0] || "Seu par";
    const { sent, gone } = await sendPush(access, devices, partnerPush(what, name, bill?.name, Number(bill?.amount ?? 0)));
    if (gone.length) await db.from("push_devices").delete().in("token", gone);
    return reply({ sent });
  } catch (e) {
    console.error("[COUPLE-PUSH]", e instanceof Error ? e.message : String(e));
    return reply({ error: "Não deu para avisar" }, 500);
  }
});
