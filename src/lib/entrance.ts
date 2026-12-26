/**
 * Entrada das telas do painel: cada cartão e cada linha surge quando aparece na janela, e os números giram até o valor.
 * Age sobre a tela pronta, sem mudar o que o React montou: o que está escrito continua no lugar e só fica coberto durante o giro.
 */
const ROW = "li, tr, [role=listitem]";
const SKIP = "nav, [role=tablist], [data-still], [data-roll], svg, canvas, input, textarea, select, script, style, [contenteditable=true], .maplibregl-map";
const EASE = "cubic-bezier(.16,1,.3,1)";
/** Números dentro de frases compridas ficam parados. */
const LONG = 40;
const HL = "ctrl-roll";

export const digitsOf = (text: string) => [...text.matchAll(/\d/g)].map((m) => m.index!);
/** Algarismos que passam até chegar em `d`. */
export const reel = (d: number, steps: number) => Array.from({ length: steps + 1 }, (_, i) => (((d - steps + i) % 10) + 10) % 10);

const painted = (cs: CSSStyleDeclaration) => !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor) || cs.backgroundImage !== "none" || parseFloat(cs.borderTopWidth) > 0;
const hasText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue!.trim());

/** Os pedaços da tela que surgem inteiros: cartões, títulos, barras de botões. */
const blocksOf = (el: Element, top = false): HTMLElement[] => {
  if (!(el instanceof HTMLElement) || el.matches("[data-roll], script, style")) return [];
  const box = el.getBoundingClientRect(), cs = getComputedStyle(el);
  if (cs.position === "fixed" || cs.position === "sticky" || cs.display === "none") return [];
  if (cs.display !== "contents" && !box.height) return [];
  if (!top && (box.height < 120 || !el.children.length || painted(cs) || hasText(el) || el.matches(SKIP))) return [el];
  return [...el.children].flatMap((c) => blocksOf(c));
};

type Roll = { el: HTMLElement; delay: number };

/** Gira os algarismos de cada elemento. Devolve como parar cada um antes da hora. */
const roll = (list: Roll[], active: Map<HTMLElement, () => void>) => {
  const highlights = (CSS as { highlights?: Map<string, Set<AbstractRange>> }).highlights;
  const Hl = (window as { Highlight?: new () => Set<AbstractRange> }).Highlight;
  if (!highlights || !Hl) return;
  // Primeiro mede tudo e só depois escreve: a tela não é recalculada a cada número.
  const ready = list.flatMap(({ el, delay }) => {
    const cs = getComputedStyle(el);
    if (!el.isConnected || active.has(el) || /, 0\)$/.test(cs.color)) return [];
    const inline = cs.display === "inline", box = inline ? el.getClientRects()[0] : el.getBoundingClientRect();
    if (!box) return [];
    const x = box.left + parseFloat(cs.borderLeftWidth) - (inline ? 0 : el.scrollLeft), y = box.top + parseFloat(cs.borderTopWidth) - (inline ? 0 : el.scrollTop);
    const range = document.createRange();
    const digits = [...el.childNodes].flatMap((n) => n.nodeType !== Node.TEXT_NODE || n.nodeValue!.trim().length > LONG ? [] : digitsOf(n.nodeValue!).flatMap((i) => {
      range.setStart(n, i); range.setEnd(n, i + 1);
      const r = range.getBoundingClientRect();
      return r.width ? [{ d: Number(n.nodeValue![i]), x: r.left - x, y: r.top - y, w: r.width, h: r.height, at: new StaticRange({ startContainer: n, startOffset: i, endContainer: n, endOffset: i + 1 }) }] : [];
    }));
    return digits.length ? [{ el, delay, digits, still: cs.position === "static" }] : [];
  });
  if (!ready.length) return;
  let cover = highlights.get(HL);
  if (!cover) highlights.set(HL, (cover = new Hl()));
  for (const { el, delay, digits, still } of ready) {
    const layer = document.createElement("span");
    layer.dataset.roll = ""; layer.setAttribute("aria-hidden", "true");
    const reels = digits.map((g, i) => {
      const steps = Math.min(4 + i * 2, 14), win = document.createElement("span"), col = document.createElement("span");
      win.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px;line-height:${g.h}px`;
      col.textContent = reel(g.d, steps).join("\n");
      win.append(col); layer.append(win);
      return { col, end: -steps * g.h, i };
    });
    if (still) el.style.position = "relative";
    digits.forEach((g) => cover!.add(g.at));
    el.append(layer);
    const runs = reels.map(({ col, end, i }) => col.animate([{ transform: "none" }, { transform: `translateY(${end}px)` }], { duration: 800 + Math.min(i, 8) * 60, delay, easing: EASE, fill: "both" }));
    const stop = () => {
      if (active.get(el) !== stop) return;
      active.delete(el);
      runs.forEach((r) => r.cancel()); layer.remove(); digits.forEach((g) => cover!.delete(g.at));
      if (still) el.style.position = "";
    };
    active.set(el, stop);
    runs[runs.length - 1].onfinish = stop;
  }
};

/** Prepara a tela que acabou de abrir. `start` solta a animação; `stop` deixa tudo no lugar. */
export const enterPage = (root: HTMLElement) => {
  const none = { start: () => undefined, stop: () => undefined };
  if (typeof IntersectionObserver === "undefined" || !root.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return none;
  const waiting = new Map<Element, Animation>(), known = new WeakSet<Element>(), numbers = new Set<Element>(), delays = new WeakMap<Element, number>();
  const rolling = new Map<HTMLElement, () => void>();
  let started = false, open = true;

  const show = (entries: IntersectionObserverEntry[]) => {
    const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    let i = 0;
    for (const { target } of seen) {
      const run = waiting.get(target);
      if (!run) continue;
      const delay = Math.min(i++ * 40, 480);
      waiting.delete(target); delays.set(target, delay);
      run.effect!.updateTiming({ delay }); run.play();
    }
    const list: Roll[] = [];
    for (const { target } of seen) {
      io.unobserve(target);
      if (!numbers.delete(target)) continue;
      let up: Element | null = target;
      while (up && up !== root && !delays.has(up)) up = up.parentElement;
      list.push({ el: target as HTMLElement, delay: ((up && delays.get(up)) ?? 0) + 60 });
    }
    if (list.length && !document.documentElement.classList.contains("hide-money")) roll(list, rolling);
  };
  const io = new IntersectionObserver(show);

  const hold = (el: Element, from: Keyframe, duration: number) => {
    if (known.has(el)) return;
    known.add(el);
    const run = el.animate([{ offset: 0, ...from }], { duration, easing: EASE, fill: "backwards" });
    run.pause(); waiting.set(el, run);
    if (started) io.observe(el);
  };
  const still = (el: Element) => { const s = el.closest(SKIP); return !!s && root.contains(s); };
  const addNumber = (text: Node) => {
    const el = text.parentElement, value = text.nodeValue!;
    if (!el || numbers.has(el) || !/\d/.test(value) || value.trim().length > LONG || still(el)) return;
    numbers.add(el);
    if (started) io.observe(el);
  };
  const add = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) return addNumber(node);
    if (!(node instanceof HTMLElement) || !node.isConnected || node.closest("[data-roll]")) return;
    let up = node.parentElement;
    while (up && up !== root && !known.has(up)) up = up.parentElement;
    if (node === root || up === root) blocksOf(node, node === root).forEach((b) => hold(b, { opacity: 0, translate: "0 22px" }, 620));
    const rows = [...node.querySelectorAll<HTMLElement>(ROW), ...(node.matches(ROW) ? [node] : [])];
    for (const r of rows) if (r.offsetHeight && !still(r)) hold(r, { opacity: 0, translate: "0 12px" }, 480);
    // Barras de progresso enchem da esquerda para a direita.
    for (const b of node.querySelectorAll<HTMLElement>('[style*="width"]'))
      if (b.style.width.endsWith("%") && parseFloat(b.style.width) > 0 && b.offsetHeight && b.offsetHeight <= 16 && !still(b)) hold(b, { scale: "0 1", transformOrigin: "0 50%" }, 1000);
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) addNumber(walk.currentNode);
  };

  // Os dados chegam depois da tela: o que entrar antes do primeiro toque também faz parte da entrada.
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") { rolling.get(m.target.parentElement!)?.(); if (open) addNumber(m.target); }
      else {
        if (m.target instanceof HTMLElement && rolling.has(m.target) && ![...m.target.children].some((c) => c.matches("[data-roll]"))) rolling.get(m.target)!();
        if (open) m.addedNodes.forEach(add);
      }
    }
  });
  const settle = () => { open = false; };
  const showAll = () => { waiting.forEach((a) => a.cancel()); waiting.clear(); rolling.forEach((s) => s()); };
  root.addEventListener("click", settle, true);
  root.addEventListener("input", settle, true);
  window.addEventListener("beforeprint", showAll);
  add(root);
  mo.observe(root, { childList: true, subtree: true, characterData: true });

  return {
    start: () => {
      if (started) return;
      started = true;
      waiting.forEach((_, el) => io.observe(el)); numbers.forEach((el) => io.observe(el));
    },
    stop: () => {
      mo.disconnect(); io.disconnect(); showAll(); numbers.clear();
      root.removeEventListener("click", settle, true); root.removeEventListener("input", settle, true);
      window.removeEventListener("beforeprint", showAll);
    },
  };
};
