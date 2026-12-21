// Lista os textos em português que ainda não têm inglês em i18n/en.json.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { STORED, isTechnical, jsxText, loadDict, find, templateKey } from "./plugin.mjs";

const PT = /[áàâãéêíóôõúçÁÉÍÓÚÂÊÔÃÕÇ]|(^|[^\p{L}])(de|do|da|dos|das|em|para|pra|por|com|sem|que|seu|sua|mais|todos?|todas?|nenhum|ver|abrir|salvar|salvando|editar|excluir|adicionar|novo|nova|conta|contas|valor|data|nome|dia|dias|hoje|pago|paga|gastos?|fatura|parcelas?|escolha|cancelar|voltar|fechar|buscar|loja|compras?|carteira|metas?|marcar|remover|tipo|quando|usar|um|uma|ou|no|na|ao|se|foi|alterar|dados|enviar|erro|sair|entrar)(?=$|[^\p{L}])/iu;
const dict = loadDict(), out = {};
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  const p = path.posix.join(dir, e.name);
  if (e.isDirectory()) { if (!/integrations|\/i18n$/.test(p)) walk(p); return; }
  if (!/\.tsx?$/.test(p) || /\.test\.|\.d\.ts|UiPreview|components\/ui\/|statement\.ts|LanguageSwitcher/.test(p)) return;
  const sf = ts.createSourceFile(p, fs.readFileSync(p, "utf8"), ts.ScriptTarget.Latest, true, p.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const see = (raw, loose) => {
    if (find(dict, p, raw, loose) !== undefined) return;
    const t = raw.trim();
    if (!t || STORED.has(t) || !PT.test(t)) return;
    if (/^[\w./:#?=&%*,\[\]"$-]+$/.test(t) && !(loose || /^[A-Z][a-z]+$/.test(t)) || /(^|\s)(flex|absolute|relative|text-|rounded|px-|bg-)|url\(|https?:|wss:|data:image|^\[/.test(t)) return;
    (out[p] ??= new Set()).add(t);
  };
  (function v(n) {
    if (ts.isTypeNode(n) || ts.isImportDeclaration(n)) return;
    if (ts.isJsxText(n)) see(jsxText(n.text), true);
    else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !isTechnical(n)) see(n.text, false);
    else if (ts.isTemplateExpression(n)) see(templateKey(n), true);
    ts.forEachChild(n, v);
  })(sf);
});
walk("src");
let total = 0;
for (const [f, set] of Object.entries(out)) { console.log(`\n${f}`); for (const t of set) { total++; console.log(`  ${JSON.stringify(t)}`); } }
console.log(`\n${total} textos sem inglês`);
