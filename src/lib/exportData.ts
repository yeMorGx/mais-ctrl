import { supabase } from "@/integrations/supabase/client";
import { isEn } from "@/i18n/lang";
import { readSetup, usualTotal, WORK_LABEL } from "@/lib/income";
import { INVESTMENT_TYPES } from "@/lib/investments";
import { FUELS, SOURCES } from "@/lib/runs";

type Row = Record<string, unknown>;
/** Um bloco da planilha: tabela, título e colunas [campo, nome]. `owner`: campo com o dono ("" nas tabelas do Couple, que o banco já limita ao casal). */
type Block = { table: string; title: string; cols: [string, string][]; owner?: string };

const NAME: [string, string] = ["name", "Nome"];
const NOTES: [string, string] = ["notes", "Observações"];

export const BLOCKS: Block[] = [
  { table: "profiles", owner: "id", title: "Perfil", cols: [["full_name", "Nome"], ["email", "E-mail"], ["phone_number", "Telefone"], ["created_at", "Conta criada em"]] },
  { table: "subscriptions", title: "Assinaturas", cols: [NAME, ["value", "Valor"], ["frequency", "Frequência"], ["payment_method", "Pagamento"], ["renewal_date", "Próxima cobrança"], ["is_active", "Ativa"], ["plan_to_cancel", "Vai cancelar"], ["website", "Site"]] },
  { table: "subscription_payments", title: "Assinaturas pagas", cols: [["subscription_id", "Assinatura"], ["month", "Mês"], ["paid_at", "Pago em"]] },
  { table: "shared_subscriptions", owner: "", title: "Assinaturas divididas", cols: [NAME, ["total_value", "Valor total"], ["frequency", "Frequência"], ["payment_method", "Pagamento"], ["renewal_date", "Próxima cobrança"], ["is_active", "Ativa"]] },
  { table: "shared_subscription_partners", owner: "", title: "Assinaturas divididas: pessoas", cols: [["shared_subscription_id", "Assinatura"], NAME, ["email", "E-mail"], ["value", "Valor"], ["status", "Situação"]] },
  { table: "fixed_expenses", title: "Gastos fixos", cols: [NAME, ["category", "Categoria"], ["amount", "Valor"], ["due_day", "Dia do vencimento"], ["start_month", "Começa em"], ["end_month", "Termina em"]] },
  { table: "fixed_expense_months", title: "Gastos fixos pagos", cols: [["expense_id", "Gasto"], ["month", "Mês"], ["amount", "Valor"], ["paid_at", "Pago em"]] },
  { table: "driver_days", title: "Dias no +Driver", cols: [["work_date", "Data"], ["km", "Km"], ["minutes", "Minutos"], ["fuel", "Combustível"], ["fuel_price", "Preço do combustível"], ["km_per_liter", "Km por litro"]] },
  { table: "driver_earnings", title: "Ganhos no +Driver", cols: [["day_id", "Data"], ["source", "Origem"], ["label", "Nome"], ["amount", "Valor"], ["base", "Diária"], ["units", "Entregas"], ["unit_price", "Valor por entrega"], ["received_on", "Recebido em"]] },
  { table: "driver_costs", title: "Gastos no +Driver", cols: [["spent_on", "Data"], ["category", "Categoria"], ["amount", "Valor"], ["note", "Observações"]] },
  { table: "business_profiles", title: "Negócio", cols: [NAME, ["trade", "Atividade"], ["kind", "Tipo"], ["opened_on", "Abertura"], ["start_on", "Saldo informado em"], ["start_balance", "Saldo"], ["reserve", "Reserva"], ["billed_months", "Faturado antes do +Ctrl"], ["charge_note", "Fim da mensagem de cobrança"], ["pro_labore", "Pró-labore"], ["payroll_months", "Pró-labore em outros meses"], ["tax_mode", "Imposto"], ["tax_rate", "Alíquota (%)"]] },
  { table: "business_contracts", title: "Negócio: contratos", cols: [["client", "Cliente"], ["contact", "Contato"], ["phone", "Telefone"], ["amount", "Valor"], ["value_since", "Mesmo valor desde"], ["starts_on", "Começa em"], ["ends_on", "Termina em"], ["notice_days", "Aviso para sair (dias)"], ["issue_day", "Dia da nota"], ["pay_day", "Dia do pagamento"], ["paid_break", "Paga as férias"]] },
  { table: "business_saves", title: "Negócio: férias e 13º", cols: [["saved_on", "Data"], ["vacation", "Férias"], ["thirteenth", "13º"]] },
  { table: "business_entries", title: "Negócio: o que entra e sai", cols: [["kind", "Tipo"], ["title", "Nome"], ["detail", "Detalhe"], ["category", "Categoria"], ["amount", "Valor"], ["sold_on", "Data da venda"], ["due_on", "Vencimento"], ["paid_on", "Pago em"], ["phone", "Telefone"]] },
  { table: "business_fixed", title: "Negócio: contas fixas", cols: [NAME, ["category", "Categoria"], ["amount", "Valor"], ["due_day", "Dia do vencimento"], ["start_month", "Começa em"], ["end_month", "Termina em"]] },
  { table: "business_draws", title: "Negócio: retiradas", cols: [["drawn_on", "Data"], ["amount", "Valor"], ["note", "Observações"]] },
  { table: "business_swaps", title: "Negócio: contas trocadas", cols: [["swapped_on", "Data"], ["title", "Nome"], ["payer", "Quem pagou"], ["category", "Categoria"], ["amount", "Valor"], ["settled_on", "Acertado em"]] },
  { table: "business_months", title: "Negócio: meses enviados ao contador", cols: [["month", "Mês"], ["sent_on", "Enviado em"]] },
  { table: "user_cards", title: "Cartões", cols: [NAME, ["bank", "Banco"], ["last4", "Final"], ["network", "Bandeira"], ["closing_day", "Dia do fechamento"], ["due_day", "Dia do vencimento"], ["credit_limit", "Limite"]] },
  { table: "credit_card_bills", title: "Faturas", cols: [["card_name", "Cartão"], ["reference_month", "Mês"], ["amount", "Valor"], ["due_date", "Vencimento"], ["is_paid", "Paga"], NOTES] },
  { table: "card_installments", title: "Compras parceladas", cols: [NAME, ["card_name", "Cartão"], ["installment_value", "Valor da parcela"], ["total_value", "Valor total"], ["current_installment", "Parcela atual"], ["total_installments", "Total de parcelas"], ["start_date", "Início"]] },
  { table: "bank_transactions", title: "Extrato", cols: [["posted_on", "Data"], ["description", "Descrição"], ["amount", "Valor"], ["category", "Categoria"], ["source", "Origem"]] },
  { table: "web_purchases", title: "Compras online", cols: [["purchased_on", "Data"], ["store", "Loja"], ["item", "Item"], ["amount", "Valor"], ["currency", "Moeda"], ["category", "Categoria"], ["url", "Site"], ["arrives_on", "Chega em"]] },
  { table: "debts", title: "Dívidas entre pessoas", cols: [["type", "Tipo"], ["person_name", "Pessoa"], ["debt_name", "Nome"], ["total_value", "Valor total"], ["payment_date", "Vencimento"], ["is_paid", "Paga"], ["description", "Descrição"]] },
  { table: "loans", title: "Empréstimos", cols: [NAME, ["lender", "Instituição"], ["total_amount", "Valor total"], ["installment_value", "Valor da parcela"], ["paid_installments", "Parcelas pagas"], ["total_installments", "Total de parcelas"], ["start_date", "Início"], NOTES] },
  { table: "loan_payments", title: "Empréstimos: parcelas pagas", cols: [["loan_id", "Empréstimo"], ["installment_number", "Parcela"], ["amount", "Valor"], ["paid_at", "Pago em"]] },
  { table: "financings", title: "Financiamentos", cols: [NAME, ["institution", "Instituição"], ["financed_amount", "Valor financiado"], ["installment_value", "Valor da parcela"], ["current_installment", "Parcela atual"], ["term_months", "Total de parcelas"], ["start_date", "Início"], NOTES] },
  { table: "financing_payments", title: "Financiamentos: parcelas pagas", cols: [["financing_id", "Financiamento"], ["installment_number", "Parcela"], ["amount_paid", "Valor"], ["paid_at", "Pago em"]] },
  { table: "investments", title: "Investimentos", cols: [NAME, ["type", "Tipo"], ["ticker", "Código"], ["institution", "Instituição"], ["quantity", "Quantidade"], ["avg_price", "Preço médio"], ["invested_amount", "Valor investido"], ["maturity_date", "Vencimento"], NOTES] },
  { table: "investment_trades", title: "Investimentos: compras e vendas", cols: [["investment_id", "Investimento"], ["side", "Tipo"], ["traded_on", "Data"], ["quantity", "Quantidade"], ["price", "Preço"], ["fees", "Taxas"]] },
  { table: "investment_targets", title: "Investimentos: metas", cols: [["type", "Tipo"], ["pct", "Porcentagem"]] },
  { table: "asset_watchlist", title: "Ativos favoritos", cols: [["symbol", "Código"]] },
  { table: "price_targets", title: "Alertas de preço", cols: [["symbol", "Código"], ["target_price", "Preço"], ["direction", "Direção"]] },
  { table: "tasks", title: "Tarefas", cols: [["title", "Nome"], ["description", "Descrição"], ["due_date", "Data"], ["completed", "Feita"]] },
  { table: "couple_bills", owner: "", title: "Contas do Couple", cols: [NAME, ["category", "Categoria"], ["amount", "Valor"], ["due_day", "Dia do vencimento"], ["start_month", "Começa em"], ["end_month", "Termina em"]] },
  { table: "couple_bill_months", owner: "", title: "Contas do Couple pagas", cols: [["bill_id", "Conta"], ["month", "Mês"], ["amount", "Valor"], ["paid_at", "Pago em"]] },
  { table: "couple_settlements", owner: "", title: "Acertos do Couple", cols: [["month", "Mês"], ["amount", "Valor"], ["created_at", "Data"]] },
  { table: "couple_incomes", owner: "member_id", title: "Sua renda no Couple", cols: [NAME, ["amount", "Valor"], ["recurrence", "Frequência"], ["received_on", "Data"]] },
  { table: "couple_dreams", owner: "", title: "Sonhos do Couple", cols: [NAME, ["target_amount", "Meta"], ["current_amount", "Guardado"], ["deadline", "Data"]] },
  { table: "couple_dream_contributions", owner: "member_id", title: "O que você guardou nos sonhos", cols: [["dream_id", "Sonho"], ["amount", "Valor"], ["contributed_on", "Data"], NOTES] },
  { table: "couple_wishes", owner: "member_id", title: "Seus desejos no Couple", cols: [["title", "Nome"], ["price", "Preço"], ["details", "Observações"], ["url", "Site"], ["given_at", "Ganhou em"]] },
  { table: "couple_places", owner: "", title: "Lugares do Couple", cols: [NAME, ["address", "Endereço"], ["url", "Link"], ["instagram", "Instagram"], ["price", "Preço"], ["note", "Observações"], ["visited_on", "Visitado em"], ["rating", "Nota"]] },
  { table: "couple_homes", owner: "", title: "Casa no mapa do Couple", cols: [["address", "Endereço"]] },
  { table: "couple_list_items", owner: "", title: "Compras da casa no Couple", cols: [NAME, ["qty", "Quantidade"], ["bought_on", "Comprado em"]] },
  { table: "couple_chores", owner: "", title: "Tarefas da casa no Couple", cols: [NAME, ["room", "Cômodo"], ["start_on", "Começou em"]] },
  { table: "user_work", title: "Seu trabalho no mapa", cols: [["lat", "Latitude"], ["lng", "Longitude"]] },
  { table: "couple_outings", owner: "", title: "Encontros do Couple", cols: [["title", "Nome"], ["scheduled_on", "Data"], ["amount", "Valor"]] },
  { table: "couple_events", owner: "", title: "Compromissos do Couple", cols: [["title", "Nome"], ["starts_on", "Data"], ["at_time", "Hora"], ["place", "Endereço"], ["note", "Observações"]] },
  { table: "couple_dates", owner: "", title: "Datas do Couple", cols: [["title", "Nome"], ["day", "Data"]] },
  { table: "couple_assets", owner: "", title: "Patrimônio do Couple", cols: [NAME, ["category", "Categoria"], ["value", "Valor"], NOTES] },
];

/** Campos que guardam um código interno. Só neles o código vira palavra: nome escrito pela pessoa não muda. */
const CODES = new Set(["type", "category", "side", "direction", "frequency", "recurrence", "payment_method", "status"]);
const WORDS: Record<string, string> = {
  monthly: "Mensal", yearly: "Anual", weekly: "Semanal", quarterly: "Trimestral", semiannual: "Semestral", once: "Uma vez",
  buy: "Compra", sell: "Venda", i_owe: "Você deve", they_owe: "Devem a você", credit: "Crédito", debit: "Débito",
  above: "Acima", below: "Abaixo", active: "Ativo", pending: "Pendente", accepted: "Aceito", declined: "Recusado",
  imovel: "Imóvel", veiculo: "Veículo", dinheiro: "Dinheiro guardado", eletronico: "Eletrônico", investimento: "Investimento",
  ...Object.fromEntries(INVESTMENT_TYPES.map((t) => [t.id, t.label])),
};

const RUN_WORDS: Record<string, Record<string, string>> = {
  source: Object.fromEntries(SOURCES.map((x) => [x.id, x.label])),
  fuel: Object.fromEntries(FUELS.map((x) => [x.value, x.label])),
  kind: { in: "Entrou", out: "Saiu", mei: "MEI", pj: "PJ", outro: "Outro" },
  tax_mode: { fator_r: "Simples, pelo fator R", fixed: "Alíquota informada" },
  payer: { owner: "Você", business: "O negócio" },
};

/** Valor pronto para a célula: número com vírgula, data no formato do Brasil, e nada que o Excel execute como fórmula. */
export const cell = (v: unknown, field = ""): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Sim" : "Não";
  if (typeof v === "number") return isEn ? String(v) : String(v).replace(".", ",");
  if (typeof v === "object") return cell(Object.entries(v).sort().map(([month, n]) => `${month.split("-").reverse().join("/")}: ${cell(Number(n))}`).join(", "));
  let s = (CODES.has(field) && WORDS[String(v)]) || RUN_WORDS[field]?.[String(v)] || String(v);
  const day = /^(\d{4})-(\d{2})-(\d{2})(T|$)/.exec(s);
  if (day) {
    if (day[4]) { const d = new Date(s); if (!Number.isNaN(d.getTime())) return d.toLocaleDateString(isEn ? "en-US" : "pt-BR"); }
    s = isEn ? `${Number(day[2])}/${Number(day[3])}/${day[1]}` : `${day[3]}/${day[2]}/${day[1]}`;
  }
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Junta os blocos numa planilha só. Bloco vazio não aparece. */
export const toCsv = (parts: { block: Pick<Block, "title" | "cols">; rows: Row[] }[]) =>
  "\uFEFF" + parts.filter((p) => p.rows.length).map(({ block, rows }) =>
    [cell(block.title), block.cols.map(([, label]) => cell(label)).join(";"), ...rows.map((r) => block.cols.map(([k]) => cell(r[k], k)).join(";"))].join("\r\n"),
  ).join("\r\n\r\n") + "\r\n";

const PAGE = 1000;
const readAll = async (b: Block, userId: string) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q = (supabase as any).from(b.table).select("*").range(from, from + PAGE - 1);
    const owner = b.owner ?? "user_id";
    if (owner) q = q.eq(owner, userId);
    if (!["investment_targets", "user_work"].includes(b.table)) q = q.order("id");
    const { data, error } = await q;
    // O Negócio pode ir ao ar antes de as tabelas dele existirem no banco.
    if (b.table.startsWith("business_") && (error?.code === "PGRST205" || error?.code === "42P01")) return rows;
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (data.length < PAGE) return rows;
  }
};

/** Pagamentos e compras guardam só o código do item. Na planilha vai o nome dele. */
const LINKS = ["subscription_id", "expense_id", "loan_id", "financing_id", "investment_id", "dream_id", "bill_id", "shared_subscription_id", "day_id"];
export const withNames = <T extends { rows: Row[] }>(parts: T[]): T[] => {
  const names = new Map(parts.flatMap((p) => p.rows.filter((r) => r.id && (r.name || r.work_date)).map((r) => [r.id, r.name ?? r.work_date] as const)));
  return parts.map((p) => ({ ...p, rows: p.rows.map((r) => LINKS.reduce((o, k) => (o[k] ? { ...o, [k]: names.get(o[k]) ?? "" } : o), r)) }));
};

/** A renda fica dentro das respostas do painel, não numa tabela própria. */
const readIncome = async (userId: string) => {
  const { data, error } = await supabase.from("user_dashboard_prefs").select("answers").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const setup = readSetup((data?.answers as Record<string, unknown> | null)?.salary);
  const cols: [string, string][] = [["what", "Mês"], ["amount", "Valor"], ["work", "Trabalho"]];
  const rows: Row[] = setup ? [
    { what: "Todo mês", amount: usualTotal(setup), work: WORK_LABEL[setup.work] },
    ...Object.entries(setup.months).sort().map(([month, amount]) => ({ what: `${month}-01`, amount })),
  ] : [];
  return { block: { title: "Renda", cols }, rows };
};

/** Todos os dados da pessoa numa planilha. Se uma parte falhar, falha tudo: nunca entrega arquivo incompleto. */
export const exportCsv = async (userId: string) => {
  const [income, ...tables] = await Promise.all([readIncome(userId), ...BLOCKS.map(async (block) => ({ block, rows: await readAll(block, userId) }))]);
  const [profile, ...rest] = tables;
  return toCsv([profile, income, ...withNames(rest)]);
};
