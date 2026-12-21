// Importação de extrato bancário (OFX e CSV). Tudo roda no navegador: o arquivo não sobe para lugar nenhum,
// só as linhas confirmadas pela pessoa são salvas.

export type StatementRow = {
  posted_on: string;            // AAAA-MM-DD
  description: string;
  amount: number;               // negativo = saída, positivo = entrada
  fitid: string | null;         // id do banco (OFX), quando existe
  category: string;
  hash: string;                 // identifica a linha para não importar duas vezes
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Categorias por palavra-chave. Simples de propósito: a pessoa vê e a gente não inventa o que não sabe. */
const RULES: [string, RegExp][] = [
  ["Alimentação", /ifood|rappi|restaurante|lanchonete|padaria|mercado(?! ?livre)|supermerc|atacad|hortifruti|acougue|pizzaria|burger|mc ?donald|starbucks/],
  ["Transporte", /uber|99 ?app|99pop|cabify|posto|combustivel|shell|ipiranga|estaciona|pedagio|sem parar|metro|onibus|bilhete unico/],
  ["Assinaturas", /netflix|spotify|disney|hbo|max\b|prime video|amazon prime|youtube|apple\.com|google one|icloud|crunchyroll|deezer|chatgpt|openai|claude|canva|notion|adobe|microsoft 365|globoplay|paramount/],
  ["Moradia", /aluguel|condominio|iptu|luz|energia|enel|cemig|copel|agua|sabesp|gas\b|internet|vivo|claro|tim\b|oi\b|net\b/],
  ["Saúde", /farmacia|drogaria|droga ?raia|drogasil|pague menos|hospital|clinica|laboratorio|plano de saude|unimed|amil|dentista/],
  ["Educação", /escola|faculdade|universidade|curso|udemy|alura|coursera|duolingo|livraria/],
  ["Lazer", /cinema|ingresso|steam|playstation|xbox|nintendo|show|teatro|viagem|hotel|airbnb|booking|latam|gol\b|azul\b/],
  ["Compras", /amazon|mercado ?livre|shopee|magalu|magazine|americanas|shein|aliexpress|renner|c&a|zara|netshoes/],
  ["Impostos e taxas", /iof|tarifa|anuidade|juros|multa|imposto|darf|receita federal/],
  ["Renda", /salario|pagamento de salario|folha|proventos|rendimento|dividendo|pro-?labore|reembolso/],
  ["Transferências", /pix|ted|doc\b|transferencia|transf\b/],
];
export const CATEGORIES = [...RULES.map((r) => r[0]), "Outros"];
export const categorize = (description: string, amount: number) => {
  const d = norm(description);
  for (const [cat, re] of RULES) if (re.test(d)) return amount > 0 && cat !== "Renda" && cat !== "Transferências" ? "Entradas" : cat;
  return amount > 0 ? "Entradas" : "Outros";
};

/** Hash estável (FNV-1a) de data + valor + descrição normalizada. */
const hashOf = (parts: (string | number)[]) => {
  let h = 0x811c9dc5;
  for (const ch of parts.join("|")) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
};

const finish = (posted_on: string, description: string, amount: number, fitid: string | null, seen: Map<string, number>): StatementRow => {
  const clean = description.replace(/\s+/g, " ").trim();
  const base = hashOf([posted_on, amount.toFixed(2), norm(clean), fitid ?? ""]);
  // Duas compras iguais no mesmo dia são lançamentos diferentes: ganham um número de ordem.
  const n = (seen.get(base) ?? 0) + 1;
  seen.set(base, n);
  return { posted_on, description: clean, amount, fitid, category: categorize(clean, amount), hash: n === 1 ? base : `${base}-${n}` };
};

/* ---------------- OFX ---------------- */

const ofxDate = (s: string) => {
  const m = s.match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
};
const ofxNumber = (s: string) => {
  const t = s.trim();
  // Bancos brasileiros mandam "-1234.56" ou "-1234,56".
  const n = Number(t.includes(",") && !t.includes(".") ? t.replace(",", ".") : t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}>([^<\\r\\n]*)`, "i"));
  return m ? m[1].trim() : "";
};

export const parseOFX = (text: string): { rows: StatementRow[]; account: string | null } => {
  const seen = new Map<string, number>();
  const rows: StatementRow[] = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  for (const b of blocks) {
    const body = b.split(/<\/STMTTRN>/i)[0];
    const date = ofxDate(tag(body, "DTPOSTED"));
    const amount = ofxNumber(tag(body, "TRNAMT"));
    if (!date || amount == null) continue;
    const desc = tag(body, "MEMO") || tag(body, "NAME") || "Sem descrição";
    rows.push(finish(date, desc.replace(/&amp;/g, "&"), amount, tag(body, "FITID") || null, seen));
  }
  const acct = tag(text, "ACCTID");
  const org = tag(text, "ORG");
  return { rows, account: [org, acct && (acct.length <= 12 ? `conta ${acct}` : `final ${acct.slice(-4)}`)].filter(Boolean).join(" ") || null };
};

/* ---------------- CSV ---------------- */

const splitCSV = (line: string, sep: string) => {
  const out: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === sep && !q) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
};

/** "1.234,56", "-R$ 1.234,56", "1234.56", "(50,00)". */
export const parseMoney = (raw: string): number | null => {
  let t = raw.replace(/[R$\s]/g, "");
  if (!t) return null;
  const neg = /^\(.*\)$/.test(t) || t.startsWith("-") || /-$/.test(t);
  t = t.replace(/[()+-]/g, "");
  if (t.includes(",") && t.includes(".")) t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (t.includes(",")) t = t.replace(",", ".");
  else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
};

const csvDate = (s: string) => {
  const t = s.trim();
  let m = t.match(/^(\d{2})[/.-](\d{2})[/.-](\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{2})[/.-](\d{2})[/.-](\d{2})$/);
  return m ? `20${m[3]}-${m[2]}-${m[1]}` : null;
};

export const parseCSV = (text: string): { rows: StatementRow[]; problem?: string } => {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], problem: "O arquivo está vazio ou só tem uma linha." };
  const sep = [";", ",", "\t"].map((s) => [s, (lines[0].match(new RegExp(s === "\t" ? "\t" : `\\${s}`, "g")) || []).length] as const).sort((a, b) => b[1] - a[1])[0][0];

  // Acha a linha de cabeçalho (alguns bancos põem texto antes) e as colunas pelo nome.
  let hi = lines.findIndex((l) => { const c = splitCSV(l, sep).map(norm); return c.some((x) => /data/.test(x)) && c.some((x) => /valor|credito|debito|entrada|saida/.test(x)); });
  const hasHeader = hi >= 0;
  if (!hasHeader) hi = -1;
  const head = hasHeader ? splitCSV(lines[hi], sep).map(norm) : [];
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));
  let iDate = hasHeader ? find(/^data|data (do )?lanc|data mov|data da compra|posted/) : 0;
  if (hasHeader && iDate < 0) iDate = find(/data/);
  let iDesc = hasHeader ? find(/descri|historico|lancamento|estabelecimento|memo|titulo|detalhe/) : 1;
  const iAmt = hasHeader ? find(/^valor|valor \(r|^amount|valor lanc/) : 2;
  const iCred = hasHeader ? find(/credito|entrada/) : -1;
  const iDeb = hasHeader ? find(/debito|saida/) : -1;
  if (iDate < 0 || (iAmt < 0 && iCred < 0 && iDeb < 0)) {
    return { rows: [], problem: "Não achei as colunas de data e valor. O arquivo precisa ter uma coluna de data e uma de valor (ou crédito e débito)." };
  }
  if (iDesc < 0) iDesc = head.findIndex((_, k) => k !== iDate && k !== iAmt && k !== iCred && k !== iDeb);

  const seen = new Map<string, number>();
  const rows: StatementRow[] = [];
  for (const line of lines.slice(hi + 1)) {
    const c = splitCSV(line, sep);
    const date = csvDate(c[iDate] ?? "");
    if (!date) continue;
    let amount: number | null = null;
    if (iAmt >= 0) amount = parseMoney(c[iAmt] ?? "");
    else {
      const cr = parseMoney(c[iCred] ?? "") ?? 0, de = parseMoney(c[iDeb] ?? "") ?? 0;
      amount = cr !== 0 || de !== 0 ? Math.abs(cr) - Math.abs(de) : null;
    }
    if (amount == null || amount === 0) continue;
    rows.push(finish(date, c[iDesc] || "Sem descrição", amount, null, seen));
  }
  return { rows, problem: rows.length ? undefined : "Não encontrei lançamentos válidos nesse arquivo." };
};

/** Lê o arquivo pelo formato. */
export const parseStatement = (name: string, text: string): { rows: StatementRow[]; account: string | null; problem?: string } => {
  if (/\.ofx$|\.qfx$/i.test(name) || /<OFX>|OFXHEADER/i.test(text.slice(0, 600))) {
    const r = parseOFX(text);
    return { ...r, problem: r.rows.length ? undefined : "Não encontrei lançamentos nesse arquivo OFX." };
  }
  const r = parseCSV(text);
  return { rows: r.rows, account: null, problem: r.problem };
};

/* ---------------- resumos ---------------- */

export const monthKey = (iso: string) => iso.slice(0, 7);
export const summarizeMonth = (rows: { amount: number; category: string }[]) => {
  const out = rows.filter((r) => r.amount < 0), inn = rows.filter((r) => r.amount > 0);
  const byCat = new Map<string, number>();
  for (const r of out) byCat.set(r.category, (byCat.get(r.category) || 0) + -r.amount);
  return {
    income: inn.reduce((s, r) => s + r.amount, 0),
    spent: out.reduce((s, r) => s - r.amount, 0),
    categories: [...byCat.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
  };
};

/** Descrições que se repetem em 3+ meses com valor parecido: candidatas a assinatura. */
export const recurring = (rows: { posted_on: string; description: string; amount: number }[]) => {
  const groups = new Map<string, { desc: string; months: Set<string>; amounts: number[] }>();
  for (const r of rows) {
    if (r.amount >= 0) continue;
    const key = norm(r.description).replace(/\d+/g, "").replace(/\b(compra|pagamento|debito|cartao|pix|enviado|no|em|de|do|da)\b/g, "").replace(/\s+/g, " ").trim().slice(0, 28);
    if (key.length < 3) continue;
    const g = groups.get(key) ?? { desc: r.description, months: new Set(), amounts: [] };
    g.months.add(monthKey(r.posted_on)); g.amounts.push(-r.amount);
    groups.set(key, g);
  }
  return [...groups.values()]
    .filter((g) => g.months.size >= 3 && Math.max(...g.amounts) - Math.min(...g.amounts) <= Math.max(...g.amounts) * 0.15)
    .map((g) => ({ description: g.desc, value: g.amounts.reduce((a, b) => a + b, 0) / g.amounts.length, months: g.months.size }))
    .sort((a, b) => b.value - a.value);
};
