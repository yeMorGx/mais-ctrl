/** Acha os ganhos do dia no texto que o OCR leu de um print. Sem rede: roda no aparelho da pessoa. Na dúvida, não preenche. */

/** Uma linha do print, com a altura da letra: o total do dia costuma ser o maior número da tela. */
export type TextLine = { text: string; height: number };
export type ReadEarning = { source: string; amount: number; units: number | null };
export type PrintReading = { state: "ok"; /** Dia escrito no print. */ date: string | null; earnings: ReadEarning[]; km: number | null; minutes: number | null };
/** "period": total de mais de um dia, ou sem dizer de que dia é. "days": prints de dias diferentes. */
export type Reading = PrintReading | { state: "period" | "days" | "unread" };

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** 99Food vem antes de 99. "99" sozinho só vale quando é a linha inteira, para não confundir com um valor. */
const APPS: [string, RegExp][] = [
  ["99food", /\b99 ?food\b/], ["99", /\b99 ?(app|pop|moto|motorista|entrega|taxi|pay)\b|^99$/], ["uber", /\buber\b/], ["indrive", /\bin ?drive(r)?\b/],
  ["ifood", /\bi ?food\b/], ["rappi", /\brappi\b/], ["keeta", /\bkeeta\b/], ["mercadolivre", /\bmercado (livre|envios)\b|\bmeli\b/],
  ["shopee", /\bshopee\b/], ["amazon", /\bamazon\b/], ["loggi", /\bloggi\b/], ["lalamove", /\blalamove\b/],
];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTH = `(${MONTHS.join("|")})[a-z]*\\.?`;

/** "R$ 1.234,56". O OCR às vezes lê o cifrão como S ou 5: aí só vale com os centavos. */
const money = (t: string) => [...t.matchAll(/r ?(?:\$ ?(\d{1,3}(?:\.\d{3})+|\d+)(,\d{2})?|[s5] ?(\d{1,3}(?:\.\d{3})+|\d+)(,\d{2}))(?![\d,.]*\d)/g)]
  .map((m) => ({ at: m.index, value: Number((m[1] ?? m[3]).replace(/\./g, "") + (m[2] ?? m[4] ?? "").replace(",", ".")) }))
  .filter((m) => m.value > 0 && m.value <= 20_000 && !/^ ?(\/|por )/.test(t.slice(m.at).replace(/^r ?[$s5] ?[\d.,]+/, "")));

const NOT_TOTAL = /saldo|meta\b|passageiro|cliente pagou|taxa|gorjeta|promoc|bonus|incentivo|desafio|combustivel|media|disponivel|sacar|transferi|ganhe\b|ate r|por hora|por km|dinheiro|\boff\b|cupom|desconto/;
const TOTAL = /\b(total|ganhos?|ganhou|recebeu|recebido|faturamento|faturou|rendimentos?|hoje|ontem)\b/;
const RANGE = new RegExp(`\\d{1,2}(/\\d{1,2}| (de )?${MONTH})? ?(-|–|—|a|ate) ?\\d{1,2}(/\\d{1,2}| (de )?${MONTH})|${MONTH} \\d{1,2} ?(-|–|—) ?`);

/** Dia escrito sem ano é o mais recente que já passou. Só do último ano. */
const dayOf = (d: number, m: number, y: number | null, today: string) => {
  const of = (year: number) => {
    const at = new Date(Date.UTC(year, m - 1, d, 12)), s = at.toISOString().slice(0, 10);
    return at.getUTCDate() === d && at.getUTCMonth() === m - 1 && s <= today && (Date.parse(`${today}T12:00:00Z`) - at.getTime()) / 86_400_000 <= 366 ? s : null;
  };
  const now = Number(today.slice(0, 4));
  return y ? of(y < 100 ? 2000 + y : y) : of(now) ?? of(now - 1);
};
const before = (today: string) => new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const datesIn = (t: string, today: string) => {
  const out: (string | null)[] = [];
  if (/\bhoje\b/.test(t)) out.push(today);
  if (/\bontem\b/.test(t)) out.push(before(today));
  for (const m of t.matchAll(/(?<![\d/,.])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g)) out.push(dayOf(+m[1], +m[2], m[3] ? +m[3] : null, today));
  for (const m of t.matchAll(new RegExp(`(?<![\\d,.])(\\d{1,2}) (?:de )?${MONTH}(?: (?:de )?(\\d{4}))?(?![a-z])`, "g"))) out.push(dayOf(+m[1], MONTHS.indexOf(m[2]) + 1, m[3] ? +m[3] : null, today));
  return out.filter((d): d is string => !!d);
};

/** O número só vale se for o único do tipo na tela, ou o único ao lado da palavra que o identifica. */
const only = (found: { value: number; sure: boolean }[]) => {
  for (const list of [found.filter((f) => f.sure), found]) {
    const values = [...new Set(list.map((f) => f.value))];
    if (values.length === 1) return values[0];
    if (values.length) return null;
  }
  return null;
};

/** Um pedaço de texto e onde ele está no print. */
export type Piece = TextLine & { x0: number; x1: number; y: number };
const COUNTED = /^(viagens|corridas|entregas|pedidos|pacotes)( (realizad|entregue|feit|concluid|finalizad)[ao]s)?$/;
/** O número costuma ficar longe do nome: na outra ponta da linha, ou em cima ou embaixo dele. Junta os dois: "12 viagens". */
export const pairCounts = (pieces: Piece[]): TextLine[] => {
  const used = new Map<Piece, string>();
  for (const l of pieces) {
    if (!COUNTED.test(plain(l.text))) continue;
    const gap = (n: Piece) => Math.abs(n.y - l.y), beside = (n: Piece) => gap(n) < l.height * 0.7, over = (n: Piece) => n.x0 < l.x1 && n.x1 > l.x0 && gap(n) < l.height * 3.2;
    const numbers = pieces.filter((n) => /^\d{1,3}$/.test(n.text.trim()) && !used.has(n) && (beside(n) || over(n))).sort((a, b) => gap(a) - gap(b));
    if (numbers[0]) used.set(numbers[0], plain(l.text));
  }
  return [...pieces].sort((a, b) => a.y - b.y).map((p) => ({ text: used.has(p) ? `${p.text.trim()} ${used.get(p)}` : p.text, height: p.height }));
};

/** A palavra que identifica o número está na linha dele ou na de cima, se a de cima não tiver um número próprio. */
const named = (t: string, above = "") => (/\d/.test(above) ? t : `${above} ${t}`);

/** Lê um print. */
export const readText = (lines: TextLine[], today: string): Reading => {
  const rows = lines.map((l) => ({ t: plain(l.text), h: l.height })).filter((l) => l.t);
  // Abas "Dia | Semana | Mês" aparecem sempre e não dizem qual está aberta.
  const tabs = (t: string) => [/\b(dia|diario|hoje)\b/, /\b(semana|semanal)\b/, /\b(mes|mensal)\b/].filter((r) => r.test(t)).length > 1 && !/\d/.test(t);
  const said = rows.filter((l) => !tabs(l.t));

  const found = said.flatMap((l, i) => money(l.t).map((m) => {
    const above = said[i - 1]?.t ?? "", lone = l.t.replace(/r ?[$s5] ?[\d.,]+/g, "").trim().length < 3;
    const label = lone && !money(above).length ? `${above} ${l.t}` : l.t;
    return { value: m.value, h: l.h, label, i };
  })).filter((m) => !NOT_TOTAL.test(m.label));
  if (!found.length) return { state: "unread" };

  const many = (t: string) => RANGE.test(t) || /\b(semana|semanal|mes|mensal|quinzena)\b/.test(t);
  const days = [...new Set(said.flatMap((l) => (RANGE.test(l.t) ? [] : datesIn(l.t, today))))];
  const wide = said.some((l) => many(l.t));
  // A tela traz hoje e a semana juntos: só serve o valor com "hoje" do lado.
  const near = found.filter((m) => datesIn(m.label, today).length === 1 && !many(m.label));
  let pool = found;
  if (wide || days.length > 1) { if (near.length !== 1) return { state: "period" }; pool = near; }
  else if (!days.length && !said.some((l) => /\b(do dia|diarios?|no dia)\b/.test(l.t))) return { state: "period" };

  const top = Math.max(...pool.map((m) => m.h)), big = pool.filter((m) => m.h >= top * 0.85), called = pool.filter((m) => TOTAL.test(m.label));
  const pick = [big, called, pool].map((l) => [...new Set(l.map((m) => m.value))]).find((v) => v.length === 1)?.[0];
  if (pick === undefined) return { state: "unread" };

  const all = said.map((l) => l.t).join("\n"), source = APPS.find(([, r]) => said.some((l) => r.test(l.t)))?.[0] ?? "outro";
  const partial = pool === near;
  const count = [...all.matchAll(/(?<![\d,.$])(\d{1,3}) (?:viage(?:m|ns)|corridas?|entregas?|pedidos?|pacotes?)\b/g), ...all.matchAll(/\b(?:viagens|corridas|entregas|pedidos|pacotes)\b[^\d\n]{0,14}\n?(\d{1,3})(?![\d.,:/]| ?(?:h|km|min|de)\b)/g)].map((m) => ({ value: Number(m[1]), sure: false })).filter((c) => c.value > 0);
  const km = said.flatMap((l, i) => [...l.t.matchAll(/(?<![\d,.$])(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))? ?km\b(?! ?\/)/g)].map((m) => ({ value: Number(`${m[1].replace(/\./g, "")}.${m[2] ?? 0}`), sure: /distancia|rodad|percorr|total/.test(named(l.t, said[i - 1]?.t)) }))).filter((k) => k.value > 0 && k.value <= 3000);
  const time = said.flatMap((l, i) => [...l.t.matchAll(/(?<![\d,.:])(\d{1,2}) ?h(?:oras?|rs?)?(?: ?e? ?(\d{1,2}) ?m(?:in(?:utos?)?)?\b| ?([0-5]\d)(?![\wº°:])|(?! ?(?:e )?[\dº°]|[a-z]))/g)].map((m) => ({ value: Number(m[1]) * 60 + Number(m[2] ?? m[3] ?? 0), sure: /online|on-line|tempo|conectad/.test(named(l.t, said[i - 1]?.t)) }))).filter((t) => t.value > 0 && t.value <= 1440);
  return {
    state: "ok", date: partial ? datesIn(near[0].label, today)[0] : days[0] ?? null,
    earnings: [{ source, amount: pick, units: partial ? null : only(count) }],
    // Com a semana na mesma tela, não dá para saber de quem são os km e as horas.
    km: partial ? null : only(km), minutes: partial ? null : only(time),
  };
};

/** Junta os prints mandados de uma vez. Dois prints do mesmo app no mesmo dia mostram o mesmo total: não soma. */
export const joinReadings = (all: Reading[]): { reading: Reading; /** Prints que não deram para usar. */ skipped: number } => {
  const ok = all.filter((r): r is PrintReading => r.state === "ok"), skipped = all.length - ok.length;
  if (!ok.length) return { reading: { state: all.some((r) => r.state === "period") ? "period" : "unread" }, skipped };
  const dates = [...new Set(ok.flatMap((r) => r.date ?? []))];
  if (dates.length > 1) return { reading: { state: "days" }, skipped };
  const earnings: ReadEarning[] = [];
  for (const e of ok.flatMap((r) => r.earnings)) {
    const same = earnings.find((x) => x.source === e.source && (e.source !== "outro" || x.amount === e.amount));
    if (!same) earnings.push({ ...e }); else if (same.amount !== e.amount) return { reading: { state: "unread" }, skipped }; else same.units ??= e.units;
  }
  // Km e horas de cada app são só uma parte do dia.
  const one = (v: (number | null)[]) => { const u = [...new Set(v.filter((x) => x !== null))]; return earnings.length === 1 && u.length === 1 ? u[0] : null; };
  return { reading: { state: "ok", date: dates[0] ?? null, earnings, km: one(ok.map((r) => r.km)), minutes: one(ok.map((r) => r.minutes)) }, skipped };
};
