/**
 * Modo privacidade: borra os valores em dinheiro do painel. A escolha fica neste aparelho.
 *
 * Em vez de mexer em cada tela, um observador marca com data-money todo elemento que mostra um
 * valor em reais (o borrão é CSS, em index.css). Assim, tela nova já nasce coberta.
 * O salário tem controle próprio: data-salary e a classe hide-salary, que só muda com clique.
 */
const MONEY = /R\$\s?[-−]?\d/;
/** Cotação de mercado e preço de plano não são dado da pessoa. */
const PUBLIC = "[role=marquee],[data-public]";

const ownText = (el: Element) => {
  let t = "";
  for (const n of el.childNodes) if (n.nodeType === Node.TEXT_NODE) t += n.nodeValue;
  return t;
};
const check = (el: Element | null) => {
  if (!el || el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
  const money = MONEY.test(ownText(el)) && !el.closest(PUBLIC);
  if (money !== el.hasAttribute("data-money")) el.toggleAttribute("data-money", money);
};
/** Marca os valores dentro de `root`, inclusive nele. */
export const markMoney = (root: Node) => {
  if (root.nodeType === Node.TEXT_NODE) return check(root.parentElement);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const seen = new Set<Element>();
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (el && !seen.has(el)) { seen.add(el); check(el); }
  }
};

/** Mantém as marcas em dia enquanto a tela muda. Devolve como parar. */
export const watchMoney = () => {
  markMoney(document.body);
  // Roda antes de o navegador pintar: o valor novo já aparece borrado.
  const seen = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") markMoney(m.target);
      else { check(m.target as Element); m.addedNodes.forEach(markMoney); }
    }
  });
  seen.observe(document.body, { subtree: true, childList: true, characterData: true });
  // No toque não existe passar o mouse: tocar no valor mostra por alguns segundos.
  const peek = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const el = (e.target as Element | null)?.closest?.("[data-money]");
    if (!el) return;
    el.setAttribute("data-peek", "");
    window.setTimeout(() => el.removeAttribute("data-peek"), 3000);
  };
  document.addEventListener("pointerdown", peek);
  return () => {
    seen.disconnect();
    document.removeEventListener("pointerdown", peek);
    document.querySelectorAll("[data-money]").forEach((el) => { el.removeAttribute("data-money"); el.removeAttribute("data-peek"); });
  };
};

type State = { hidden: boolean; salaryHidden: boolean };
const KEY = "mc:privacy", SALARY_KEY = "mc:salary-visible";
const read = (): State => {
  try { return { hidden: localStorage.getItem(KEY) === "1", salaryHidden: localStorage.getItem(SALARY_KEY) !== "1" }; }
  catch { return { hidden: false, salaryHidden: true }; }
};
let state = read();
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  try { localStorage.setItem(KEY, next.hidden ? "1" : "0"); localStorage.setItem(SALARY_KEY, next.salaryHidden ? "0" : "1"); } catch { /* modo privado: vale até fechar */ }
  listeners.forEach((f) => f());
};

export const privacy = {
  get: () => state,
  subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
  /** Esconder tudo também volta a esconder o salário. */
  setHidden: (hidden: boolean) => set({ hidden, salaryHidden: hidden || state.salaryHidden }),
  setSalaryHidden: (salaryHidden: boolean) => set({ ...state, salaryHidden }),
};
