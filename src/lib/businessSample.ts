import { addDays, addMonths, dateOf, type BizData, type BizEntry, type BizFixed } from "./business";

const BASE = "2027-06-18";
/** Negócio de exemplo (confeitaria fictícia). Serve aos testes e à demonstração; `today` desloca todas as datas. */
export const sampleBusiness = (today = BASE): BizData => {
  const shift = Math.round((dateOf(today).getTime() - dateOf(BASE).getTime()) / 86_400_000);
  const on = (monthDay: string) => addDays(`2027-${monthDay}`, shift);
  const id = (n: number) => `b1500000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const start_on = on("06-01"), first = start_on.slice(0, 7);

  const fixed = ([
    ["Aluguel da cozinha", "Aluguel", 850, "06-25"], ["Conta de luz", "Luz e internet", 264.9, "06-10"], ["Internet", "Luz e internet", 99.9, "06-08"],
    ["DAS do MEI", "Impostos", 82.05, "06-20"], ["Sistema de pedidos", "Ferramentas", 59.9, "06-22"], ["Canva Pro", "Ferramentas", 34.9, "06-04"],
  ] as const).map(([name, category, amount, day], i): BizFixed => ({
    id: id(100 + i), name, category, amount, due_day: Number(on(day).slice(8)), business_day: category === "Impostos", subscription: category === "Ferramentas", start_month: first, end_month: null,
  }));

  let n = 0;
  const entry = (kind: "in" | "out", title: string, detail: string | null, category: string, amount: number, due: string, paid: string | null, more: Partial<BizEntry> = {}): BizEntry => ({
    id: id(200 + n++), kind, title, detail, category, amount, sold_on: on(due), due_on: on(due), paid_on: paid && on(paid), phone: null,
    fixed_id: null, fixed_month: null, part: null, parts: null, receipt_path: null, ...more,
  });
  const paidFixed = (i: number, day: string) => entry("out", fixed[i].name, null, fixed[i].category, fixed[i].amount, day, day, { fixed_id: fixed[i].id, fixed_month: on(day).slice(0, 7) });

  const billed_months = Object.fromEntries([7200, 6850, 8900, 9400, 11300].map((v, i) => [addMonths(first, i - 5), v]));
  // No fim do ano o exemplo precisa também dos meses do começo, para o teto não ficar incompleto.
  for (let m = `${today.slice(0, 4)}-01`, i = 0; m < first; m = addMonths(m, 1), i++) billed_months[m] ??= [4200, 3900, 4400, 4100, 3800, 4000][i % 6];
  if (start_on.slice(8) !== "01") billed_months[first] = 3900;

  return {
    profile: { user_id: "", name: "Doce Marina", trade: "Confeitaria", kind: "mei", opened_on: addDays(start_on, -900), start_on, start_balance: 2187.9, reserve: 1200, billed_months, charge_note: "Pix: chave de exemplo", same_income: false },
    entries: [
      entry("in", "Encomendas da Ana", "Doces para evento", "Clientes", 1530, "06-02", "06-02"),
      entry("in", "Vendas no balcão", "Primeira semana", "Vendas no balcão", 980, "06-05", "06-05"),
      entry("in", "Casamento Bia e Caio", "Primeira parte", "Clientes", 1450, "06-04", "06-04", { part: 1, parts: 2 }),
      entry("in", "Cafeteria do Largo", "Bolos da semana", "Clientes", 620, "06-08", "06-08"),
      entry("in", "Vendas no balcão", "Segunda semana", "Vendas no balcão", 1120, "06-12", "06-12"),
      entry("in", "Chá de bebê da Lia", null, "Clientes", 780, "06-16", "06-16"),
      entry("in", "Escola Girassol", "Festa junina", "Clientes", 480, "06-11", null),
      entry("in", "Aniversário da Helena", null, "Clientes", 260, "06-15", null),
      entry("in", "Cafeteria do Largo", "Bolos da semana", "Clientes", 620, "06-22", null),
      entry("in", "Casamento Bia e Caio", "Segunda parte", "Clientes", 1450, "06-25", null, { part: 2, parts: 2 }),
      entry("in", "Buffet Jardim", "40 minibolos", "Clientes", 1900, "07-09", null),
      entry("out", "Embalagens", null, "Embalagens", 318.5, "06-02", "06-02", { part: 1, parts: 2 }),
      paidFixed(5, "06-04"),
      entry("out", "Insumos", "Distribuidora", "Insumos", 1240, "06-07", "06-07"),
      paidFixed(2, "06-08"),
      paidFixed(1, "06-10"),
      entry("out", "Embalagens", null, "Embalagens", 318.5, "06-28", null, { part: 2, parts: 2 }),
    ],
    fixed,
    draws: [{ id: id(300), amount: 1000, drawn_on: on("06-05"), note: null }, { id: id(301), amount: 800, drawn_on: on("06-15"), note: null }],
    swaps: [
      { id: id(400), title: "Gás do ateliê", amount: 118, swapped_on: on("06-09"), payer: "owner", category: "Insumos", settled_on: null },
      { id: id(401), title: "Caixas para bolo", amount: 64.5, swapped_on: on("06-12"), payer: "owner", category: "Embalagens", settled_on: null },
      { id: id(402), title: "Farmácia", amount: 47.9, swapped_on: on("06-14"), payer: "business", category: "Outros", settled_on: null },
    ],
    sent: [1, 2, 3, 4].map((k) => ({ month: addMonths(first, -k - 1), sent_on: `${addMonths(first, -k)}-04` })),
  };
};
