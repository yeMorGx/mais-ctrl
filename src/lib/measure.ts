import { placeOf } from "@/components/dashboard/shell/sections";
import { isDemo } from "@/demo/install";
import { lang } from "@/i18n/lang";
import { supabase } from "@/integrations/supabase/client";
import { allowed, onCookies } from "./cookies";
import { isNativeApp } from "./native";

/**
 * Medição de uso do próprio +Ctrl. Só roda no site e só com permissão. Não leva nome, e-mail,
 * endereço IP nem nada do que a pessoa cadastrou: só a tela, de onde veio e o tipo de aparelho.
 */
const VISITOR = "mc:visitor", VISIT = "mc:visit";
const VISITOR_DAYS = 180;

const PUBLIC = new Set(["/", "/auth", "/comecar", "/pricing", "/support", "/terms", "/privacy", "/cookies", "/changelog", "/affiliates", "/affiliate", "/download", "/recap"]);
/** Nome da tela para a medição. Endereço com código de convite ou de ativo perde o código; o que não é conhecido não conta. */
export const pageName = (pathname: string): string | null => {
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  if (/^\/demo(\/|$)/.test(path) || /^\/admin(\/|$)/.test(path)) return null;
  if (PUBLIC.has(path)) return path;
  if (/^\/(convite\/|invite$|share\/invite\/)/.test(path)) return "/convite";
  if (/^\/premium\//.test(path)) return "/premium";
  const place = placeOf(path);
  if (!place) return null;
  return place.space === "solo" && place.asset ? "/investimentos/ativo" : path;
};

/** De onde a pessoa veio: a campanha do link, um afiliado ou só o nome do site anterior. */
export const sourceOf = (search: string, referrer: string, host: string): string => {
  const q = new URLSearchParams(search);
  const utm = (q.get("utm_source") ?? "").trim().toLowerCase();
  if (/^[a-z0-9._-]{1,40}$/.test(utm)) return utm;
  if (q.get("ref")) return "afiliado";
  try {
    const h = new URL(referrer).hostname.replace(/^(www|m|l|lm)\./, "");
    if (h && h !== host.replace(/^www\./, "") && h.length <= 60) return h;
  } catch { /* sem site anterior */ }
  return "direto";
};

const device = () => (/ipad|tablet/i.test(navigator.userAgent) ? "tablet" : /android|iphone|mobile/i.test(navigator.userAgent) ? "celular" : "computador");

// Lido na chegada: depois o endereço é limpo e a origem se perde.
const source = typeof window === "undefined" ? "direto" : sourceOf(window.location.search, document.referrer, window.location.hostname);

const visitor = () => {
  try {
    const v = JSON.parse(localStorage.getItem(VISITOR) ?? "null");
    if (v?.id && Date.now() - v.at < VISITOR_DAYS * 86_400_000) return v.id as string;
  } catch { /* cria outro */ }
  const id = crypto.randomUUID();
  localStorage.setItem(VISITOR, JSON.stringify({ id, at: Date.now() }));
  return id;
};
const visit = () => {
  const old = sessionStorage.getItem(VISIT);
  if (old) return { id: old, first: false };
  const id = crypto.randomUUID();
  sessionStorage.setItem(VISIT, id);
  return { id, first: true };
};

// As funções novas ainda não estão nos tipos gerados do banco.
type Rpc = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: unknown }> };
const db = supabase as unknown as Rpc;
const canMeasure = () => !isDemo && !isNativeApp() && allowed("measure");

export type MeasureEvent = "view" | "signup" | "checkout";
export const measure = (event: MeasureEvent, pathname = window.location.pathname) => {
  const page = pageName(pathname);
  if (!page || !canMeasure()) return;
  try {
    const v = visit();
    void db.rpc("track_visit", { _visitor: visitor(), _visit: v.id, _event: event, _page: page, _source: v.first ? source : null, _device: device(), _lang: lang === "en" ? "en" : "pt" }).then(() => {}, () => {});
  } catch { /* medir nunca pode atrapalhar o site */ }
};

/** Tirou a permissão: apaga daqui e do servidor o que este navegador já tinha mandado. */
export const forgetVisitor = () => {
  let id: string | undefined;
  try {
    id = JSON.parse(localStorage.getItem(VISITOR) ?? "null")?.id;
    localStorage.removeItem(VISITOR);
    sessionStorage.removeItem(VISIT);
  } catch { /* nada guardado */ }
  if (id) void db.rpc("forget_visitor", { _visitor: id }).then(() => {}, () => {});
};
onCookies((c) => { if (!c.measure) forgetVisitor(); });
