/** Lê um valor em reais de um texto ("R$ 1.299,90", "29,90", "1299.90"). Devolve null se não houver um valor positivo claro. */
export function parseBRL(text: string): number | null {
  if (/-\s*(R\$)?\s*\d/.test(text)) return null;
  const m = text.match(/\d[\d.,]*/);
  if (!m) return null;
  let s = m[0].replace(/[.,]+$/, "");
  // "1,299.90" e "5,000": vírgula de milhar (jeito americano). Dinheiro não tem três casas decimais.
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) {
    s = s.replace(/,/g, "");
  } else if (s.includes(",")) {
    if (s.split(",").length !== 2) return null;
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  } else if (s.split(".").length > 2) {
    return null;
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}
