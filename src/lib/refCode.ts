import { allowed, onCookies } from "./cookies";

/**
 * Código de quem indicou a pessoa (?ref=CODIGO). O primeiro que chega é o que vale.
 * Sem permissão, fica só na memória: some quando a página fecha.
 */
const KEY = "maisctrl_ref";
export const REF_DAYS = 30;
let memory: string | null = null;

const clean = (raw: string | null | undefined) => {
  const c = (raw ?? "").trim().toUpperCase();
  return /^[A-Z0-9_-]{2,40}$/.test(c) ? c : null;
};
const stored = () => {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (d && new Date(d.expiry) > new Date()) return clean(d.code);
    if (d) localStorage.removeItem(KEY);
  } catch { /* sem armazenamento */ }
  return null;
};
const store = (code: string) => {
  try { localStorage.setItem(KEY, JSON.stringify({ code, expiry: new Date(Date.now() + REF_DAYS * 86_400_000).toISOString() })); } catch { /* fica na memória */ }
};
const wipe = () => {
  try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ }
  // Versões antigas do site também gravavam um cookie com o mesmo nome.
  document.cookie = `${KEY}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
};

export const readRef = () => stored() ?? memory;
export const saveRef = (raw: string) => {
  const code = clean(raw);
  if (!code || readRef()) return false;
  memory = code;
  if (allowed("referral")) store(code);
  return true;
};
export const clearRef = () => { memory = null; wipe(); };

/** Lê o ?ref= do endereço e tira ele de lá. */
export const captureRef = () => {
  const url = new URL(window.location.href), code = url.searchParams.get("ref");
  if (!code) return;
  saveRef(code);
  url.searchParams.delete("ref");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
};

/** A escolha mudou: grava o que estava na memória, ou apaga o que estava gravado. */
export const syncRef = () => {
  if (allowed("referral")) { if (memory && !stored()) store(memory); } else { memory = readRef(); wipe(); }
};
onCookies(syncRef);
