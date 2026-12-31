import "reflect-metadata";
import * as x509 from "@peculiar/x509";
import { beforeAll, describe, expect, it } from "vitest";
import { APPLE_BUNDLE, PLAN_OF_PRODUCT, readNotification, readTransaction, verifyAppleJws } from "./appleSubscription";

const EC = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" } as const;
const NOW = Date.parse("2026-12-30T12:00:00Z");
const b64u = (b: ArrayBuffer | Uint8Array | string) => Buffer.from(b as never).toString("base64url");
const oid = (id: string) => new x509.Extension(id, false, new Uint8Array([5, 0]));
const keys = () => crypto.subtle.generateKey(EC, true, ["sign", "verify"]) as Promise<CryptoKeyPair>;

type Chain = { x5c: string[]; key: CryptoKey; root: string };
/** Cadeia de mentira, no formato da Apple. `leafOid` e `ends` servem para quebrar uma regra por vez. */
const chain = async (leafOid = "1.2.840.113635.100.6.11.1", ends = new Date("2030-01-01")): Promise<Chain> => {
  x509.cryptoProvider.set(crypto);
  const [r, i, l] = [await keys(), await keys(), await keys()], notBefore = new Date("2020-01-01");
  const root = await x509.X509CertificateGenerator.createSelfSigned({ serialNumber: "01", name: "CN=Raiz", notBefore, notAfter: new Date("2040-01-01"), keys: r, signingAlgorithm: EC, extensions: [new x509.BasicConstraintsExtension(true, 2, true)] });
  const mid = await x509.X509CertificateGenerator.create({ serialNumber: "02", subject: "CN=Meio", issuer: "CN=Raiz", notBefore, notAfter: new Date("2040-01-01"), publicKey: i.publicKey, signingKey: r.privateKey, signingAlgorithm: EC, extensions: [new x509.BasicConstraintsExtension(true, 0, true), oid("1.2.840.113635.100.6.2.1")] });
  const leaf = await x509.X509CertificateGenerator.create({ serialNumber: "03", subject: "CN=Folha", issuer: "CN=Meio", notBefore, notAfter: ends, publicKey: l.publicKey, signingKey: i.privateKey, signingAlgorithm: EC, extensions: [oid(leafOid)] });
  return { x5c: [leaf, mid, root].map((c) => c.toString("base64").replace(/\s/g, "")), key: l.privateKey, root: Buffer.from(await crypto.subtle.digest("SHA-256", root.rawData)).toString("hex") };
};
const sign = async (c: Chain, payload: unknown, header: Record<string, unknown> = {}) => {
  const head = `${b64u(JSON.stringify({ alg: "ES256", x5c: c.x5c, ...header }))}.${b64u(JSON.stringify(payload))}`;
  return `${head}.${b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, c.key, Buffer.from(head)))}`;
};
const USER = "6b0a2c1e-3f3b-4a57-9d0e-0c1b2a3d4e5f";
const tx = (p: Record<string, unknown> = {}) => ({
  bundleId: APPLE_BUNDLE, productId: "com.maisctrl.app.premium.anual", type: "Auto-Renewable Subscription", originalTransactionId: "100", transactionId: "100", environment: "Production", appAccountToken: USER,
  purchaseDate: NOW, expiresDate: NOW + 30 * 864e5, signedDate: NOW, offerType: 1, offerDiscountType: "FREE_TRIAL", ...p,
});

describe("assinatura da Apple", () => {
  let c: Chain;
  beforeAll(async () => { c = await chain(); });
  const check = (jws: string, root = c.root) => verifyAppleJws(jws, x509, root);

  it("aceita o que a cadeia assinou", async () => { expect(await check(await sign(c, tx()))).toMatchObject({ originalTransactionId: "100" }); });
  it("recusa conteúdo trocado depois da assinatura", async () => {
    const [h, , s] = (await sign(c, tx())).split(".");
    await expect(check(`${h}.${b64u(JSON.stringify(tx({ expiresDate: NOW * 2 })))}.${s}`)).rejects.toThrow();
  });
  it("recusa outra raiz, mesmo com a cadeia certa", async () => {
    const other = await chain();
    await expect(check(await sign(other, tx()))).rejects.toThrow("raiz");
  });
  it("recusa raiz verdadeira colada numa cadeia de outra pessoa", async () => {
    const other = await chain();
    await expect(check(await sign({ ...other, x5c: [other.x5c[0], other.x5c[1], c.x5c[2]] }, tx()))).rejects.toThrow();
    await expect(check(await sign({ ...other, x5c: [other.x5c[0], c.x5c[1], c.x5c[2]] }, tx()))).rejects.toThrow();
  });
  it("recusa certificado que não é o da App Store e certificado vencido", async () => {
    const wrong = await chain("1.2.3.4"), old = await chain(undefined, new Date("2025-01-01"));
    await expect(verifyAppleJws(await sign(wrong, tx()), x509, wrong.root)).rejects.toThrow();
    await expect(verifyAppleJws(await sign(old, tx()), x509, old.root)).rejects.toThrow();
  });
  it("recusa outro algoritmo e texto torto", async () => {
    await expect(check(await sign(c, tx(), { alg: "none" }))).rejects.toThrow();
    for (const bad of ["", "a.b", "a.b.c", "…"]) await expect(check(bad)).rejects.toThrow();
  });

  it("lê plano, teste e datas", () => {
    expect(readTransaction(tx())).toEqual({
      original: "100", product: "com.maisctrl.app.premium.anual", plan: "premium", token: USER, trial: true, environment: "Production", autoRenew: null, revokedAt: null, paid: null,
      startedAt: new Date(NOW).toISOString(), expiresAt: new Date(NOW + 30 * 864e5).toISOString(), signedAt: new Date(NOW).toISOString(),
    });
    expect(readTransaction(tx({ productId: "com.maisctrl.app.basico.mensal", offerType: undefined, offerDiscountType: undefined }))).toMatchObject({ plan: "basic", trial: false });
    expect(Object.keys(PLAN_OF_PRODUCT)).toHaveLength(4);
  });
  it("recusa outro app, outro produto, compra sem validade e compra testada no computador", () => {
    for (const p of [{ bundleId: "com.fora" }, { productId: "x" }, { productId: "toString" }, { expiresDate: undefined }, { environment: "Xcode" }]) expect(() => readTransaction(tx(p))).toThrow();
  });
  it("traz o que foi pago, para a comissão de quem indicou", () => {
    expect(readTransaction(tx({ transactionId: "101", price: 29900, currency: "BRL" })).paid).toEqual({ id: "101", milli: 29900, currency: "BRL" });
    for (const p of [{ price: undefined }, { price: "29900" }, { price: 1.5 }, { currency: 7 }]) expect(readTransaction(tx({ transactionId: "101", price: 29900, currency: "BRL", ...p })).paid).toBeNull();
  });
  it("código de pessoa torto não vira dono", () => { expect(readTransaction(tx({ appAccountToken: "' or 1=1" })).token).toBeNull(); });
  it("reembolso acaba na hora", () => { expect(readTransaction(tx({ revocationDate: NOW + 1000 })).revokedAt).toBe(new Date(NOW + 1000).toISOString()); });
  it("a renovação diz se foi cancelada e estende enquanto a Apple tenta cobrar", () => {
    const off = readTransaction(tx(), { autoRenewStatus: 0, signedDate: NOW + 5000, originalTransactionId: "100" });
    expect([off.autoRenew, off.signedAt]).toEqual([false, new Date(NOW + 5000).toISOString()]);
    const grace = NOW + 40 * 864e5;
    expect(readTransaction(tx(), { autoRenewStatus: 1, signedDate: NOW, gracePeriodExpiresDate: grace, originalTransactionId: "100" }).expiresAt).toBe(new Date(grace).toISOString());
    expect(() => readTransaction(tx(), { autoRenewStatus: 1, signedDate: NOW, originalTransactionId: "999" })).toThrow();
  });
  it("abre o aviso da Apple conferindo cada parte", async () => {
    const data = { bundleId: APPLE_BUNDLE, signedTransactionInfo: await sign(c, tx()), signedRenewalInfo: await sign(c, { autoRenewStatus: 0, signedDate: NOW, originalTransactionId: "100" }) };
    expect(await readNotification(await sign(c, { notificationType: "DID_CHANGE_RENEWAL_STATUS", data }), check)).toMatchObject({ type: "DID_CHANGE_RENEWAL_STATUS", tx: { autoRenew: false } });
    expect(await readNotification(await sign(c, { notificationType: "TEST", data: { bundleId: APPLE_BUNDLE } }), check)).toEqual({ type: "TEST", tx: null });
    const fake = await sign(await chain(), tx());
    await expect(readNotification(await sign(c, { notificationType: "DID_RENEW", data: { ...data, signedTransactionInfo: fake } }), check)).rejects.toThrow();
  });
});
