import { CATEGORIES, categorize } from "../../src/lib/statement";
import { parseBRL } from "../../src/lib/money";
import { LOGO } from "./logo";
import type { Detected, Edited } from "./types";

const HOST_ID = "maisctrl-extension-overlay";
const PANEL_URL = "https://mais-ctrl.vercel.app/dashboard?tab=purchases";
const brl = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const CSS = `
:host{all:initial}
*{box-sizing:border-box}
[hidden]{display:none!important}
.card{position:fixed;right:20px;bottom:20px;z-index:2147483647;width:376px;max-width:calc(100vw - 24px);max-height:calc(100vh - 40px);overflow-y:auto;
  padding:18px;border-radius:24px;background:#0B100E;color:#F4F1EA;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color-scheme:dark;
  box-shadow:0 24px 60px -12px rgba(0,0,0,.55);border:1px solid rgba(244,241,234,.1);animation:in .38s cubic-bezier(.2,.9,.25,1)}
@keyframes in{from{opacity:0;transform:translateY(18px)}}
@media (max-width:480px){.card{right:12px;bottom:12px}}
@media (prefers-reduced-motion:reduce){.card,.ok{animation:none!important}}
.top{display:flex;align-items:center;gap:9px}
.mark{display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:#1FD18A;color:#0B100E}
.mark svg{width:17px;height:17px}
.name{font-size:15px;font-weight:650;letter-spacing:-.01em}
.x{margin-left:auto;width:30px;height:30px;padding:0;background:transparent;color:rgba(244,241,234,.6);font-size:20px;line-height:1}
.x:hover{background:rgba(244,241,234,.08);color:#F4F1EA}
h2{margin:14px 0 12px;font-size:19px;line-height:1.25;font-weight:650;letter-spacing:-.015em}
.product{display:flex;gap:12px;padding:12px;border-radius:16px;background:#151C19}
.thumbs{display:flex;flex:none}
.thumb{position:relative;isolation:isolate;display:grid;place-items:center;width:64px;height:64px;border-radius:12px;background:#F4F1EA;color:#0B100E;font-size:24px;font-weight:650;overflow:hidden;box-shadow:0 0 0 2px #151C19}
.thumb+.thumb{margin-left:-32px}
.thumb img{width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply}
.info{flex:1;min-width:0}
.store{font-size:12px;color:rgba(244,241,234,.62)}
textarea{display:block;width:calc(100% + 12px);margin:1px -6px 0;padding:3px 6px;border:1px solid transparent;border-radius:8px;background:transparent;color:inherit;font:inherit;font-weight:600;line-height:1.35;resize:none;height:46px}
textarea:hover{border-color:rgba(244,241,234,.18)}
.hint{margin:8px 2px 0;font-size:12px;color:#F2C46D}
label,.label{display:block;margin:0 0 5px;font-size:12px;color:rgba(244,241,234,.62)}
.amount{display:flex;align-items:baseline;gap:8px;margin:14px 0;padding:0 2px;border-bottom:1px solid rgba(244,241,234,.16)}
.amount:focus-within{border-color:#1FD18A}
.amount label{margin:0;font-size:16px}
.amount input{flex:1;min-width:0;padding:2px 0 6px;border:0;outline:0;background:transparent;color:#F4F1EA;font:inherit;font-size:30px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.field{width:100%;height:40px;padding:0 10px;border-radius:11px;border:1px solid rgba(244,241,234,.16);background:#151C19;color:#F4F1EA;font:inherit}
.kind{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin:12px 0 0;padding:3px;border:0;border-radius:12px;background:#151C19}
.kind label{position:relative;margin:0;font-size:13px;color:rgba(244,241,234,.7);cursor:pointer}
.kind input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.kind span{display:block;padding:7px 4px;border-radius:9px;text-align:center}
.kind input:checked+span{background:rgba(31,209,138,.16);color:#1FD18A;font-weight:600}
textarea:focus-visible,.field:focus-visible,button:focus-visible,.kind input:focus-visible+span{outline:2px solid #1FD18A;outline-offset:1px}
.err{margin:-6px 0 10px;color:#FF9A8B;font-size:12px}
.product+.err{margin:8px 2px 0}
.row{display:flex;gap:8px;margin-top:16px}
button,.btn{cursor:pointer;border:0;border-radius:999px;padding:11px 18px;font:inherit;font-weight:600;text-decoration:none;text-align:center}
.primary{flex:1;background:#1FD18A;color:#0B100E}
.primary:hover{background:#3BE09D}
.ghost{background:rgba(244,241,234,.08);color:#F4F1EA}
.ghost:hover{background:rgba(244,241,234,.14)}
.foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;font-size:12px;color:rgba(244,241,234,.55)}
.link{padding:0;background:none;color:inherit;font-weight:400;font-size:12px;text-decoration:underline;text-underline-offset:2px;border-radius:4px}
.sub{margin:12px 2px 0;color:rgba(244,241,234,.75)}
.notice{display:flex;align-items:center;gap:12px;margin-top:14px;font-weight:600}
.ok{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(31,209,138,.16);color:#1FD18A;animation:pop .4s .1s cubic-bezier(.2,1.6,.4,1) backwards}
@keyframes pop{from{transform:scale(.4);opacity:0}}
.notice a{margin-left:auto;color:#1FD18A;white-space:nowrap}
`;

const TOP = `<div class="top"><span class="mark">${LOGO}</span><span class="name">+Ctrl</span><button class="x" data-action="close" aria-label="Fechar">×</button></div>`;

const mount = (inner: string, role: "dialog" | "status") => {
  document.getElementById(HOST_ID)?.remove();
  const host = document.createElement("div");
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${CSS}</style><div class="card" role="${role}" aria-label="+Ctrl Extension">${TOP}${inner}</div>`;
  // Digitar no cartão não pode acionar atalhos da loja.
  for (const type of ["keydown", "keyup", "keypress"]) host.addEventListener(type, (e) => e.stopPropagation());
  document.documentElement.appendChild(host);
  return { host, root };
};

/** Aviso curto do resultado; some sozinho. */
export function showNotice(message: string, ok = false) {
  const { host, root } = mount(
    `<div class="notice">${ok ? `<span class="ok"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></span>` : ""}
      <span>${esc(message)}</span><a href="${PANEL_URL}" target="_blank" rel="noopener">Abrir</a></div>`, "status");
  root.querySelector('[data-action="close"]')!.addEventListener("click", () => host.remove());
  window.setTimeout(() => host.remove(), 7000);
}

const thumbs = (d: Detected) => {
  const list = d.products?.length ? d.products.slice(0, 3) : [{ name: d.store, image: null }];
  return list.map((p) => `<span class="thumb" data-letter="${esc(p.name.charAt(0).toUpperCase())}">${p.image ? `<img src="${esc(p.image)}" alt="">` : esc(p.name.charAt(0).toUpperCase())}</span>`).join("");
};

const kindOption = (value: string, label: string, checked: boolean) =>
  `<label><input type="radio" name="kind" data-kind="${value}"${checked ? " checked" : ""}><span>${label}</span></label>`;

/** Cartão no canto da página. Só resolve quando a pessoa escolhe; fechar ou ignorar não envia nada. */
export function showOverlay(d: Detected, connected: boolean): Promise<{ action: "register" | "later" | "never"; edited: Edited }> {
  const category = categorize(`${d.store} ${d.item}`, -d.amount);
  const cycle = d.kind === "purchase" ? "once" : d.billing_cycle ?? "monthly";
  const hint = d.kind === "purchase" && (d.guessed ? "Este foi o último produto que você viu aqui. Confira o nome." : !d.products?.length ? "Não achamos o nome do produto. Escreva o que você comprou." : "");
  const { host, root } = mount(`
    <h2>Registrar esta compra no +Ctrl?</h2>
    <div class="product">
      <div class="thumbs">${thumbs(d)}</div>
      <div class="info">
        <div class="store">${esc(d.store)}</div>
        <textarea data-field="item" aria-label="Produto" maxlength="200" spellcheck="false"${connected ? "" : " readonly"}>${esc(d.item)}</textarea>
      </div>
    </div>
    ${connected ? `
      ${hint ? `<p class="hint">${hint}</p>` : ""}
      <p class="err" data-error="item" hidden>Escreva o nome do produto</p>
      <div class="amount"><label for="amount">R$</label><input id="amount" data-field="amount" inputmode="decimal" autocomplete="off" aria-label="Valor" value="${brl(d.amount)}"></div>
      <p class="err" data-error="amount" hidden>Valor inválido</p>
      <div class="two">
        <div><label for="date">Data</label><input class="field" id="date" type="date" data-field="date" value="${esc(d.purchased_on)}"></div>
        <div><label for="category">Categoria</label><select class="field" id="category" data-field="category">${CATEGORIES.map((c) => `<option value="${esc(c)}"${c === category ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
      </div>
      <fieldset class="kind" aria-label="Tipo de compra">${kindOption("once", "Compra única", cycle === "once")}${kindOption("monthly", "Todo mês", cycle === "monthly")}${kindOption("yearly", "Todo ano", cycle === "yearly")}</fieldset>
      <div class="row"><button class="primary" data-action="register">Registrar</button><button class="ghost" data-action="later">Agora não</button></div>`
    : `<p class="sub">Conecte a extensão à sua conta para registrar esta compra. Depois, recarregue esta página.</p>
      <div class="row"><a class="btn primary" href="${PANEL_URL}" target="_blank" rel="noopener">Conectar</a><button class="ghost" data-action="later">Agora não</button></div>`}
    <div class="foot"><span>Nada é enviado sem o seu clique.</span><button class="link" data-action="never">Nunca neste site</button></div>`, "dialog");

  // Foto que não carregar vira a inicial do produto.
  for (const img of root.querySelectorAll<HTMLImageElement>(".thumb img"))
    img.addEventListener("error", () => { const box = img.parentElement!; box.textContent = box.dataset.letter ?? ""; });

  return new Promise((resolve) => {
    const done = (action: "register" | "later" | "never", edited: Edited) => { host.remove(); resolve({ action, edited }); };
    const field = (name: string) => root.querySelector<HTMLInputElement>(`[data-field="${name}"]`)!;
    const error = (name: string, show: boolean) => { root.querySelector<HTMLElement>(`[data-error="${name}"]`)!.hidden = !show; };
    for (const a of ["later", "close"]) root.querySelector(`[data-action="${a}"]`)!.addEventListener("click", () => done("later", d));
    root.querySelector('[data-action="never"]')!.addEventListener("click", () => done("never", d));
    host.addEventListener("keydown", (e) => { if (e.key === "Escape") done("later", d); });
    root.querySelector('[data-action="register"]')?.addEventListener("click", () => {
      const item = field("item").value.replace(/\s+/g, " ").trim();
      const amount = parseBRL(field("amount").value);
      error("item", !item);
      error("amount", amount === null);
      if (!item || amount === null) return;
      const kind = root.querySelector<HTMLInputElement>("[data-kind]:checked")?.dataset.kind;
      done("register", {
        ...d, item, amount, purchased_on: field("date").value || d.purchased_on, category: field("category").value,
        kind: kind === "once" ? "purchase" : "subscription",
        billing_cycle: kind === "monthly" || kind === "yearly" ? kind : null,
      });
    });
  });
}
