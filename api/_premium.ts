// Compartilhado pelas funções do link de +Premium (prévia no WhatsApp e imagem).
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://odiyieecbvospaqmbyjf.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

export type PremiumLinkInfo = { status: string; days?: number };

export const cleanCode = (raw: string | null) => {
  const c = (raw ?? "").trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(c) ? c : null;
};

export async function loadPremiumLink(code: string | null): Promise<PremiumLinkInfo | null> {
  const c = cleanCode(code);
  if (!c || !SUPABASE_KEY) return null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_premium_link`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: c }),
    });
    if (!r.ok) return null;
    return (await r.json()) as PremiumLinkInfo | null;
  } catch {
    return null;
  }
}

export const daysLabel = (days: number) => {
  if (days % 365 === 0) { const y = days / 365; return `${y} ${y === 1 ? "ano" : "anos"}`; }
  if (days % 30 === 0 && days >= 30) { const m = days / 30; return `${m} ${m === 1 ? "mês" : "meses"}`; }
  return `${days} ${days === 1 ? "dia" : "dias"}`;
};
