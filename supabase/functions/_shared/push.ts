// Notificação no celular (app Android), pelo Firebase. O texto vai nos dois idiomas e cada celular recebe o seu.
type Text = { title: string; body: string; action?: string };
export type Note = { pt: Text; en: Text; /** Tela que abre ao tocar. */ path: string; actionPath?: string; /** Um aviso novo com a mesma etiqueta troca o antigo. */ tag: string };
export type Device = { token: string; lang: string };
export type Group = "bills" | "subscriptions" | "couple" | "driver";

const money = (v: number, lang: "pt" | "en") => `R$ ${Number(v).toLocaleString(lang === "pt" ? "pt-BR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string, lang: "pt" | "en") => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(lang === "pt" ? "pt-BR" : "en-US", { day: "numeric", month: "long", timeZone: "UTC" });
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export type DuePush = { id: string; label: string; days: number; dateIso: string; value?: number | null; group: Group; path: string; cancel?: boolean; /** Fim do teste grátis. */ trial?: boolean; /** Tela que marca como pago. */ paidPath?: string };
/** Algo que vence, renova ou venceu ontem. */
export const duePush = (d: DuePush): Note => {
  const pt = d.days === 0 ? "hoje" : d.days === 1 ? "amanhã" : `em ${d.days} dias`, en = d.days === 0 ? "today" : d.days === 1 ? "tomorrow" : `in ${d.days} days`;
  const sub = d.group === "subscriptions";
  const title = d.days < 0 ? [`${d.label} venceu ontem`, `${d.label} was due yesterday`]
    : d.cancel ? [`Cancele ${d.label}: cobra ${pt}`, `Cancel ${d.label}: it charges ${en}`]
    : d.trial ? [`Teste grátis de ${d.label} acaba ${pt}`, `${d.label} free trial ends ${en}`]
    : sub ? [`${d.label} renova ${pt}`, `${d.label} renews ${en}`]
    : [`${d.label} vence ${pt}`, `${d.label} is due ${en}`];
  const has = d.value != null && Number(d.value) > 0;
  return {
    pt: { title: title[0], body: cap(`${has ? `${money(d.value!, "pt")}, ` : ""}dia ${day(d.dateIso, "pt")}.`), ...(d.paidPath && { action: "Já paguei" }) },
    en: { title: title[1], body: cap(`${has ? `${money(d.value!, "en")}, ` : ""}on ${day(d.dateIso, "en")}.`), ...(d.paidPath && { action: "Already paid" }) },
    path: d.path, actionPath: d.paidPath, tag: `vence-${d.id}`,
  };
};

/** +Driver: um pagamento que já devia ter caído. */
export const owedPush = (who: string, amount: number, days: number): Note => ({
  pt: { title: `O ${who} já pagou?`, body: `${money(amount, "pt")} ainda a receber, há ${days} dias.` },
  en: { title: `Has ${who} paid yet?`, body: `${money(amount, "en")} still owed, for ${days} days.` },
  path: "/corridas", tag: `receber-${who.slice(0, 60)}`,
});

/** O par pediu para aparecer no mapa, ou criou uma conta dos dois. */
export const partnerPush = (what: "where" | "bill", from: string, bill = "", amount = 0): Note => what === "where" ? {
  pt: { title: `${from} quer aparecer no mapa com você`, body: "Ligue a sua localização para vocês se verem." },
  en: { title: `${from} wants to be on the map with you`, body: "Turn on your location so you can see each other." },
  path: "/mais2/lugares", tag: "mapa",
} : {
  pt: { title: `${from} adicionou uma conta`, body: `${bill}, ${money(amount, "pt")}.` },
  en: { title: `${from} added a bill`, body: `${bill}, ${money(amount, "en")}.` },
  path: "/mais2/contas", tag: "conta-nova",
};

/** Só dados, sem `notification`: o app monta o aviso, com os botões, mesmo fechado. */
export const toFcm = (token: string, lang: string, n: Note) => {
  const t = lang === "en" ? n.en : n.pt;
  return { message: { token, android: { priority: "HIGH", ttl: "86400s" }, data: { title: t.title, body: t.body, path: n.path, tag: n.tag, ...(t.action && n.actionPath && { action: t.action, action_path: n.actionPath }) } as Record<string, string> } };
};

export type Access = { project: string; token: string; post?: (url: string, init: RequestInit) => Promise<Response> };
/** `gone`: celulares que desinstalaram o app, para apagar. */
export const sendPush = async (to: Access, devices: Device[], note: Note) => {
  const post = to.post ?? fetch, gone: string[] = [];
  let sent = 0;
  await Promise.all(devices.map(async (d) => {
    try {
      const res = await post(`https://fcm.googleapis.com/v1/projects/${to.project}/messages:send`, {
        method: "POST", headers: { Authorization: `Bearer ${to.token}`, "Content-Type": "application/json" }, body: JSON.stringify(toFcm(d.token, d.lang, note)),
      });
      const answer = await res.text();
      if (res.ok) sent++;
      else if (answer.includes("UNREGISTERED")) gone.push(d.token);
      else console.log(`[PUSH] recusado ${res.status}`);
    } catch { console.log("[PUSH] sem resposta"); }
  }));
  return { sent, gone };
};

const b64 = (b: ArrayBuffer | string) => btoa(typeof b === "string" ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/** Troca a chave de serviço (segredo FIREBASE_SERVICE_ACCOUNT) por um acesso de uma hora. Nulo enquanto o segredo não existe. */
export const pushAccess = async (secret: string | undefined): Promise<Access | null> => {
  if (!secret) return null;
  try {
    const key = JSON.parse(secret), now = Math.floor(Date.now() / 1000);
    const pem = atob(key.private_key.replace(/-----[^-]+-----|\s/g, ""));
    const signer = await crypto.subtle.importKey("pkcs8", Uint8Array.from(pem, (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    const head = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }))}`;
    const sign = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signer, new TextEncoder().encode(head));
    const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${b64(sign)}` }) });
    if (!res.ok) { console.log(`[PUSH] acesso recusado ${res.status}`); return null; }
    return { project: key.project_id, token: (await res.json()).access_token };
  } catch { console.log("[PUSH] chave de serviço inválida"); return null; }
};
