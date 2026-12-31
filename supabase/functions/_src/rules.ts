// Avisos do celular fora do +Couple: o que dizer e quando. Só contas e textos, sem banco.
// Usa as mesmas contas do site e vira um arquivo só em ../app-alerts (ver main.ts).
import { cardMonth, shiftMonth, type CardActivity } from "../../../src/lib/cardMonth";
import { payDate, type IncomeSetup } from "../../../src/lib/income";
import { monthCharges, type MonthCharge, type MonthSources } from "../../../src/lib/monthTotal";
import type { Note } from "../_shared/push";

export const APP_KINDS = [
  "me_salary", "me_today", "me_summary", "me_closed", "me_more", "me_less", "me_over", "me_task", "me_debt", "me_invoice", "me_bestday", "me_limit", "me_lastpart",
  "me_pricier", "me_unused", "me_similar", "me_arrives", "me_return", "me_statement", "me_tip", "me_away",
  "sh_invite", "sh_due", "sh_paid", "sh_late", "sh_price", "sh_all", "sh_remind", "sh_left", "sh_pending",
  "in_target", "in_move", "in_week", "in_dividend", "in_exdate", "in_record", "in_goal", "in_contrib", "in_maturity", "in_market",
  "dr_goal", "dr_day", "dr_fuel", "dr_oil", "dr_bestday",
  "ac_login", "ac_plan", "ac_news", "ac_recap",
] as const;
export type AppKind = (typeof APP_KINDS)[number];
export type Alert = { kind: AppKind; note: Note };

export type Goals = { driver_day?: number; net_worth?: number; invest_day?: number; oil_km?: number };
export type ShareGroup = { id: string; name: string; owner: boolean; renewal_date: string; frequency: string; /** Parte da própria pessoa. */ mine: number; others: { id: string; name: string; paid: boolean }[]; /** O grupo já usou "marcar que paguei". */ tracked: boolean; pendingSince: string[] };
export type AssetRow = { id: string; name: string; ticker: string | null; qty: number; value: number; changePct: number | null; maturity: string | null; dividends: { exDate: string | null; paymentDate: string | null; rate: number }[] };
export type PurchaseRow = { id: string; store: string; item: string | null; amount: number; purchased_on: string; arrives_on: string | null; kind: string };
export type UserData = {
  id: string; sources: MonthSources; activity: CardActivity; cards: { id: string; name: string; closing_day: number | null; due_day: number | null; credit_limit: number | null }[];
  income: IncomeSetup | null; tasks: { title: string; due_date: string | null; completed: boolean; reminder_enabled?: boolean; reminder_date?: string | null }[]; owed: { person_name: string; amount: number; day: string | null }[];
  purchases: PurchaseRow[]; bankLast: string | null; seenOn: string | null; share: ShareGroup[]; assets: AssetRow[]; record: number; goals: Goals;
  runs: { work_date: string; km: number; earned: number; spent: number }[]; lastOil: string | null; driverOn: boolean; fuelDrop: { from: number; to: number } | null;
};

export const blank = (id: string): UserData => ({
  id, sources: { subscriptions: [], payments: [], bills: [], installments: [], purchases: [], fixed: [], fixedMonths: [], financings: [], loans: [], debts: [] },
  activity: { bills: [], installments: [], subscriptions: [], payments: [], fixed: [], fixedMonths: [] },
  cards: [], income: null, tasks: [], owed: [], purchases: [], bankLast: null, seenOn: null, share: [], assets: [], record: 0, goals: {}, runs: [], lastOil: null, driverOn: false, fuelDrop: null,
});

/** Um botão desligado vale sempre. Os do +Driver também pedem o interruptor dele, que começa desligado. */
export const pushWanted = (kind: string, off: string[], driverOn: boolean) => !off.includes(kind) && (!kind.startsWith("dr_") || driverOn);

const brl = (v: number, l: "pt" | "en" = "pt") => `R$ ${Number(v).toLocaleString(l === "pt" ? "pt-BR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const both = (v: number): [string, string] => [brl(v), brl(v, "en")];
const note = (pt: [string, string], en: [string, string], path: string, tag: string): Note => ({ pt: { title: pt[0], body: pt[1] }, en: { title: en[0], body: en[1] }, path, tag });
const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
export const addDays = (iso: string, n: number) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);
const between = (a: string, b: string) => Math.round((ms(b) - ms(a)) / 864e5);
const weekday = (iso: string) => new Date(ms(iso)).getUTCDay();
const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
const sum = (l: { value: number }[]) => Math.round(l.reduce((s, c) => s + c.value, 0) * 100) / 100;
const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayIn = (month: string, day: number) => `${month.slice(0, 7)}-${String(Math.min(day, new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate())).padStart(2, "0")}`;
const monthName = (iso: string, lang: string) => new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString(lang, { month: "long", timeZone: "UTC" });
const WEEK: [string, string][] = [["domingo", "Sunday"], ["segunda", "Monday"], ["terça", "Tuesday"], ["quarta", "Wednesday"], ["quinta", "Thursday"], ["sexta", "Friday"], ["sábado", "Saturday"]];
const FAMILIES: [string, string, RegExp][] = [
  ["vídeo", "video", /netflix|disney|prime video|hbo|\bmax\b|globoplay|paramount|apple tv|crunchyroll|mubi/i],
  ["música", "music", /spotify|deezer|apple music|youtube music|tidal|amazon music/i],
  ["nuvem", "cloud storage", /google one|icloud|dropbox|onedrive/i],
];
const TIPS: [string, string][] = [
  ["Antes de comprar parcelado, veja quanto do mês que vem já está comprometido.", "Before buying in installments, check how much of next month is already committed."],
  ["Assinatura anual só compensa se você usa o ano todo.", "A yearly plan only pays off if you use it all year."],
  ["Pagar a fatura inteira evita o juro mais caro que existe.", "Paying the whole card bill avoids the most expensive interest there is."],
  ["Guarde no dia em que o salário cai, não no que sobrar.", "Save on payday, not from what is left."],
  ["Revise os gastos fixos: um plano de celular menor vale o ano inteiro.", "Review fixed costs: a cheaper phone plan pays off all year."],
  ["Compra por impulso? Espere um dia antes de fechar.", "Impulse buy? Wait a day before paying."],
  ["Uma reserva de três meses de contas tira o peso de um imprevisto.", "Three months of bills saved takes the weight off surprises."],
  ["Use o cartão logo depois do fechamento: a conta demora mais a chegar.", "Use the card right after it closes: the bill takes longer to arrive."],
];

/** Os avisos agendados de uma pessoa. `open` e `close`: abertura e fechamento da bolsa. */
export const scheduled = (u: UserData, today: string, slot: "morning" | "evening" | "open" | "close", off: string[] = []): Alert[] => {
  const list: Alert[] = [];
  const add = (kind: AppKind, n: Note) => { if (pushWanted(kind, off, u.driverOn)) list.push({ kind, note: n }); };
  const day = +today.slice(8), wd = weekday(today), month = monthStart(today), portfolio = sum(u.assets);

  if (slot === "open" || slot === "close") {
    const listed = u.assets.filter((a) => a.ticker && a.qty > 0 && a.changePct != null);
    if (!listed.length) return list;
    const [v, ve] = both(portfolio);
    if (slot === "open") { add("in_market", note(["A bolsa abriu", `Sua carteira começa o dia em ${v}.`], ["The market is open", `Your portfolio starts the day at ${ve}.`], "/investimentos", "bolsa")); return list; }
    const total = sum(listed), change = total ? listed.reduce((s, a) => s + a.value * a.changePct!, 0) / total : 0;
    const pct = (n: number, l: string) => `${n > 0 ? "+" : ""}${n.toLocaleString(l, { maximumFractionDigits: 1 })}%`;
    add("in_market", note(["A bolsa fechou", `Seus ativos: ${pct(change, "pt-BR")} hoje. Carteira em ${v}.`], ["The market closed", `Your assets: ${pct(change, "en-US")} today. Portfolio at ${ve}.`], "/investimentos", "bolsa"));
    for (const a of listed.filter((x) => Math.abs(x.changePct!) >= 5).slice(0, 3))
      add("in_move", note([`${a.ticker} ${a.changePct! > 0 ? "subiu" : "caiu"} ${pct(Math.abs(a.changePct!), "pt-BR").slice(1)}`, "Movimento forte hoje."], [`${a.ticker} is ${a.changePct! > 0 ? "up" : "down"} ${pct(Math.abs(a.changePct!), "en-US").slice(1)}`, "A big move today."], "/investimentos", `ativo-${a.ticker}`));
    if (u.record > 0 && portfolio > u.record * 1.005) add("in_record", note(["Sua carteira bateu recorde", `${v}, o maior valor até hoje.`], ["Portfolio record", `${ve}, your highest so far.`], "/investimentos", "recorde"));
    const goal = u.goals.net_worth ?? 0;
    if (goal > 0 && portfolio >= goal && u.record < goal) add("in_goal", note(["Meta de patrimônio atingida!", `Você passou de ${brl(goal)}.`], ["Net worth goal reached!", `You are past ${brl(goal, "en")}.`], "/investimentos", "meta"));
    if (wd === 5) add("in_week", note(["Sua semana na bolsa", `Carteira em ${v}. Veja o que mais mexeu.`], ["Your week in the market", `Portfolio at ${ve}. See what moved.`], "/investimentos", "semana-bolsa"));
    return list;
  }

  if (slot === "evening") {
    const run = u.runs.find((r) => r.work_date === today);
    if (run && run.earned > 0) {
      const [g, ge] = both(run.earned), [c, ce] = both(run.spent), [l, le] = both(run.earned - run.spent);
      add("dr_day", note(["Resumo do seu dia", `Ganhou ${g}, gastou ${c}, sobrou ${l}.`], ["Your day", `Earned ${ge}, spent ${ce}, kept ${le}.`], "/corridas", "dia-driver"));
    }
    return list;
  }

  const charges = (m: string): MonthCharge[] => monthCharges(u.sources, m);
  const now = charges(month);
  const unpaidOn = (from: string, to: string) => [...new Set([monthStart(from), monthStart(to)])].flatMap((m) => charges(m)).filter((c) => !c.paid && local(c.dueDate) >= from && local(c.dueDate) <= to);

  if (u.income && u.income.pays.length) {
    const when = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, 1);
    const pays = u.income.pays.filter((p) => local(payDate(p.when, when)) === today);
    if (pays.length) { const [v, ve] = both(pays.reduce((s, p) => s + p.amount, 0)); add("me_salary", note(["Hoje cai o salário", `${v} previstos.`], ["Payday", `${ve} expected.`], "/dashboard", "salario")); }
  }
  const todays = unpaidOn(today, today);
  if (todays.length >= 2) add("me_today", note([`Hoje vencem ${todays.length} contas`, `Hoje saem ${brl(sum(todays))} em ${todays.length} contas.`], [`${todays.length} bills due today`, `${brl(sum(todays), "en")} across ${todays.length} bills.`], "/vencimentos", "hoje"));
  if (wd === 1) {
    const week = unpaidOn(today, addDays(today, 6));
    if (week.length) add("me_summary", note(["Sua semana", `${week.length} ${week.length === 1 ? "conta vence" : "contas vencem"}, ${brl(sum(week))} no total.`], ["Your week", `${week.length} ${week.length === 1 ? "bill" : "bills"} due, ${brl(sum(week), "en")} in total.`], "/vencimentos", "resumo"));
  }
  if (day === 1) {
    const last = shiftMonth(month, -1), a = charges(last), b = charges(shiftMonth(month, -2));
    const [total, before] = [sum(a), sum(b)];
    if (total > 0) add("me_summary", note([`Resumo de ${monthName(last, "pt-BR")}`, `${brl(total)} em ${a.length} lançamentos.`], [`${monthName(last, "en-US")} summary`, `${brl(total, "en")} across ${a.length} entries.`], "/dashboard", "resumo"));
    if (a.length && a.every((c) => c.paid)) add("me_closed", note(["Mês fechado com tudo pago", `Nenhuma conta de ${monthName(last, "pt-BR")} ficou para trás.`], ["Month closed, all paid", `No ${monthName(last, "en-US")} bill was left behind.`], "/dashboard", "fechado"));
    const diff = before > 0 ? Math.round(((total - before) / before) * 100) : 0;
    if (diff >= 10) add("me_more", note([`Você gastou ${diff}% a mais`, `${brl(total - before)} acima do mês anterior.`], [`You spent ${diff}% more`, `${brl(total - before, "en")} above the month before.`], "/dashboard", "comparacao"));
    if (diff <= -10) add("me_less", note([`Parabéns, gastou ${-diff}% a menos`, `${brl(before - total)} abaixo do mês anterior.`], [`Well done, ${-diff}% less`, `${brl(before - total, "en")} below the month before.`], "/dashboard", "comparacao"));
  }
  const earns = u.income ? (u.income.months[today.slice(0, 7)] ?? u.income.pays.reduce((s, p) => s + p.amount, 0)) : 0;
  if (day === 5 && earns > 0 && sum(now) > earns) add("me_over", note(["As contas passam da renda", `${brl(sum(now))} neste mês, ${brl(sum(now) - earns)} a mais do que entra.`], ["Bills exceed income", `${brl(sum(now), "en")} this month, ${brl(sum(now) - earns, "en")} more than you earn.`], "/dashboard", "renda"));

  const tasks = u.tasks.filter((t) => !t.completed && t.due_date?.slice(0, 10) === today);
  if (tasks.length) add("me_task", note([tasks.length === 1 ? "Tarefa de hoje" : `${tasks.length} tarefas hoje`, tasks.map((t) => t.title).slice(0, 3).join(", ")], [tasks.length === 1 ? "Today's task" : `${tasks.length} tasks today`, tasks.map((t) => t.title).slice(0, 3).join(", ")], "/tarefas", "tarefa"));
  // O lembrete marcado para antes do prazo. A tarefa que já é de hoje entrou no aviso de cima.
  for (const t of u.tasks.filter((t) => !t.completed && t.reminder_enabled && t.reminder_date?.slice(0, 10) === today && t.due_date?.slice(0, 10) !== today).slice(0, 3)) {
    const [, m, d] = t.due_date?.slice(0, 10).split("-") ?? [];
    add("me_task", note([`Lembrete: ${t.title}`, d ? `É para ${d}/${m}.` : "Você pediu para lembrar hoje."], [`Reminder: ${t.title}`, d ? `Due on ${m}/${d}.` : "You asked to be reminded today."], "/tarefas", `lembrete-${t.title.slice(0, 40)}`));
  }
  for (const d of u.owed.filter((o) => o.day === today).slice(0, 3))
    add("me_debt", note([`Dia de cobrar ${d.person_name}`, `${brl(d.amount)} a receber hoje.`], [`Time to collect from ${d.person_name}`, `${brl(d.amount, "en")} due to you today.`], "/dividas", `cobrar-${d.person_name.slice(0, 40)}`));

  for (const card of u.cards) {
    const closed = card.closing_day && today === addDays(dayIn(addDays(today, -1), card.closing_day), 1);
    // A fatura fechada vence no mês do fechamento se o dia vier depois; senão, no seguinte.
    const due = card.closing_day && card.due_day ? shiftMonth(monthStart(addDays(today, -1)), card.due_day > card.closing_day ? 0 : 1) : month;
    if (closed) {
      const m = cardMonth(card.id, u.activity, due);
      if (m.total > 0) add("me_invoice", note([`Fatura do ${card.name} fechou`, `${brl(m.total)}${card.due_day ? `, vence dia ${card.due_day}` : ""}.`], [`${card.name} bill closed`, `${brl(m.total, "en")}${card.due_day ? `, due on day ${card.due_day}` : ""}.`], "/cartoes", `fatura-${card.id}`));
      add("me_bestday", note([`Melhor dia para usar o ${card.name}`, "A fatura acabou de fechar: o que comprar agora só vence na próxima."], [`Best day to use ${card.name}`, "It just closed: purchases now fall on the next bill."], "/cartoes", `melhor-${card.id}`));
    }
    if (wd === 1 && card.credit_limit) {
      const used = cardMonth(card.id, u.activity, month).left, pct = Math.round((used / Number(card.credit_limit)) * 100);
      if (pct >= 90) add("me_limit", note([`Limite do ${card.name} quase no fim`, `${pct}% já está ocupado.`], [`${card.name} limit almost used`, `${pct}% is already taken.`], "/cartoes", `limite-${card.id}`));
    }
  }
  for (const i of u.sources.installments) {
    const n = (+today.slice(0, 4) - +i.start_date.slice(0, 4)) * 12 + +today.slice(5, 7) - +i.start_date.slice(5, 7) + 1;
    if (n === i.total_installments && today === dayIn(month, i.due_day))
      add("me_lastpart", note([`Última parcela: ${i.name}`, `Acabou! Sobram ${brl(Number(i.installment_value))} por mês.`], [`Last installment: ${i.name}`, `Done! ${brl(Number(i.installment_value), "en")} a month freed up.`], "/cartoes/parcelas", `parcela-${i.id}`));
  }
  const subs = u.sources.subscriptions;
  for (const s of subs) {
    if (s.next_value != null && Number(s.next_value) > Number(s.value) && between(today, s.renewal_date) === 10)
      add("me_pricier", note([`${s.name} vai ficar mais cara`, `De ${brl(Number(s.value))} para ${brl(Number(s.next_value))} em 10 dias.`], [`${s.name} is getting pricier`, `From ${brl(Number(s.value), "en")} to ${brl(Number(s.next_value), "en")} in 10 days.`], "/assinaturas", `preco-${s.id}`));
  }
  if (day === 15 && subs.length >= 2) {
    const s = [...subs].sort((a, b) => a.name.localeCompare(b.name))[+today.slice(5, 7) % subs.length];
    add("me_unused", note([`Você ainda usa ${s.name}?`, `São ${brl(Number(s.value))}. Vale conferir.`], [`Still using ${s.name}?`, `It is ${brl(Number(s.value), "en")}. Worth a check.`], "/assinaturas", "uso"));
  }
  if (day === 20) for (const [pt, en, re] of FAMILIES) {
    const same = subs.filter((s) => re.test(s.name));
    if (same.length >= 2) { add("me_similar", note([`${same.length} assinaturas de ${pt}`, `${same.map((s) => s.name).join(" e ")}: ${brl(sum(same.map((s) => ({ value: Number(s.value) }))))} juntas.`], [`${same.length} ${en} subscriptions`, `${same.map((s) => s.name).join(" and ")}: ${brl(sum(same.map((s) => ({ value: Number(s.value) }))), "en")} together.`], "/assinaturas", "parecidas")); break; }
  }
  for (const p of u.purchases) {
    const what = p.item || p.store;
    if (p.arrives_on === today) add("me_arrives", note(["Chega hoje", `${what}, da ${p.store}.`], ["Arriving today", `${what}, from ${p.store}.`], "/compras", `chega-${p.id}`));
    if (p.kind !== "subscription" && today === addDays(p.arrives_on ?? p.purchased_on, p.arrives_on ? 6 : 5))
      add("me_return", note(["Prazo de desistência acabando", `${what}: compra pela internet pode ser devolvida em até 7 dias do recebimento.`], ["Return window closing", `${what}: online purchases can usually be returned within 7 days of delivery.`], "/compras", `devolver-${p.id}`));
  }
  if (day === 3 && u.bankLast && between(u.bankLast, today) > 30) add("me_statement", note(["Hora de importar o extrato", "O último lançamento tem mais de um mês."], ["Time to import your statement", "The latest entry is over a month old."], "/extrato", "extrato"));
  if (wd === 3 && (subs.length || u.sources.fixed.length || u.cards.length)) {
    const [pt, en] = TIPS[Math.floor(ms(today) / 6048e5) % TIPS.length];
    add("me_tip", note(["Dica da semana", pt], ["Tip of the week", en], "/ctrl-ai", "dica"));
  }
  if (wd === 4 && u.seenOn && between(u.seenOn, today) >= 5) {
    const week = unpaidOn(today, addDays(today, 6));
    if (week.length) add("me_away", note([`${week.length} ${week.length === 1 ? "conta vence" : "contas vencem"} esta semana`, `Faz uns dias que você não abre o app. São ${brl(sum(week))}.`], [`${week.length} ${week.length === 1 ? "bill" : "bills"} due this week`, `You have not opened the app in a few days. ${brl(sum(week), "en")} in total.`], "/vencimentos", "sumido"));
  }

  for (const g of u.share) {
    const yearly = g.frequency === "yearly" || g.frequency === "annual";
    const due = (offset: number) => { const d = addDays(today, offset); return (yearly ? d.slice(5) === g.renewal_date.slice(5, 10) : d === dayIn(d, +g.renewal_date.slice(8, 10))); };
    if (!g.owner && due(1)) add("sh_due", note([`Sua parte de ${g.name} vence amanhã`, `${brl(g.mine)}.`], [`Your ${g.name} share is due tomorrow`, `${brl(g.mine, "en")}.`], "/divididas", `parte-${g.id}`));
    const late = g.others.filter((o) => !o.paid);
    if (g.tracked && due(-1)) {
      if (g.owner && late.length) add("sh_late", note([`${g.name}: falta gente pagar`, `${late.map((o) => o.name).join(", ")} ainda não ${late.length === 1 ? "marcou" : "marcaram"} o pagamento.`], [`${g.name}: still waiting`, `${late.map((o) => o.name).join(", ")} ${late.length === 1 ? "has" : "have"} not marked it paid.`], "/divididas", `atraso-${g.id}`));
      if (!g.owner && late.some((o) => o.id === u.id)) add("sh_remind", note([`Falta sua parte de ${g.name}`, `${brl(g.mine)} venceu ontem. Já pagou? Marque no app.`], [`Your ${g.name} share is pending`, `${brl(g.mine, "en")} was due yesterday. Paid it? Mark it in the app.`], "/divididas", `atraso-${g.id}`));
    }
    if (g.owner && g.pendingSince.some((s) => between(s, today) === 3)) add("sh_pending", note([`Convite de ${g.name} sem resposta`, "Já faz 3 dias. Vale mandar o link de novo."], [`${g.name} invite unanswered`, "It has been 3 days. Worth resending the link."], "/divididas", `convite-${g.id}`));
  }

  for (const a of u.assets) {
    for (const d of a.dividends) {
      if (a.qty <= 0) break;
      const [v, ve] = both(a.qty * d.rate);
      if (d.paymentDate?.slice(0, 10) === today) add("in_dividend", note([`Provento de ${a.ticker} caiu`, `Cerca de ${v}, pela sua quantidade de hoje.`], [`${a.ticker} dividend paid`, `About ${ve}, based on what you hold today.`], "/investimentos", `provento-${a.ticker}`));
      if (d.exDate?.slice(0, 10) === today) add("in_exdate", note([`Hoje é a data com de ${a.ticker}`, `Quem tem o ativo hoje recebe o provento (${v} para você).`], [`Today is ${a.ticker}'s record date`, `Holders today get the dividend (${ve} for you).`], "/investimentos", `datacom-${a.ticker}`));
    }
    const left = a.maturity ? between(today, a.maturity) : -1;
    if (left === 7 || left === 0) add("in_maturity", note([left ? `${a.name} vence em 7 dias` : `${a.name} vence hoje`, "Pense onde reaplicar."], [left ? `${a.name} matures in 7 days` : `${a.name} matures today`, "Plan where to reinvest."], "/investimentos", `vence-${a.id}`));
  }
  if (u.goals.invest_day && today === dayIn(month, u.goals.invest_day)) add("in_contrib", note(["Dia de aportar", "O dia que você escolheu para investir chegou."], ["Contribution day", "Today is the day you picked to invest."], "/investimentos", "aporte"));

  if (wd === 1 && u.runs.length >= 8) {
    const by = WEEK.map((_, i) => { const l = u.runs.filter((r) => weekday(r.work_date) === i); return { i, avg: l.length >= 2 ? l.reduce((s, r) => s + r.earned - r.spent, 0) / l.length : 0 }; }).sort((a, b) => b.avg - a.avg)[0];
    if (by.avg > 0) add("dr_bestday", note([`Seu melhor dia é ${WEEK[by.i][0]}`, `Média de ${brl(by.avg)} líquidos nas últimas semanas.`], [`Your best day is ${WEEK[by.i][1]}`, `Average of ${brl(by.avg, "en")} net over recent weeks.`], "/corridas", "melhor-dia"));
  }
  if (u.fuelDrop) add("dr_fuel", note(["Combustível baixou na sua cidade", `Média de ${brl(u.fuelDrop.from)} para ${brl(u.fuelDrop.to)}.`], ["Fuel got cheaper in your city", `Average went from ${brl(u.fuelDrop.from, "en")} to ${brl(u.fuelDrop.to, "en")}.`], "/corridas", "combustivel"));
  if (u.goals.oil_km && u.lastOil) {
    const km = u.runs.filter((r) => r.work_date > u.lastOil!).reduce((s, r) => s + r.km, 0), before = u.runs.filter((r) => r.work_date > u.lastOil! && r.work_date < addDays(today, -1)).reduce((s, r) => s + r.km, 0);
    if (km >= u.goals.oil_km && before < u.goals.oil_km) add("dr_oil", note(["Hora de trocar o óleo", `Você rodou ${Math.round(km).toLocaleString("pt-BR")} km desde a última troca.`], ["Time for an oil change", `${Math.round(km).toLocaleString("en-US")} km since the last one.`], "/corridas", "oleo"));
  }
  if (today.slice(5) === "12-15") add("ac_recap", note(["Seu Recap ficou pronto", "Veja como foi o seu ano."], ["Your Recap is ready", "See how your year went."], "/recap", "recap"));
  return list;
};

/** O celular toca uma vez só: o primeiro aviso dá o título e os outros entram embaixo. */
export const together = (list: Alert[], slot: string): Note | null => {
  if (!list.length) return null;
  const [first, ...rest] = list.map((a) => a.note);
  if (!rest.length) return first;
  const text = (l: "pt" | "en") => ({ title: first[l].title, body: [first[l].body, ...rest.map((n) => n[l].title)].join("\n") });
  return { pt: text("pt"), en: text("en"), path: first.path, tag: `app-${slot}` };
};

export type News = { kind: string; data: Record<string, unknown> };
/** O que acabou de acontecer. `list`: avisos do mesmo tipo, que saem em um só. */
export const newsNote = (list: News[]): Note | null => {
  if (!list.length) return null;
  const { kind, data } = list[list.length - 1], n = list.length, s = (k: string) => String(data[k] ?? ""), v = (k: string) => Number(data[k] ?? 0);
  const name = s("name"), who = s("who") || "Alguém";
  switch (kind) {
    case "sh_invite": return note([`${who} te chamou para dividir`, `${name}. Toque para ver o convite.`], [`${who} invited you to split`, `${name}. Tap to see the invite.`], s("path") || "/divididas", "convite");
    case "sh_joined": return note([`${who} aceitou o convite`, `Agora divide ${name} com você.`], [`${who} accepted the invite`, `Now splitting ${name} with you.`], "/divididas", "convite");
    case "sh_price": return note([`${name} mudou de valor`, `De ${brl(v("from"))} para ${brl(v("to"))} no total.`], [`${name} changed price`, `From ${brl(v("from"), "en")} to ${brl(v("to"), "en")} in total.`], "/divididas", `valor-${name.slice(0, 40)}`);
    case "sh_left": return note([`${who} saiu de ${name}`, data.owner ? "Há uma vaga no grupo e a divisão mudou." : "Sua parte pode ter mudado."], [`${who} left ${name}`, data.owner ? "There is a spot open and the split changed." : "Your share may have changed."], "/divididas", `saiu-${name.slice(0, 40)}`);
    case "sh_paid": return n === 1 && data.check ? note([`${who} disse que pagou`, `${name}. Confira e confirme.`], [`${who} says it's paid`, `${name}. Check and confirm.`], "/divididas", "pagou")
      : note([n > 1 ? `${n} pagamentos marcados` : `${who} pagou a parte`, name], [n > 1 ? `${n} payments marked` : `${who} paid their share`, name], "/divididas", "pagou");
    case "sh_ok": return note(["Pagamento confirmado", `Sua parte de ${name} está acertada.`], ["Payment confirmed", `Your ${name} share is settled.`], "/divididas", `parte-${name.slice(0, 40)}`);
    case "sh_no": return note(["Seu pagamento não foi confirmado", `${name}: quem é dono ainda não recebeu. Confira e marque de novo.`], ["Your payment was not confirmed", `${name}: the owner has not received it yet. Check and mark it again.`], "/divididas", `parte-${name.slice(0, 40)}`);
    case "sh_all": return note([`${name} está paga`, "Todo mundo pagou a sua parte. Aproveite!"], [`${name} is paid`, "Everyone paid their share. Enjoy!"], "/divididas", "pagou");
    case "in_target": return note([`${name} chegou no seu preço`, `Agora em ${brl(v("price"))}.`], [`${name} hit your target`, `Now at ${brl(v("price"), "en")}.`], "/investimentos", `alvo-${name}`);
    case "dr_goal": {
      const hit = v("total") >= v("goal");
      return note([hit ? "Meta do dia batida!" : "Falta pouco para a meta", hit ? `Você já fez ${brl(v("total"))} hoje.` : `Só mais ${brl(v("goal") - v("total"))}.`],
        [hit ? "Daily goal reached!" : "Almost at your goal", hit ? `You made ${brl(v("total"), "en")} today.` : `Just ${brl(v("goal") - v("total"), "en")} to go.`], "/corridas", "meta-dia");
    }
    case "ac_login": return note(["Entraram na sua conta em outro celular", "Se não foi você, troque a senha agora."], ["New phone signed in to your account", "If it was not you, change your password now."], "/conta/aparelhos", "login");
    case "ac_plan": return note(["O pagamento do plano não passou", "Atualize o cartão para não perder o +Premium."], ["Your plan payment failed", "Update your card to keep +Premium."], "/conta/plano", "plano");
    case "ac_news": return note(["Novidade no +Ctrl", name], ["New in +Ctrl", s("name_en") || name], "/changelog", "novidade");
    default: return null;
  }
};
