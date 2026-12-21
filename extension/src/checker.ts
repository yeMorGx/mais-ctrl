import type { Detected } from "./types";

/** Procura a compra na página atual. Tenta de novo até ela aparecer (a loja pode montar a tela aos poucos) e trata cada endereço uma vez. */
export function createChecker(getHref: () => string, detect: (url: URL) => Detected | null, handle: (d: Detected) => void) {
  let handled = "";
  return () => {
    const href = getHref();
    if (href === handled) return;
    const found = detect(new URL(href));
    if (!found) return;
    handled = href;
    handle(found);
  };
}
