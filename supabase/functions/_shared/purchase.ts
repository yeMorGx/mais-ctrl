// Compra registrada pela +Ctrl Extension: validação e hash. Sem APIs do Deno, para rodar também nos testes (Node).

export const ALLOWED_DOMAINS = [
  "mercadolivre.com.br",
  "amazon.com.br",
  "shopee.com.br",
  "netflix.com",
  "spotify.com",
] as const;

export type PurchaseInput = {
  store: string;
  store_domain: string;
  item: string;
  amount: number;
  purchased_on: string; // AAAA-MM-DD
  kind: "purchase" | "subscription";
  billing_cycle: "monthly" | "yearly" | null;
  category: string;
  url: string | null;
  order_id: string | null;
};

const MAX_AMOUNT = 1_000_000;

/** Endereço sem parâmetros nem fragmento (podem conter tokens). Só http(s). */
export function stripUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return `${u.protocol}//${u.host}${u.pathname}`;
  } catch {
    return null;
  }
}

const clean = (v: unknown, max: number) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);

/** AAAA-MM-DD de um dia que existe (31 de fevereiro não passa). */
const validDay = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const domainAllowed = (host: string) => {
  const h = host.toLowerCase();
  return ALLOWED_DOMAINS.some((d) => h === d || h.endsWith("." + d));
};

export function validatePurchase(raw: unknown): { ok: true; value: PurchaseInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "corpo inválido" };
  const r = raw as Record<string, unknown>;

  const amount = r.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return { ok: false, error: "valor inválido" };
  const store_domain = typeof r.store_domain === "string" ? r.store_domain.trim().toLowerCase() : "";
  if (!domainAllowed(store_domain)) return { ok: false, error: "loja não permitida" };
  const purchased_on = typeof r.purchased_on === "string" ? r.purchased_on : "";
  if (!validDay(purchased_on)) return { ok: false, error: "data inválida" };
  if (r.kind !== "purchase" && r.kind !== "subscription") return { ok: false, error: "tipo inválido" };
  const cycle = r.billing_cycle ?? null;
  if (cycle !== null && cycle !== "monthly" && cycle !== "yearly") return { ok: false, error: "ciclo inválido" };
  const item = clean(r.item, 200);
  const store = clean(r.store, 60);
  if (!item || !store) return { ok: false, error: "loja e item são obrigatórios" };

  return {
    ok: true,
    value: {
      store,
      store_domain,
      item,
      amount: Math.round(amount * 100) / 100,
      purchased_on,
      kind: r.kind,
      billing_cycle: cycle as PurchaseInput["billing_cycle"],
      category: clean(r.category, 40) || "Outros",
      url: typeof r.url === "string" ? stripUrl(r.url) : null,
      order_id: r.order_id == null ? null : clean(r.order_id, 80) || null,
    },
  };
}

type KeyParts = Pick<PurchaseInput, "store_domain" | "order_id" | "item" | "amount" | "purchased_on">;

/** Chave que identifica a compra. Com número do pedido, só domínio + pedido contam. */
export const purchaseKey = (p: KeyParts) =>
  p.order_id
    ? `${p.store_domain}|order|${p.order_id}`
    : `${p.store_domain}|${p.item.toLowerCase()}|${p.amount.toFixed(2)}|${p.purchased_on}`;

/** Hash da chave da compra, para não registrar duas vezes. */
export async function purchaseHash(p: KeyParts): Promise<string> {
  const key = purchaseKey(p);
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
