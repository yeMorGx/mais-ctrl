// Roda nas lojas da lista. Se a página for uma confirmação de pedido, deixa a pessoa decidir; senão fica em silêncio.
import { adapterFor } from "./adapters";
import { handleDetected } from "./flow";
import { showOverlay } from "./overlay";

let lastHref = "";

async function check() {
  if (location.href === lastHref) return;
  lastHref = location.href;
  const adapter = adapterFor(location.hostname);
  if (!adapter) return;
  const detected = adapter.detect(new URL(location.href), document);
  if (detected) await handleDetected(detected, { ask: showOverlay });
}

// Lojas de página única trocam a URL sem recarregar: confere de novo quando ela muda.
check();
let timer: number | undefined;
new MutationObserver(() => {
  window.clearTimeout(timer);
  timer = window.setTimeout(check, 800);
}).observe(document.documentElement, { childList: true, subtree: true });
