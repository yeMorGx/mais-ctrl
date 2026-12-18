import { useEffect } from "react";

// Diálogo/menu do Radix ainda aberto (aí o bloqueio de cliques no fundo é de propósito).
const OPEN_OVERLAY = [
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[data-radix-popper-content-wrapper]',
].join(",");

/**
 * O Radix põe `pointer-events: none` no <body> enquanto um diálogo modal está aberto. Quando um diálogo
 * é aberto a partir de um menu (ex.: "⋯ > Ver detalhes" no admin) e depois fechado, às vezes esse estilo
 * fica para trás e a tela inteira para de aceitar cliques. Aqui, se o body ficar bloqueado sem nada aberto,
 * o bloqueio é removido.
 */
export const PointerEventsGuard = () => {
  useEffect(() => {
    let timer: number | undefined;
    const check = () => {
      window.clearTimeout(timer);
      // Espera a animação de fechar terminar antes de decidir.
      timer = window.setTimeout(() => {
        if (document.body.style.pointerEvents === "none" && !document.querySelector(OPEN_OVERLAY)) {
          document.body.style.pointerEvents = "";
        }
      }, 400);
    };
    const obs = new MutationObserver(check);
    obs.observe(document.body, { attributes: true, attributeFilter: ["style"], childList: true });
    return () => { obs.disconnect(); window.clearTimeout(timer); };
  }, []);
  return null;
};
