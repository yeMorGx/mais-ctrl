// Compartilhado pelas funções do convite do +Share (prévia no WhatsApp e imagem).
import { getBrandLogoUrl } from "../src/lib/brandLogos.js";

export type InviteInfo = {
  status: string;
  name: string;
  total_value: number;
  frequency: string;
  split_mode?: string;
  inviter_name: string;
  partners_count: number;
};

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://odiyieecbvospaqmbyjf.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

export async function loadInvite(token: string | null): Promise<InviteInfo | null> {
  if (!token || !SUPABASE_KEY) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_share_invite`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: token }),
    });
    if (!r.ok) return null;
    return (await r.json()) as InviteInfo | null;
  } catch {
    return null;
  }
}

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Parte de quem entra: total ÷ (participantes + 1), o mesmo valor para todos, arredondado para cima como no banco. */
export const shareOf = (i: InviteInfo) =>
  Math.ceil(Math.round(Number(i.total_value) * 100) / (Number(i.partners_count) + 1)) / 100;

export const perLabel = (f: string) => (f === "yearly" || f === "annual" ? "por ano" : "por mês");

/** Logo da assinatura como URL absoluta (ícone local do app ou Simple Icons). */
export const logoUrl = (name: string, origin: string) => {
  const u = getBrandLogoUrl(name);
  if (!u) return null;
  return u.startsWith("http") ? u : `${origin}${u}`;
};
