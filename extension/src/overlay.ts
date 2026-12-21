import { CATEGORIES, categorize } from "../../src/lib/statement";
import { parseBRL } from "../../src/lib/money";
import type { Detected, Edited } from "./types";

const HOST_ID = "maisctrl-extension-overlay";
const PANEL_URL = "https://mais-ctrl.vercel.app/dashboard?tab=purchases";
const brl = (n: number) => n.toFixed(2).replace(".", ",");
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const CSS = `
:host{all:initial}
.card{position:fixed;right:20px;bottom:20px;z-index:2147483647;width:340px;box-sizing:border-box;padding:18px;border-radius:20px;
  background:#0B100E;color:#F4F1EA;font:14px/1.4 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.45);border:1px solid rgba(244,241,234,.12)}
.brand{font-size:12px;letter-spacing:.04em;color:#1FD18A;font-weight:600}
h2{margin:6px 0 2px;font-size:17px;font-weight:600}
.sub{margin:0 0 12px;color:rgba(244,241,234,.65);word-break:break-word}
label{display:block;margin:8px 0 4px;font-size:12px;color:rgba(244,241,234,.6)}
input,select{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:1px solid rgba(244,241,234,.18);background:#141A17;color:#F4F1EA;font:inherit}
.err{margin:6px 0 0;color:#FF8A7A;font-size:12px}
.row{display:flex;gap:8px;margin-top:14px}
button{cursor:pointer;border:0;border-radius:999px;padding:10px 14px;font:inherit;font-weight:600}
.primary{flex:1;background:#1FD18A;color:#0B100E}
.ghost{background:transparent;color:#F4F1EA;border:1px solid rgba(244,241,234,.2)}
.link{display:block;margin-top:10px;background:none;border:0;padding:0;color:rgba(244,241,234,.55);font-weight:400;font-size:12px;text-decoration:underline}
a{color:#1FD18A}
`;

/** Aviso curto do resultado; some sozinho. */
export function showNotice(message: string) {
  document.getElementById(HOST_ID)?.remove();
  const host = document.createElement("div");
  host.id = HOST_ID;
  host.attachShadow({ mode: "open" }).innerHTML = `<style>${CSS}</style><div class="card" role="status"><div class="brand">+Ctrl</div>${esc(message)}</div>`;
  document.documentElement.appendChild(host);
  window.setTimeout(() => host.remove(), 6000);
}

/** Cartão no canto da página. Só resolve quando a pessoa escolhe; fechar ou ignorar não envia nada. */
export function showOverlay(d: Detected, connected: boolean): Promise<{ action: "register" | "later" | "never"; edited: Edited }> {
  document.getElementById(HOST_ID)?.remove();
  const host = document.createElement("div");
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: "open" });
  const category = categorize(`${d.store} ${d.item}`, -d.amount);
  root.innerHTML = `<style>${CSS}</style>
    <div class="card" role="dialog" aria-label="+Ctrl Extension">
      <div class="brand">+Ctrl</div>
      <h2>Registrar esta compra no +Ctrl?</h2>
      <p class="sub">${esc(d.store)} · ${esc(d.item)}</p>
      ${connected ? `
        <label for="amount">Valor (R$)</label>
        <input id="amount" data-field="amount" inputmode="decimal" value="${brl(d.amount)}">
        <label for="category">Categoria</label>
        <select id="category" data-field="category">${CATEGORIES.map((c) => `<option value="${esc(c)}"${c === category ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>
        <p class="err" data-error hidden>Valor inválido</p>`
      : `<p class="sub">Conecte a extensão no <a href="${PANEL_URL}" target="_blank" rel="noopener">painel do +Ctrl</a> (Compras online) para registrar esta compra.</p>`}
      <div class="row">
        ${connected ? `<button class="primary" data-action="register">Registrar</button>` : ""}
        <button class="ghost" data-action="later">Agora não</button>
      </div>
      <button class="link" data-action="never">Nunca neste site</button>
    </div>`;
  document.documentElement.appendChild(host);

  return new Promise((resolve) => {
    const done = (action: "register" | "later" | "never", edited: Edited) => { host.remove(); resolve({ action, edited }); };
    root.querySelector('[data-action="later"]')!.addEventListener("click", () => done("later", d));
    root.querySelector('[data-action="never"]')!.addEventListener("click", () => done("never", d));
    root.querySelector('[data-action="register"]')?.addEventListener("click", () => {
      const amount = parseBRL((root.querySelector('[data-field="amount"]') as HTMLInputElement).value);
      if (amount === null) { (root.querySelector("[data-error]") as HTMLElement).hidden = false; return; }
      done("register", { ...d, amount, category: (root.querySelector('[data-field="category"]') as HTMLSelectElement).value });
    });
  });
}
