/** Ano de exemplo para a prévia do recap. Pessoa e valores fictícios, no mesmo formato das fotos mensais. */
import { RECAP_YEAR, type RecapSnapshot } from "./recap";

const pad = (n: number) => String(n).padStart(2, "0");
const CARD = [1180, 2120, 3460, 1290, 1730, 640, 2280, 1370, 910, 1450, 2690, 3140];
const LIGHT = [214, 231, 198, 172, 149, 138, 142, 151, 166, 183, 197, 222];
const SHOPS: [string, number][] = [["Mercado Livre", 129.9], ["Amazon", 84.5], ["Shopee", 46.7], ["Mercado Livre", 212], ["Magalu", 389], ["Mercado Livre", 58.4], ["Amazon", 149.9]];

export const SAMPLE_NAME = "Marina";
export const sampleYear = (year = RECAP_YEAR): RecapSnapshot[] => Array.from({ length: 12 }, (_, i) => {
  const month = `${year}-${pad(i + 1)}-01`;
  const sub = (id: string, name: string, value: number, day: number) => ({ id, name, value, frequency: "monthly", renewal_date: `${year}-01-${pad(day)}` });
  const inv = (id: string, name: string, type: string, invested: number, now: number, ticker: string | null = null) => ({
    id, name, type, ticker, institution: null, quantity: ticker ? 100 : null, avg_price: null, invested_amount: invested, current_amount: now, rate_mode: null, rate_value: null, start_date: `${year - 1}-03-01`, maturity_date: null,
  });
  return {
    month,
    data: {
      salary: { work: "clt", pays: [{ amount: 7200, when: { on: "fifth" } }], varies: false, months: { [`${year}-12`]: 10800 } },
      subscriptions: [
        sub("netflix", "Netflix", i < 4 ? 44.9 : 59.9, 8), sub("spotify", "Spotify", 23.9, 12), sub("icloud", "iCloud+", 14.9, 3), sub("youtube", "YouTube +Premium", 26.9, 21),
        ...(i >= 2 ? [sub("chatgpt", "ChatGPT", 104.9, 15)] : []), ...(i < 8 ? [sub("disney", "Disney+", 46.9, 19)] : []), ...(i < 5 ? [sub("canva", "Canva", 34.9, 25)] : []),
        sub("prime", "Prime Video", 19.9, 5),
      ],
      bills: [{ id: `b${i}`, card_id: null, card_name: "Nubank", reference_month: month, amount: CARD[i], due_date: `${year}-${pad(i + 1)}-10`, is_paid: true }],
      fixed: [["aluguel", "Aluguel", 1850], ["internet", "Internet", 119.9], ["academia", "Academia", 129.9]].map(([id, name, amount]) => ({
        id: String(id), name: String(name), amount: Number(amount), category: "Moradia", due_day: 5, varies: false, card_id: null, start_month: `${year}-01-01`, end_month: null,
      })).concat({ id: "luz", name: "Luz", amount: LIGHT[i], category: "Contas da casa", due_day: 14, varies: true, card_id: null, start_month: `${year}-01-01`, end_month: null }),
      installments: i < 10 ? [{ id: "tv", card_id: null, card_name: null, name: "Notebook", installment_value: 312.5, total_installments: 10, current_installment: i + 1, due_day: 17, start_date: `${year}-01-17`, is_active: true }] : [],
      loans: [{ id: "moto", name: "Empréstimo", installment_value: 412.5, due_day: 22, start_date: `${year - 1}-06-22`, total_installments: 24, paid_installments: i + 7 }],
      purchases: SHOPS.slice(0, 2 + ((i * 3) % 5) + (i === 10 ? 2 : 0)).map(([store, amount], k) => ({
        id: `p${i}-${k}`, store, item: "", amount: Math.round(amount * (1 + ((i + k) % 4) * 0.12) * 100) / 100, purchased_on: `${year}-${pad(i + 1)}-${pad(4 + k * 3)}`, kind: "purchase" as const, billing_cycle: null, category: "Outros", url: null, source: "manual" as const,
      })),
      investments: [inv("cdb", "CDB", "cdb", 4000 + i * 450, 4100 + i * 498), inv("petr", "PETR4", "acao", 2600, 2450 + [0, 90, -60, 140, 260, 210, 330, 480, 420, 610, 690, 820][i] + i * 160, "PETR4")],
      trades: i % 2 ? [{ investment_id: "petr", side: "buy" as const, traded_on: `${year}-${pad(i + 1)}-11`, quantity: 8, price: 36.8, fees: 0 }] : [],
      dreams: [{ name: "Viagem para o Japão", amount: 300, on: month }, ...(i % 3 === 0 ? [{ name: "Reserva de emergência", amount: 200, on: month }] : [])],
    },
  };
});
