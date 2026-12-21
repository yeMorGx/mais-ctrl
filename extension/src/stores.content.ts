// Roda nas lojas da lista. Se a página for uma confirmação de pedido, deixa a pessoa decidir; senão fica em silêncio.
import { adapterFor } from "./adapters";
import { createChecker } from "./checker";
import { handleDetected, type FlowResult } from "./flow";
import { showNotice, showOverlay } from "./overlay";

const NOTICES: Partial<Record<FlowResult, string>> = {
  registered: "Compra registrada no +Ctrl.",
  duplicate: "Esta compra já estava no +Ctrl.",
  "needs-connect": "A conexão com o +Ctrl acabou. Conecte de novo em Compras online e recarregue esta página.",
  error: "Não deu para registrar. Recarregue a página para tentar de novo.",
};

const adapter = adapterFor(location.hostname);
if (adapter) {
  const check = createChecker(
    () => location.href,
    (url) => adapter.detect(url, document),
    async (d) => {
      const notice = NOTICES[await handleDetected(d, { ask: showOverlay })];
      if (notice) showNotice(notice);
    },
  );
  check();
  // Confere no máximo uma vez a cada 800 ms, mesmo em página que não para de mudar.
  let waiting = false;
  new MutationObserver(() => {
    if (waiting) return;
    waiting = true;
    window.setTimeout(() => { waiting = false; check(); }, 800);
  }).observe(document.documentElement, { childList: true, subtree: true });
}
