/** Idioma do site. Lido uma vez ao abrir a página; trocar recarrega. Ver i18n/plugin.mjs. */
export type Lang = "pt-BR" | "en";
export const LANGS: { code: Lang; name: string }[] = [
  { code: "en", name: "English" },
  { code: "pt-BR", name: "Português" },
];
const KEY = "mc:lang";

const detect = (): Lang => {
  try {
    const forced = new URLSearchParams(window.location.search).get("lang");
    const saved = forced === "pt" ? "pt-BR" : forced === "en" ? "en" : localStorage.getItem(KEY);
    if (forced === "pt" || forced === "en") localStorage.setItem(KEY, saved!);
    if (saved === "pt-BR" || saved === "en") return saved;
  } catch { /* sem storage: usa o navegador */ }
  // Navegador em português abre em português; qualquer outro, em inglês.
  return typeof navigator !== "undefined" && /^pt\b/i.test(navigator.language || "") ? "pt-BR" : "en";
};

export const lang: Lang = detect();
export const isEn = lang === "en";

export const setLang = (next: Lang) => {
  if (next === lang) return;
  try { localStorage.setItem(KEY, next); } catch { /* ignora */ }
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  window.location.replace(url.toString());
  if (url.toString() === window.location.href) window.location.reload();
};
