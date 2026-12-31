/** Escolha de cookies da pessoa, guardada só neste navegador. Sem escolha, tudo que é opcional fica desligado. */
export type CookieChoice = { measure: boolean; referral: boolean };
export const NO_COOKIES: CookieChoice = { measure: false, referral: false };

const KEY = "mc:cookies";
/** Mudou o que é coletado? Suba o número: a pergunta volta para todo mundo. */
export const COOKIE_VERSION = 1;
/** Depois de 6 meses a pergunta volta. */
export const CHOICE_DAYS = 180;
const DAY = 86_400_000;

const CHANGED = "mc:cookies-changed", OPEN = "mc:cookies-open";

/** O que a pessoa escolheu, ou null quando ela ainda não escolheu (ou a escolha venceu). */
export const readCookies = (now = Date.now()): CookieChoice | null => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (c?.v !== COOKIE_VERSION || !(now - Date.parse(c.at) < CHOICE_DAYS * DAY)) return null;
    return { measure: c.measure === true, referral: c.referral === true };
  } catch { return null; }
};

export const allowed = (what: keyof CookieChoice) => readCookies()?.[what] === true;

export const saveCookies = (choice: CookieChoice, now = Date.now()) => {
  try { localStorage.setItem(KEY, JSON.stringify({ v: COOKIE_VERSION, at: new Date(now).toISOString(), ...choice })); } catch { /* sem armazenamento: pergunta de novo */ }
  window.dispatchEvent(new CustomEvent<CookieChoice>(CHANGED, { detail: choice }));
};

const listen = (name: string, run: (e: Event) => void) => {
  window.addEventListener(name, run);
  return () => window.removeEventListener(name, run);
};
export const onCookies = (run: (c: CookieChoice) => void) => listen(CHANGED, (e) => run((e as CustomEvent<CookieChoice>).detail));

/** Abre as opções de cookies de qualquer tela. */
export const openCookies = () => { window.dispatchEvent(new Event(OPEN)); };
export const onOpenCookies = (run: () => void) => listen(OPEN, run);
