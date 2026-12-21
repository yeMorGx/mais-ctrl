import { purchaseKey, stripUrl, type PurchaseInput } from "../../supabase/functions/_shared/purchase";
import { categorize } from "../../src/lib/statement";
import { registerPurchase } from "./api";
import { withViewedProduct } from "./product";
import { getToken, getViewed, isMuted, markAsked, mute, unmarkAsked, wasAsked } from "./storage";
import type { Detected, Edited } from "./types";

export type Ui = {
  ask(d: Detected, connected: boolean): Promise<{ action: "register" | "later" | "never"; edited: Edited }>;
};

export type FlowResult =
  | "registered" | "duplicate" | "later" | "never" | "muted" | "already-asked" | "needs-connect" | "error";

/** Decide o que fazer com uma compra detectada. Nada é enviado sem a pessoa escolher "register". */
export async function handleDetected(d: Detected, ui: Ui): Promise<FlowResult> {
  if (await isMuted(d.store_domain)) return "muted";
  const key = purchaseKey(d);
  if (await wasAsked(key)) return "already-asked";

  const connected = !!(await getToken());
  if (connected) await markAsked(key);

  const { action, edited } = await ui.ask(withViewedProduct(d, await getViewed()), connected);
  if (action === "later") { await markAsked(key); return "later"; }
  if (action === "never") { await mute(d.store_domain); return "never"; }
  if (!connected) return "needs-connect";

  const input: PurchaseInput = {
    // Campo a campo: só vai o que a política de privacidade diz.
    store: edited.store, store_domain: edited.store_domain, item: edited.item, amount: edited.amount,
    purchased_on: edited.purchased_on, kind: edited.kind, billing_cycle: edited.billing_cycle, order_id: edited.order_id,
    category: edited.category || categorize(`${edited.store} ${edited.item}`, -edited.amount),
    url: stripUrl(edited.url),
  };
  const res = await registerPurchase(input);
  if (res === "ok") return "registered";
  if (res === "duplicate") return "duplicate";
  // Não foi salva: pergunta de novo quando a pessoa voltar à página.
  await unmarkAsked(key);
  if (res === "revoked" || res === "no-token") return "needs-connect";
  return "error";
}
