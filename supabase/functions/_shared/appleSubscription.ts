// Assinatura comprada na App Store: confere a assinatura da Apple e lê o que importa. Sem APIs do Deno, para rodar também nos testes (Node).

export const APPLE_BUNDLE = "com.maisctrl.app";
/** SHA-256 do certificado Apple Root CA - G3 (https://www.apple.com/certificateauthority/AppleRootCA-G3.cer). */
export const APPLE_ROOT = "63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179";
/** Os mesmos códigos cadastrados no App Store Connect e usados no app (lib/planos.ts). */
export const PLAN_OF_PRODUCT: Record<string, "basic" | "premium"> = {
  "com.maisctrl.app.premium.anual": "premium",
  "com.maisctrl.app.premium.mensal": "premium",
  "com.maisctrl.app.basico.anual": "basic",
  "com.maisctrl.app.basico.mensal": "basic",
};
/** Marcas que a Apple põe no certificado da App Store e no que assina ele. */
const LEAF_OID = "1.2.840.113635.100.6.11.1", MIDDLE_OID = "1.2.840.113635.100.6.2.1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Cert = {
  rawData: ArrayBuffer; notBefore: Date; notAfter: Date;
  publicKey: { export: (alg: EcKeyImportParams, usages: KeyUsage[]) => Promise<CryptoKey> };
  verify: (p: { publicKey: CryptoKey; signatureOnly: boolean }) => Promise<boolean>;
  getExtension: (oid: string) => unknown;
};
/** A parte usada de @peculiar/x509. Vem de fora porque o servidor e os testes importam de lugares diferentes. */
export type X509 = { X509Certificate: new (raw: string) => unknown };
type Json = Record<string, unknown>;

const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const json = (part: string): Json => JSON.parse(new TextDecoder().decode(bytes(part)));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Devolve o conteúdo só se a cadeia termina na raiz da Apple e a assinatura confere. */
export const verifyAppleJws = async (jws: string, x509: X509, root = APPLE_ROOT): Promise<Json> => {
  const parts = String(jws).split(".");
  if (parts.length !== 3) throw new Error("Formato inválido");
  const head = json(parts[0]), x5c = head.x5c;
  if (head.alg !== "ES256" || !Array.isArray(x5c) || x5c.length !== 3 || !x5c.every((c) => typeof c === "string")) throw new Error("Cabeçalho inválido");
  const [leaf, middle, top] = x5c.map((c) => new x509.X509Certificate(c) as Cert);
  if (hex(await crypto.subtle.digest("SHA-256", top.rawData)) !== root) throw new Error("A raiz não é da Apple");
  const now = Date.now();
  if ([leaf, middle, top].some((c) => c.notBefore.getTime() > now || c.notAfter.getTime() < now)) throw new Error("Certificado fora da validade");
  if (!leaf.getExtension(LEAF_OID) || !middle.getExtension(MIDDLE_OID)) throw new Error("Certificado de outro uso");
  // A raiz e o intermediário da Apple são P-384; o da ponta é P-256.
  const keyOf = async (c: Cert) => {
    for (const namedCurve of ["P-384", "P-256"]) { try { return await c.publicKey.export({ name: "ECDSA", namedCurve }, ["verify"]); } catch { /* outra curva */ } }
    throw new Error("Chave desconhecida");
  };
  if (!(await middle.verify({ publicKey: await keyOf(top), signatureOnly: true })) || !(await leaf.verify({ publicKey: await keyOf(middle), signatureOnly: true }))) throw new Error("A cadeia não confere");
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await keyOf(leaf), bytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error("A assinatura não confere");
  return json(parts[1]);
};

export type AppleTx = {
  original: string; product: string; plan: "basic" | "premium"; /** Conta que comprou, como o app mandou. */ token: string | null; trial: boolean; environment: string;
  /** null: a compra sozinha não diz; só o aviso da Apple. */ autoRenew: boolean | null;
  /** Esta cobrança: número, preço em milésimos e moeda. null se a Apple não mandou. */ paid: { id: string; milli: number; currency: string } | null;
  startedAt: string; expiresAt: string; revokedAt: string | null; signedAt: string;
};
const iso = (v: unknown) => { if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("Data inválida"); return new Date(v).toISOString(); };

export const readTransaction = (t: Json, renewal?: Json | null): AppleTx => {
  const product = String(t.productId ?? "");
  if (t.bundleId !== APPLE_BUNDLE) throw new Error("Compra de outro app");
  if (!Object.hasOwn(PLAN_OF_PRODUCT, product)) throw new Error("Produto desconhecido");
  // Sandbox vale: é onde a revisão da Apple e o TestFlight compram.
  if (t.environment !== "Production" && t.environment !== "Sandbox") throw new Error("Ambiente inválido");
  if (typeof t.originalTransactionId !== "string" || !t.originalTransactionId) throw new Error("Compra sem número");
  if (renewal && renewal.originalTransactionId !== t.originalTransactionId) throw new Error("A renovação é de outra compra");
  const ends = iso(t.expiresDate), grace = renewal?.gracePeriodExpiresDate ? iso(renewal.gracePeriodExpiresDate) : ends;
  const signed = [iso(t.signedDate), ...(renewal ? [iso(renewal.signedDate)] : [])].sort();
  return {
    original: t.originalTransactionId, product, plan: PLAN_OF_PRODUCT[product], token: typeof t.appAccountToken === "string" && UUID.test(t.appAccountToken) ? t.appAccountToken.toLowerCase() : null,
    trial: t.offerType === 1 && t.offerDiscountType === "FREE_TRIAL", environment: t.environment, autoRenew: renewal ? renewal.autoRenewStatus === 1 : null,
    paid: typeof t.transactionId === "string" && t.transactionId && Number.isSafeInteger(t.price) && typeof t.currency === "string" ? { id: t.transactionId, milli: t.price as number, currency: t.currency } : null,
    startedAt: iso(t.purchaseDate), expiresAt: grace > ends ? grace : ends, revokedAt: t.revocationDate ? iso(t.revocationDate) : null, signedAt: signed[signed.length - 1],
  };
};

/** Aviso que a Apple manda quando renova, cancela, vence ou devolve o dinheiro. */
export const readNotification = async (payload: string, check: (jws: string) => Promise<Json>): Promise<{ type: string; tx: AppleTx | null }> => {
  const n = await check(payload), data = (n.data ?? {}) as Json, type = String(n.notificationType ?? "");
  if (typeof data.signedTransactionInfo !== "string") return { type, tx: null };
  const renewal = typeof data.signedRenewalInfo === "string" ? await check(data.signedRenewalInfo) : null;
  return { type, tx: readTransaction(await check(data.signedTransactionInfo), renewal) };
};
