// Site em português e inglês sem duplicar código.
//
// O código-fonte fica em português. No build, cada texto que tem tradução em i18n/en.json
// vira `(__en ? "English" : "Português")`. O idioma é lido uma vez, ao abrir a página
// (src/i18n/lang.ts); trocar de idioma recarrega a página.
//
// Texto novo sem tradução continua funcionando, só aparece em português nos dois idiomas.
// `npm run i18n:falta` lista o que ainda não tem inglês.
import fs from "node:fs";
import path from "node:path";
import MagicString from "magic-string";
import ts from "typescript";

const DICT = path.resolve(import.meta.dirname, "en.json");
/** Arquivos que não são traduzidos: tratam texto do banco, de extratos ou do próprio idioma. */
const SKIP = /\/src\/(i18n\/|integrations\/|lib\/statement\.ts|components\/LanguageSwitcher|pages\/UiPreview)|\.test\.|\.d\.ts$/;

/** Categorias gravadas no banco: nunca mudam com o idioma. Na tela, use tv() de @/i18n/values. */
export const STORED = new Set([
  "Moradia", "Contas da casa", "Internet e celular", "Transporte", "Saúde", "Educação", "Outros", "Mercado", "Restaurante",
  "Assinaturas", "Lazer", "Filhos e pets", "Alimentação", "Compras", "Renda", "Entradas", "Transferências", "Impostos e taxas",
  "Trabalho", "Pessoal", "Estudos", "Casa", "Financeiro", "Viagem", "Eletrônicos", "Eletrodomésticos", "Móveis", "Roupas",
  "Manutenção", "Óleo", "Pneu", "Lavagem", "Aluguel do veículo", "Pedágio ou estacionamento", "Ajudante", "Desconto ou multa",
  "Clientes", "Vendas no balcão", "Insumos", "Embalagens", "Aluguel", "Luz e internet", "Ferramentas", "Frete", "Divulgação", "Impostos",
]);

const unescape = (t) => t.replace(/&nbsp;/g, "\u00a0").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Texto de JSX como o React mostra: quebras de linha somem, espaços na mesma linha ficam. */
export const jsxText = (raw) => {
  const lines = raw.replace(/\r/g, "").split("\n");
  return lines.map((l, i) => {
    if (i > 0) l = l.replace(/^[ \t]+/, "");
    if (i < lines.length - 1) l = l.replace(/[ \t]+$/, "");
    return l;
  }).filter(Boolean).join(" ");
};
export const templateKey = (n) => n.templateSpans.reduce((s, x, i) => `${s}{${i}}${x.literal.text}`, n.head.text);
/** Procura o texto exato e, se não achar, sem os espaços das pontas (que são mantidos). */
export const find = (dict, file, text, loose) => {
  const exact = lookup(dict, file, text, loose);
  if (exact !== undefined) return exact;
  const core = text.trim();
  const en = core && core !== text ? lookup(dict, file, core, loose) : undefined;
  return en === undefined ? undefined : text.match(/^\s*/)[0] + en + text.match(/\s*$/)[0];
};
const quoteTpl = (t) => t.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

/** Este texto é um valor gravado (categoria ou registro de atividade), não um rótulo? */
const isStored = (n) => {
  for (let p = n.parent, i = 0; p && i < 6; p = p.parent, i++) {
    if (ts.isPropertyAssignment(p) && p.name.getText() === "action" && p.initializer.kind !== ts.SyntaxKind.JsxElement) return true;
    if (ts.isCallExpression(p) && /logCoupleActivity$/.test(p.expression.getText())) return true;
    if (ts.isJsxElement(p) || ts.isBlock(p)) break;
  }
  if (!ts.isStringLiteral(n) || !STORED.has(n.text)) return false;
  const p = n.parent;
  if (ts.isPropertyAssignment(p)) return /^(category|value)$/.test(p.name.getText());
  if (ts.isBinaryExpression(p)) return /^(===|!==|\?\?|\|\|)$/.test(p.operatorToken.getText());
  if (ts.isArrayLiteralExpression(p)) return p.elements.filter((e) => ts.isStringLiteral(e) && STORED.has(e.text)).length > 2;
  return ts.isCaseClause(p) || (ts.isCallExpression(p) && /\.(includes|eq|has|get)$/.test(p.expression.getText()));
};

export const isTechnical = (n) => {
  const p = n.parent;
  return ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || ts.isLiteralTypeNode(p) || ts.isEnumMember(p)
    || ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p)) && p.name === n)
    || (ts.isCallExpression(p) && p.expression.kind === ts.SyntaxKind.ImportKeyword)
    // valor de opção (<SelectItem value="...">) é gravado, não mostrado
    || (ts.isJsxAttribute(p) && p.name.getText() === "value" && /^(SelectItem|TabsTrigger|TabsContent|RadioGroupItem|ToggleGroupItem|option)$/.test(p.parent.parent.tagName.getText()))
    || (ts.isJsxAttribute(p) && /^(className|id|key|d|src|href)$/.test(p.name.getText()));
};

export const loadDict = () => JSON.parse(fs.readFileSync(DICT, "utf8"));

export const lookup = (dict, file, text, loose) => {
  const own = dict.files[file]?.[text];
  if (own !== undefined) return own;
  const all = dict.all[text];
  // Palavra solta em minúsculas pode ser um código interno: só vale se for texto de tela
  // ou se estiver em "soltas", no dicionário.
  return all !== undefined && (loose || dict.soltas.includes(text) || /[A-ZÀ-Ý\s]/.test(text)) ? all : undefined;
};

export const translate = (code, file, dict) => {
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const editsOf = (node) => {
    const out = [];
    const put = (n, text) => out.push([n.getStart(sf), n.getEnd(), text]);
    const visit = (n) => {
      if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
      if (ts.isJsxText(n)) {
        const shown = unescape(jsxText(n.text)), key = shown.trim();
        const en = key && lookup(dict, file, key, true);
        if (en === undefined || en === "") return;
        const pre = shown.match(/^\s*/)[0], post = shown.match(/\s*$/)[0];
        out.push([n.pos, n.end, `{(__en?${JSON.stringify(pre + en + post)}:${JSON.stringify(shown)})}`]);
        return;
      }
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        if (isTechnical(n) || isStored(n)) return;
        const text = ts.isJsxAttribute(n.parent) ? unescape(n.text) : n.text;
        const en = find(dict, file, text, ts.isJsxAttribute(n.parent) || ts.isConditionalExpression(n.parent));
        if (en === undefined) return;
        const both = `(__en?${JSON.stringify(en)}:${JSON.stringify(text)})`;
        put(n, ts.isJsxAttribute(n.parent) ? `{${both}}` : ts.isTaggedTemplateExpression(n.parent) ? n.getText(sf) : both);
        return;
      }
      if (ts.isTemplateExpression(n) && !ts.isTaggedTemplateExpression(n.parent)) {
        const en = isStored(n) ? undefined : find(dict, file, templateKey(n), true);
        if (en !== undefined) {
          const args = n.templateSpans.map((s) => apply(s.expression));
          const build = (t) => "`" + t.split(/(\{\d+\})/).map((c) => {
            const m = /^\{(\d+)\}$/.exec(c);
            return m && args[m[1]] !== undefined ? "${" + args[m[1]] + "}" : quoteTpl(c);
          }).join("") + "`";
          put(n, `(__en?${build(en)}:${build(templateKey(n))})`);
          return;
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(node);
    return out;
  };
  const apply = (node) => {
    const base = node.getStart(sf);
    let text = code.slice(base, node.getEnd());
    for (const [a, b, t] of editsOf(node).sort((x, y) => y[0] - x[0])) text = text.slice(0, a - base) + t + text.slice(b - base);
    return text;
  };
  return editsOf(sf);
};

export default function i18nPlugin() {
  let dict = loadDict();
  return {
    name: "maisctrl-i18n",
    enforce: "pre",
    configureServer(server) {
      server.watcher.add(DICT);
      server.watcher.on("change", (f) => {
        if (path.resolve(f) !== DICT) return;
        // O arquivo pode ser lido no meio da gravação: fica com o anterior até a próxima mudança.
        try { dict = loadDict(); } catch { return; }
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload" });
      });
    },
    transform(code, id) {
      const file = id.split("?")[0].replace(/\\/g, "/");
      const at = file.lastIndexOf("/src/");
      if (at < 0 || file.includes("/node_modules/") || !/\.tsx?$/.test(file) || SKIP.test(file)) return null;
      const s = new MagicString(code);
      const edits = translate(code, file.slice(at + 1), dict);
      for (const [a, b, t] of edits) s.overwrite(a, b, t);
      // Nomes de meses e dias do date-fns seguem o idioma.
      let dates = false;
      const loc = /import\s*\{\s*ptBR\s*\}\s*from\s*["']date-fns\/locale(?:\/pt-BR)?["'];?/.exec(code);
      if (loc) { s.overwrite(loc.index, loc.index + loc[0].length, `import { ptBR } from "@/i18n/dateLocale";`); dates = true; }
      if (!edits.length && !dates) return null;
      if (edits.length) s.prepend(`import { isEn as __en } from "@/i18n/lang";`);
      return { code: s.toString(), map: s.generateMap({ hires: true, source: id }) };
    },
  };
}
