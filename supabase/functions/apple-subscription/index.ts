import "npm:reflect-metadata@0.2.2";
import * as x509 from "npm:@peculiar/x509@1.14.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { readNotification, readTransaction, verifyAppleJws, type AppleTx } from "../_shared/appleSubscription.ts";

// Dois usos no mesmo endereço:
// 1. o app manda { transaction } logo depois da compra (com a sessão da pessoa);
// 2. a Apple manda { signedPayload } quando renova, cancela, vence ou devolve o dinheiro (sem sessão).
// Nos dois, só vale o que a Apple assinou. Por isso verify_jwt fica desligado e a sessão é conferida aqui.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const check = (jws: string) => verifyAppleJws(jws, x509);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const raw = await req.text();
  if (raw.length > 100_000) return json({ error: "too_large" }, 413);
  let body: { transaction?: unknown; signedPayload?: unknown };
  try { body = JSON.parse(raw); } catch { return json({ error: "invalid" }, 400); }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const apply = async (tx: AppleTx, user: string | null): Promise<string> => {
    const { data, error } = await db.rpc("apply_apple_subscription", {
      _user: user, _token: tx.token, _original: tx.original, _product: tx.product, _plan: tx.plan, _trial: tx.trial, _environment: tx.environment,
      _auto_renew: tx.autoRenew, _started_at: tx.startedAt, _expires_at: tx.expiresAt, _revoked_at: tx.revokedAt, _signed_at: tx.signedAt,
    });
    if (error) throw new Error(error.message);
    return data as string;
  };

  try {
    if (typeof body.signedPayload === "string") {
      let note: Awaited<ReturnType<typeof readNotification>>;
      try { note = await readNotification(body.signedPayload, check); } catch (e) { console.log("[APPLE] aviso recusado", String(e)); return json({ error: "invalid" }, 400); }
      const result = note.tx ? await apply(note.tx, null) : "nothing";
      console.log("[APPLE] aviso", note.type, result);
      return json({ ok: true });
    }
    if (typeof body.transaction === "string") {
      const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
      const { data: { user } } = await db.auth.getUser(token);
      if (!user) return json({ error: "unauthorized" }, 401);
      let tx: AppleTx;
      try { tx = readTransaction(await check(body.transaction)); } catch (e) { console.log("[APPLE] compra recusada", String(e)); return json({ error: "invalid" }, 400); }
      const result = await apply(tx, user.id);
      return result === "other_account" ? json({ error: result }, 409) : json({ ok: true, result });
    }
    return json({ error: "invalid" }, 400);
  } catch (e) {
    // 500: a Apple tenta de novo depois, e o app também.
    console.log("[APPLE] ERRO", e instanceof Error ? e.message : String(e));
    return json({ error: "server" }, 500);
  }
});
