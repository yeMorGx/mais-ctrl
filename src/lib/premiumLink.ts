import { isEn } from "@/i18n/lang";

/** Link de +Premium: guarda o código no aparelho até a pessoa entrar, e traduz as respostas do banco. */

const KEY = "mc:premium-link";
const GRANTED = "mc:premium-granted";

export type LinkStatus = "valid" | "used" | "expired" | "disabled" | "invalid";
export type RedeemStatus = "ok" | "already_premium" | Exclude<LinkStatus, "valid">;

/** Código aceito: só letras, números, - e _ (12 bytes em base64url dão 16 caracteres). */
export const cleanCode = (raw: string | null | undefined) => {
  const c = (raw ?? "").trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(c) ? c : null;
};

export const savePendingCode = (code: string) => {
  try { localStorage.setItem(KEY, code); } catch { /* sem storage: a pessoa abre o link de novo */ }
};
export const readPendingCode = () => {
  try { return cleanCode(localStorage.getItem(KEY)); } catch { return null; }
};
export const clearPendingCode = () => {
  try { localStorage.removeItem(KEY); } catch { /* sem storage */ }
};

export type Granted = { days: number; endsAt: string };
export const saveGranted = (g: Granted) => {
  try { sessionStorage.setItem(GRANTED, JSON.stringify(g)); } catch { /* sem storage */ }
};
export const takeGranted = (): Granted | null => {
  try {
    const raw = sessionStorage.getItem(GRANTED);
    if (!raw) return null;
    sessionStorage.removeItem(GRANTED);
    const g = JSON.parse(raw) as Granted;
    return typeof g.days === "number" && typeof g.endsAt === "string" ? g : null;
  } catch { return null; }
};

/** Prazo escrito do jeito que se fala, em português ou inglês. */
export const daysLabel = (days: number, en: boolean = isEn) => {
  const w = en
    ? { y: ["year", "years"], m: ["month", "months"], d: ["day", "days"] }
    : { y: ["ano", "anos"], m: ["mês", "meses"], d: ["dia", "dias"] };
  const pick = (n: number, pair: string[]) => `${n} ${n === 1 ? pair[0] : pair[1]}`;
  if (days % 365 === 0) return pick(days / 365, w.y);
  if (days % 30 === 0 && days >= 30) return pick(days / 30, w.m);
  return pick(days, w.d);
};

export const MESSAGES: Record<Exclude<LinkStatus, "valid"> | "already_premium", string> = {
  invalid: "Este link não existe. Confira se ele foi copiado inteiro.",
  used: "Este link já foi usado. Cada link vale para uma pessoa.",
  expired: "Este link venceu. Peça um novo para quem enviou.",
  disabled: "Este link foi desativado. Peça um novo para quem enviou.",
  already_premium: "Sua conta já tem +Premium por mais tempo do que este link daria.",
};
