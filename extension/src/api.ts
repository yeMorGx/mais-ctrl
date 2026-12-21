import type { PurchaseInput } from "../../supabase/functions/_shared/purchase";
import { clearToken, getToken } from "./storage";

export const REGISTER_URL = "https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/extension-register";

export type RegisterResult = "ok" | "duplicate" | "no-token" | "revoked" | "error";

/** Envia a compra que a pessoa confirmou. Sem chave, nem faz a requisição. */
export async function registerPurchase(p: PurchaseInput): Promise<RegisterResult> {
  const token = await getToken();
  if (!token) return "no-token";
  try {
    const res = await fetch(REGISTER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(p),
    });
    if (res.status === 401) { await clearToken(); return "revoked"; }
    if (!res.ok) return "error";
    const body = (await res.json()) as { duplicate?: boolean };
    return body.duplicate ? "duplicate" : "ok";
  } catch {
    return "error";
  }
}
