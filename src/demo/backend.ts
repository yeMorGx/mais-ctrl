import { fits } from "../../supabase/functions/_shared/nearby";
import { sampleBusiness, samplePj } from "@/lib/businessSample";
/**
 * Backend falso do /demo: responde ao Supabase em memória, com dados totalmente fictícios.
 * Nada sai do navegador e nada é gravado no banco. Recarregar a página volta ao começo.
 * Só é instalado quando o endereço começa com /demo (ver install.ts).
 */
export const DEMO_USER_ID = "d3m0-0000-4000-8000-000000000001";
const PARTNER_ID = "d3m0-0000-4000-8000-000000000002";
const BIANCA_ID = "d3m0-0000-4000-8000-000000000003";
const COUPLE_ID = "d3m0-0000-4000-8000-0000000000c0";

type Row = Record<string, any>;
const uuid = (n: number) => `d3m0-${String(n).padStart(4, "0")}-4000-8000-000000000000`;
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const monthStart = (k = 0) => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth() + k, 1)); };
const day = (n: number, k = 0) => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth() + k, n)); };
/** O dia `n` que vem: neste mês ou, se já passou, no próximo. */
const next = (n: number) => (n >= new Date().getDate() ? day(n) : day(n, 1));
/** Já passou o dia `n` deste mês? As contas de antes de hoje aparecem pagas. */
const past = (n: number) => n < new Date().getDate();
const now = () => new Date().toISOString();

const base = (id: number) => ({ id: uuid(id), user_id: DEMO_USER_ID, created_at: `${monthStart(-7)}T12:00:00Z`, updated_at: now() });

/* ---- dados fictícios ---- */
const SEED: Record<string, Row[]> = {
  profiles: [
    { id: DEMO_USER_ID, full_name: "Marina Souza", email: "marina@exemplo.com", avatar_url: "/demo/marina.jpg", created_at: `${monthStart(-7)}T12:00:00Z` },
    { id: PARTNER_ID, full_name: "Rafael Lima", email: "rafael@exemplo.com", avatar_url: "/demo/rafael.jpg", created_at: `${monthStart(-7)}T12:00:00Z` },
    { id: BIANCA_ID, full_name: "Bianca Rocha", email: "bianca@exemplo.com", avatar_url: "/demo/bianca.jpg", created_at: `${monthStart(-7)}T12:00:00Z` },
  ],
  user_subscriptions: [{ ...base(1), user_id: DEMO_USER_ID, plan: "premium", status: "active", current_period_end: addDays(240) + "T00:00:00Z" }],
  // Sem papel de admin: o demo é público e não mostra o painel administrativo.
  user_roles: [],
  site_settings: [{ key: "development_banner", value: { enabled: false } }, { key: "free_year_cutoff", value: null }],
  plan_ticket_seen: [], // vazio: o ticket aparece a cada entrada, como em quem acabou de assinar
  user_dashboard_prefs: [{ user_id: DEMO_USER_ID, answers: { salary: { work: "clt", varies: false, months: {}, pays: [{ amount: 7200, when: { on: "fifth" } }] } }, layout: {} }],
  user_notification_preferences: [],
  subscriptions: [
    { ...base(10), name: "Netflix", value: 55.9, frequency: "monthly", renewal_date: next(3), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(11), name: "Spotify", value: 21.9, frequency: "monthly", renewal_date: next(5), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(12), name: "YouTube +Premium", value: 26.9, frequency: "monthly", renewal_date: next(17), is_active: true, payment_method: "credit", card_id: uuid(32), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(13), name: "iCloud+", value: 14.9, frequency: "monthly", renewal_date: next(10), is_active: true, payment_method: "credit", card_id: uuid(30), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(14), name: "Duolingo Super", value: 359.9, frequency: "yearly", renewal_date: next(26), is_active: true, payment_method: "credit", card_id: null, website: null, next_value: null, plan_to_cancel: true, trial_end_date: null, category: "Assinaturas" },
    { ...base(15), name: "ChatGPT Plus", value: 99.9, frequency: "monthly", renewal_date: next(27), is_active: true, payment_method: "credit", card_id: uuid(31), website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
  ],
  user_cards: [
    { ...base(30), name: "Nubank", bank: "Nubank", last4: "4821", network: "mastercard", format: "physical", kind: "credit", color: "roxo", pattern: "luz", closing_day: 3, due_day: 10, credit_limit: 6000, card_name: null },
    { ...base(31), name: "Itaú Black", bank: "Itaú", last4: "0917", network: "visa", format: "physical", kind: "credit", color: "preto", pattern: "relevo", closing_day: 20, due_day: 28, credit_limit: 9000 },
    { ...base(32), name: "Mercado Pago", bank: "Mercado Pago", last4: "3350", network: "mastercard", format: "virtual", kind: "credit", color: "azul", pattern: "liso", closing_day: 3, due_day: 15, credit_limit: 2500 },
  ],
  credit_card_bills: [
    { ...base(40), card_id: uuid(30), card_name: "Nubank", amount: 1284.37, due_date: day(10), reference_month: monthStart(), is_paid: past(10), paid_at: past(10) ? day(10) : null },
    { ...base(41), card_id: uuid(31), card_name: "Itaú Black", amount: 1642.9, due_date: day(28), reference_month: monthStart(), is_paid: past(28), paid_at: past(28) ? day(28) : null },
    ...[-1, -2, -3, -4, -5].flatMap((k, i) => [
      { ...base(50 + i), card_id: uuid(30), card_name: "Nubank", amount: [1510.2, 1192.4, 1731.9, 1388.1, 1240.6][i], due_date: day(10, k), reference_month: monthStart(k), is_paid: true, paid_at: day(10, k) },
      { ...base(60 + i), card_id: uuid(31), card_name: "Itaú Black", amount: [1180.5, 1420.8, 990.3, 1301.7, 1088.2][i], due_date: day(28, k), reference_month: monthStart(k), is_paid: true, paid_at: day(28, k) },
    ]),
  ],
  card_installments: [
    { ...base(70), name: "Geladeira Brastemp", card_id: uuid(30), card_name: "Nubank", installment_value: 219.9, total_value: 2638.8, total_installments: 12, current_installment: 5, due_day: 10, start_date: monthStart(-4), end_date: monthStart(7), is_active: true, alert_enabled: true, category: "Casa" },
    { ...base(71), name: "Notebook Lenovo", card_id: uuid(31), card_name: "Itaú Black", installment_value: 389, total_value: 3890, total_installments: 10, current_installment: 8, due_day: 28, start_date: monthStart(-7), end_date: monthStart(2), is_active: true, alert_enabled: true, category: "Eletrônicos" },
    { ...base(72), name: "Tênis Nike Revolution", card_id: uuid(30), card_name: "Nubank", installment_value: 89.9, total_value: 359.6, total_installments: 4, current_installment: 4, due_day: 10, start_date: monthStart(-3), end_date: monthStart(0), is_active: true, alert_enabled: true, category: "Lazer" },
  ],
  fixed_expenses: [
    { ...base(80), name: "Aluguel", category: "Moradia", amount: 1850, due_day: 5, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(81), name: "Enel (energia)", category: "Contas da casa", amount: 186.4, due_day: 14, varies: true, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(82), name: "Vivo Fibra", category: "Internet e celular", amount: 109.9, due_day: 20, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(83), name: "Smart Fit", category: "Saúde", amount: 119.9, due_day: 8, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
    { ...base(84), name: "Unimed", category: "Saúde", amount: 420, due_day: 26, varies: false, card_id: null, start_month: monthStart(-6), end_month: null },
  ],
  fixed_expense_months: [[80, 5], [81, 14], [82, 20], [83, 8], [84, 26]].filter(([, d]) => past(d)).map(([id, d], i) => ({ ...base(90 + i), expense_id: uuid(id), month: monthStart(), amount: null, paid_at: `${day(d)}T12:00:00Z` })),  financings: [],
  loans: [{ ...base(100), name: "Empréstimo pessoal", installment_value: 412.5, total_installments: 24, paid_installments: 9, due_day: 12, status: "active", institution: "Itaú", start_date: monthStart(-9) }],
  debts: [
    { ...base(110), type: "i_owe", person_name: "Carlos", debt_name: "Empréstimo de um amigo", total_value: 600, is_installment: false, installment_value: null, payment_date: addDays(9), is_paid: false, paid_at: null, alert_enabled: true },
    { ...base(111), type: "they_owe", person_name: "Júlia", debt_name: "Jantar", total_value: 180, is_installment: false, installment_value: null, payment_date: addDays(-3), is_paid: false, paid_at: null, alert_enabled: true },
  ],
  tasks: [
    { ...base(120), title: "Cancelar o teste do Disney+", completed: false, due_date: addDays(3), priority: "medium", category: "Pessoal" },
    { ...base(121), title: "Comparar planos de internet", completed: false, due_date: addDays(8), priority: "low", category: "Casa" },
    { ...base(122), title: "Revisar gastos do cartão", completed: true, due_date: addDays(-2), priority: "high", category: "Financeiro" },
  ],
  web_purchases: [
    { ...base(130), store: "Mercado Livre", item: "Fone JBL Tune 520BT", amount: 229.9, purchased_on: addDays(-2), kind: "purchase", billing_cycle: null, category: "Compras", url: null, source: "manual" },
    { ...base(131), store: "Amazon", item: "Livro de receitas", amount: 54.9, purchased_on: addDays(-6), kind: "purchase", billing_cycle: null, category: "Educação", url: null, source: "extension" },
    { ...base(132), store: "Shopee", item: "Capa para celular", amount: 49.9, purchased_on: monthStart(-1), kind: "purchase", billing_cycle: null, category: "Compras", url: null, source: "extension" },
  ],
  investments: [
    { ...base(140), name: "PETR4", type: "acao", ticker: "PETR4", institution: "XP", quantity: 100, avg_price: 31.2, invested_amount: null, current_amount: null, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
    { ...base(141), name: "HGLG11", type: "fii", ticker: "HGLG11", institution: "XP", quantity: 20, avg_price: 158, invested_amount: null, current_amount: null, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
    { ...base(142), name: "CDB Banco Inter", type: "cdb", ticker: null, institution: "Inter", quantity: null, avg_price: null, invested_amount: 5000, current_amount: null, rate_mode: "cdi", rate_value: 110, start_date: addDays(-400), maturity_date: addDays(700) },
    { ...base(143), name: "Caixinha Nubank", type: "reserva", ticker: null, institution: "Nubank", quantity: null, avg_price: null, invested_amount: 2000, current_amount: 2000, rate_mode: null, rate_value: null, start_date: null, maturity_date: null },
  ],
  investment_trades: [
    { ...base(150), investment_id: uuid(140), side: "buy", traded_on: "2026-02-10", quantity: 100, price: 31.2, fees: 0, estimated: false },
    { ...base(151), investment_id: uuid(141), side: "buy", traded_on: "2026-03-05", quantity: 20, price: 158, fees: 0, estimated: false },
    { ...base(152), investment_id: uuid(142), side: "buy", traded_on: addDays(-400), quantity: 1, price: 5000, fees: 0, estimated: true },
    { ...base(153), investment_id: uuid(143), side: "buy", traded_on: addDays(-200), quantity: 1, price: 2000, fees: 0, estimated: true },
  ],
  couples: [{ id: COUPLE_ID, owner_id: DEMO_USER_ID, partner_id: PARTNER_ID, couple_name: "Marina e Rafael", status: "active", cover_path: "/demo/casal.jpg", cover_y: 50, started_at: day(12, -27), created_at: `${monthStart(-14)}T12:00:00Z`, updated_at: now() }],
  couple_split: [{ couple_id: COUPLE_ID, mode: "income", owner_pct: 60, date_budget: 500, updated_at: now() }],
  couple_bills: [
    { ...base(200), couple_id: COUPLE_ID, name: "Aluguel", category: "Moradia", amount: 1850, due_day: 5, varies: false, start_month: monthStart(-6), end_month: null, every_months: 1, payer: DEMO_USER_ID, split: null, owner_pct: null, source_id: null, website: null, created_by: DEMO_USER_ID },
    { ...base(201), couple_id: COUPLE_ID, name: "Luz", category: "Contas da casa", amount: 210, due_day: 14, varies: true, start_month: monthStart(-6), end_month: null, every_months: 1, payer: null, split: null, owner_pct: null, source_id: null, website: null, created_by: PARTNER_ID },
    { ...base(202), couple_id: COUPLE_ID, name: "Internet", category: "Internet e celular", amount: 109.9, due_day: 20, varies: false, start_month: monthStart(-6), end_month: null, every_months: 1, payer: PARTNER_ID, split: null, owner_pct: null, source_id: null, website: null, created_by: PARTNER_ID },
    { ...base(203), couple_id: COUPLE_ID, name: "Mercado", category: "Mercado", amount: 620.4, due_day: 12, varies: false, start_month: monthStart(), end_month: monthStart(), every_months: 1, payer: DEMO_USER_ID, split: null, owner_pct: null, source_id: null, website: null, created_by: DEMO_USER_ID },
  ],
  couple_bill_months: [{ ...base(210), couple_id: COUPLE_ID, bill_id: uuid(200), month: monthStart(), amount: null, paid_at: `${day(5)}T12:00:00Z`, paid_by: DEMO_USER_ID }, { ...base(211), couple_id: COUPLE_ID, bill_id: uuid(202), month: monthStart(), amount: null, paid_at: `${day(20)}T12:00:00Z`, paid_by: PARTNER_ID }],
  couple_incomes: [
    { ...base(220), couple_id: COUPLE_ID, member_id: DEMO_USER_ID, name: "Salário", amount: 7200, recurrence: "monthly", received_on: null },
    { ...base(221), couple_id: COUPLE_ID, member_id: PARTNER_ID, name: "Salário", amount: 5400, recurrence: "monthly", received_on: null },
  ],
  couple_settlements: [], couple_dreams: [
    { ...base(230), couple_id: COUPLE_ID, name: "Viagem para o Japão", target_amount: 18000, current_amount: 0, deadline: "2027-10-01", image_url: null, created_by: DEMO_USER_ID },
    { ...base(231), couple_id: COUPLE_ID, name: "Reserva de emergência", target_amount: 12000, current_amount: 0, deadline: null, image_url: null, created_by: PARTNER_ID },
  ],
  couple_dream_contributions: [
    { ...base(240), couple_id: COUPLE_ID, dream_id: uuid(230), member_id: DEMO_USER_ID, amount: 3000, contributed_on: addDays(-40) },
    { ...base(241), couple_id: COUPLE_ID, dream_id: uuid(230), member_id: PARTNER_ID, amount: 2200, contributed_on: addDays(-10) },
  ],
  couple_assets: [{ ...base(250), couple_id: COUPLE_ID, category: "veiculo", name: "Carro", value: 42000, created_by: DEMO_USER_ID }],
  couple_activities: [{ ...base(260), couple_id: COUPLE_ID, actor_id: PARTNER_ID, action: "pagou", entity: "bill", entity_id: uuid(202), metadata: { name: "Internet", amount: 109.9 }, created_at: now() }],
  couple_invites: [],
  // Só o que a Marina enxerga: o que o Rafael prepara para ela nunca chega aqui.
  couple_wishes: [
    { ...base(400), couple_id: COUPLE_ID, member_id: PARTNER_ID, title: "Fone com cancelamento de ruído", kind: "tech", url: null, image_path: null, price: 899, details: "Preto", loved: true, given_at: null, given_by: null, opened_at: null },
    { ...base(401), couple_id: COUPLE_ID, member_id: PARTNER_ID, title: "Camisa de linho", kind: "style", url: null, image_path: null, price: 219.9, details: "Tamanho M, azul-claro", loved: false, given_at: null, given_by: null, opened_at: null },
    { ...base(402), couple_id: COUPLE_ID, member_id: PARTNER_ID, title: "Livro de receitas italianas", kind: "book", url: null, image_path: null, price: 89, details: null, loved: false, given_at: null, given_by: null, opened_at: null },
    { ...base(403), couple_id: COUPLE_ID, member_id: PARTNER_ID, title: "Tênis de corrida", kind: "sport", url: null, image_path: null, price: 549, details: "Número 42", loved: false, given_at: null, given_by: null, opened_at: null },
    { ...base(404), couple_id: COUPLE_ID, member_id: PARTNER_ID, title: "Moedor de café", kind: "home", url: null, image_path: null, price: 340, details: null, loved: false, given_at: null, given_by: null, opened_at: null },
    { ...base(405), couple_id: COUPLE_ID, member_id: DEMO_USER_ID, title: "Perfume de figo", kind: "beauty", url: null, image_path: null, price: 420, details: "100 ml", loved: true, given_at: null, given_by: null, opened_at: null },
    { ...base(406), couple_id: COUPLE_ID, member_id: DEMO_USER_ID, title: "Curso de cerâmica", kind: "outing", url: null, image_path: null, price: 260, details: "Sábado de manhã", loved: false, given_at: null, given_by: null, opened_at: null },
    { ...base(407), couple_id: COUPLE_ID, member_id: DEMO_USER_ID, title: "Luminária de leitura", kind: "home", url: null, image_path: null, price: 159, details: null, loved: false, given_at: now(), given_by: PARTNER_ID, opened_at: null },
  ],
  couple_gift_plans: [{ ...base(410), couple_id: COUPLE_ID, giver_id: DEMO_USER_ID, wish_id: uuid(401), title: "Camisa de linho", target: 219.9, saved: 130 }],
  couple_places: [
    { ...base(420), couple_id: COUPLE_ID, created_by: PARTNER_ID, name: "Rodízio japonês do bairro", kind: "eat", url: null, instagram: null, price: 260, note: "O Rafael viu no caminho do trabalho", lat: -23.5597, lng: -46.6352, address: "Liberdade, São Paulo", image_path: null, visited_on: null, rating: null, again: null },
    { ...base(421), couple_id: COUPLE_ID, created_by: PARTNER_ID, name: "Chapada dos Veadeiros", kind: "trip", url: null, instagram: null, price: 3200, note: "Três dias, em julho", lat: -14.1318, lng: -47.5175, address: "Alto Paraíso de Goiás, Goiás", image_path: null, visited_on: null, rating: null, again: null },
    { ...base(422), couple_id: COUPLE_ID, created_by: PARTNER_ID, name: "Jardim Botânico", kind: "visit", url: null, instagram: null, price: 0, note: null, lat: -23.6386, lng: -46.6222, address: "Avenida Miguel Estéfano, Água Funda, São Paulo", image_path: null, visited_on: null, rating: null, again: null },
    { ...base(423), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, name: "Cantina italiana", kind: "eat", url: null, instagram: null, price: 180, note: "Pedir a lasanha", lat: -23.5581, lng: -46.6462, address: "Bela Vista, São Paulo", image_path: null, visited_on: null, rating: null, again: null },
    { ...base(424), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, name: "Feira de antiguidades", kind: "visit", url: null, instagram: null, price: null, note: null, lat: null, lng: null, address: null, image_path: null, visited_on: null, rating: null, again: null },
    { ...base(425), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, name: "Pizzaria da esquina", kind: "eat", url: null, instagram: null, price: 110, note: null, lat: -23.5563, lng: -46.5985, address: "Mooca, São Paulo", image_path: null, visited_on: addDays(-24), rating: 5, again: true },
    { ...base(426), couple_id: COUPLE_ID, created_by: PARTNER_ID, name: "Paraty", kind: "trip", url: null, instagram: null, price: 1800, note: null, lat: -23.2178, lng: -44.7131, address: "Paraty, Rio de Janeiro", image_path: "/demo/casal.jpg", visited_on: addDays(-140), rating: 5, again: true },
    { ...base(427), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, name: "Museu do bairro", kind: "visit", url: null, instagram: null, price: 40, note: null, lat: -23.5856, lng: -46.6097, address: "Ipiranga, São Paulo", image_path: null, visited_on: addDays(-60), rating: 3, again: false },
  ],
  couple_place_votes: [
    { ...base(430), couple_id: COUPLE_ID, place_id: uuid(420), member_id: PARTNER_ID, want: true },
    { ...base(431), couple_id: COUPLE_ID, place_id: uuid(421), member_id: PARTNER_ID, want: true },
    { ...base(432), couple_id: COUPLE_ID, place_id: uuid(422), member_id: PARTNER_ID, want: true },
    { ...base(433), couple_id: COUPLE_ID, place_id: uuid(423), member_id: DEMO_USER_ID, want: true },
    { ...base(434), couple_id: COUPLE_ID, place_id: uuid(423), member_id: PARTNER_ID, want: true },
    { ...base(435), couple_id: COUPLE_ID, place_id: uuid(424), member_id: DEMO_USER_ID, want: true },
  ],
  couple_outings: [
    { ...base(440), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, place_id: uuid(423), title: "Cantina italiana", scheduled_on: addDays(4), at_time: "20:00:00", amount: 180, payer: PARTNER_ID, done_at: null },
    { ...base(441), couple_id: COUPLE_ID, created_by: PARTNER_ID, place_id: uuid(425), title: "Pizzaria da esquina", scheduled_on: addDays(-24), at_time: null, amount: 110, payer: DEMO_USER_ID, done_at: now() },
  ],
  couple_homes: [{ ...base(470), couple_id: COUPLE_ID, member_id: null, created_by: DEMO_USER_ID, lat: -23.5872, lng: -46.6821, address: "Itaim Bibi, São Paulo" }],
  // O par já ligou a dele: falta a visita aceitar.
  couple_where: [{ user_id: PARTNER_ID, couple_id: COUPLE_ID, with_id: DEMO_USER_ID, lat: -23.5874, lng: -46.6824, accuracy: 15 }],
  couple_events: [
    { ...base(460), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, member_id: null, title: "Aula de dança", starts_on: addDays(-19), ends_on: null, at_time: "19:30:00", repeats: "weekly", place: "Estúdio da praça", note: null, remind: 1 },
    { ...base(461), couple_id: COUPLE_ID, created_by: PARTNER_ID, member_id: PARTNER_ID, title: "Dentista", starts_on: addDays(3), ends_on: null, at_time: "10:00:00", repeats: "none", place: "Rua das Acácias, 40", note: "Levar o exame", remind: 1 },
    { ...base(462), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, member_id: DEMO_USER_ID, title: "Entrevista", starts_on: addDays(6), ends_on: null, at_time: "14:00:00", repeats: "none", place: null, note: null, remind: 0 },
    { ...base(463), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, member_id: null, title: "Casa dos pais", starts_on: addDays(11), ends_on: addDays(13), at_time: null, repeats: "none", place: null, note: "Levar a sobremesa", remind: 7 },
    { ...base(465), couple_id: COUPLE_ID, created_by: PARTNER_ID, member_id: null, title: "Volta a Paraty", starts_on: addDays(5), ends_on: null, at_time: null, repeats: "none", place: "Paraty", note: null, remind: 1 },
    { ...base(464), couple_id: COUPLE_ID, created_by: PARTNER_ID, member_id: null, title: "Revisão do carro", starts_on: addDays(0), ends_on: null, at_time: "17:00:00", repeats: "none", place: null, note: null, remind: null },
  ],
  couple_dates: [
    { ...base(450), couple_id: COUPLE_ID, created_by: DEMO_USER_ID, member_id: PARTNER_ID, title: "Aniversário do Rafael", day: `1995${addDays(19).slice(4)}`, yearly: true },
    { ...base(451), couple_id: COUPLE_ID, created_by: PARTNER_ID, member_id: DEMO_USER_ID, title: "Aniversário da Marina", day: `1996${addDays(131).slice(4)}`, yearly: true },
    { ...base(452), couple_id: COUPLE_ID, created_by: PARTNER_ID, member_id: null, title: "Show que compramos em maio", day: addDays(47), yearly: false },
  ],
  invites: [],
  shared_subscriptions: [
    { ...base(300), name: "Google One", total_value: 34.9, frequency: "monthly", split_mode: "equal", renewal_date: next(24), is_active: true, website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
    { ...base(301), user_id: PARTNER_ID, name: "Amazon Prime", total_value: 19.9, frequency: "monthly", split_mode: "custom", renewal_date: next(9), is_active: true, website: null, next_value: null, plan_to_cancel: false, trial_end_date: null, category: "Assinaturas" },
  ],
  shared_subscription_partners: [
    { ...base(310), shared_subscription_id: uuid(300), user_id: PARTNER_ID, name: "Rafael Lima", value: 17.45, status: "active", avatar_url: "/demo/rafael.jpg" },
    { ...base(311), shared_subscription_id: uuid(300), user_id: BIANCA_ID, name: "Bianca Rocha", value: 17.45, status: "active", avatar_url: "/demo/bianca.jpg" },
    { ...base(312), shared_subscription_id: uuid(301), user_id: DEMO_USER_ID, name: "Marina Souza", value: 9.95, status: "active", avatar_url: "/demo/marina.jpg" },
    { ...base(313), shared_subscription_id: uuid(301), user_id: BIANCA_ID, name: "Bianca Rocha", value: 9.95, status: "active", avatar_url: "/demo/bianca.jpg" },
  ],
  affiliates: [], commissions: [], payout_requests: [], referrals: [], changelog: [], changelog_reads: [], support_messages: [], support_contacts: [],
  chat_sessions: [], user_feedback: [], subscription_plans: [], bank_transactions: [], pluggy_items: [], pluggy_accounts: [], pluggy_transactions: [],
  price_targets: [], asset_watchlist: [], investment_targets: [], financing_payments: [], loan_payments: [], extension_tokens: [],
};

/* ---- Meu negócio: confeitaria de exemplo, ou trabalho PJ com localStorage "ctrl.demo.negocio" = "pj" ---- */
const asPj = () => { try { return localStorage.getItem("ctrl.demo.negocio") === "pj"; } catch { return false; } };
const biz = asPj() ? samplePj(addDays(0)) : sampleBusiness(addDays(0)), owned = <T extends object>(list: T[]): Row[] => list.map((x) => ({ ...x, user_id: DEMO_USER_ID }));
Object.assign(SEED, {
  business_profiles: [{ ...biz.profile, id: uuid(5000), user_id: DEMO_USER_ID }], business_entries: owned(biz.entries), business_fixed: owned(biz.fixed),
  business_contracts: owned(biz.contracts), business_saves: owned(biz.saves), business_draws: owned(biz.draws), business_swaps: owned(biz.swaps), business_months: owned(biz.sent.map((s, i) => ({ id: uuid(5001 + i), ...s }))),
});

/* ---- corridas e entregas: doze semanas de exemplo ---- */
const RUN_DAYS = Array.from({ length: 84 }, (_, i) => i).filter((i) => ![1, 3].includes(new Date(`${addDays(-i)}T12:00:00`).getDay()) && i % 11 !== 5);
Object.assign(SEED, {
  driver_profiles: [{ user_id: DEMO_USER_ID, works: ["passageiro", "encomenda", "loja"], sources: ["uber", "99", "mercadolivre", "loja"], vehicle: "carro", model: "onix-10-2019", color: "prata", fuel: "gasolina", km_per_liter: 11, state: "SP", city_key: "SAO PAULO", same_income: false, costs_on_card: false }],
  driver_days: RUN_DAYS.map((i) => {
    const wd = new Date(`${addDays(-i)}T12:00:00`).getDay();
    return { ...base(1000 + i), work_date: addDays(-i), km: i === 0 ? 142 : 90 + ((i * 17) % 60), minutes: i === 0 ? 490 : 380 + ((i * 23) % 120) - (wd === 6 ? 60 : 0), fuel: "gasolina", fuel_price: 6.38, fuel_typed: false, km_per_liter: 11 };
  }),
  driver_earnings: RUN_DAYS.flatMap((i) => {
    const wd = new Date(`${addDays(-i)}T12:00:00`).getDay(), row = { user_id: DEMO_USER_ID, day_id: uuid(1000 + i), label: null, kind: "total", base: null, units: null, unit_price: null, received_on: addDays(-i) };
    if (i === 0) return [{ ...row, id: uuid(2000), source: "uber", amount: 182 }, { ...row, id: uuid(3000), source: "99", amount: 64 }];
    if (wd === 2 || wd === 4) return [{ ...row, id: uuid(2000 + i), source: "mercadolivre", amount: 228 + (i % 5) * 6, units: 54 + (i % 9), received_on: i < 12 ? null : addDays(-i + 10) }];
    if (wd === 5) return [{ ...row, id: uuid(2000 + i), source: "uber", amount: 121 + (i % 6) * 7 }, { ...row, id: uuid(3000 + i), source: "loja", label: "Pizzaria da Praça", kind: "daily", amount: 60 + 14 * 8, base: 60, units: 14, unit_price: 8, received_on: i < 8 ? null : addDays(-i + 5) }];
    return [{ ...row, id: uuid(2000 + i), source: "uber", amount: 168 + ((i * 13) % 40) + (wd === 6 ? 45 : 0) }, { ...row, id: uuid(3000 + i), source: "99", amount: 58 + ((i * 7) % 30) }];
  }),
  driver_costs: [{ ...base(4000), spent_on: addDays(-6), category: "Óleo", amount: 118, note: null }, { ...base(4001), spent_on: addDays(-13), category: "Lavagem", amount: 45, note: null }],
  // Pontos de exemplo: não são postos de verdade.
  fuel_stations: ([["SAO PAULO", -23.5617, -46.6559], ["SANTOS", -23.9608, -46.3336]] as const).flatMap(([city_key, lat, lng]) => [[0.016, 0.021], [-0.013, 0.012], [0.009, -0.024], [-0.021, -0.014], [0.027, -0.004]].map(([a, b], i) => ({ id: `${city_key}-${i}`, state: "SP", city_key, lat: lat + a, lng: lng + b }))),
  fuel_prices: ([["SAO PAULO", "São Paulo", "gasolina", 6.38], ["SAO PAULO", "São Paulo", "aditivada", 6.59], ["SAO PAULO", "São Paulo", "etanol", 4.29], ["SANTOS", "Santos", "gasolina", 6.42], ["*", "", "gasolina", 6.35], ["*", "", "aditivada", 6.56], ["*", "", "etanol", 4.31], ["*", "", "diesel", 6.02], ["*", "", "gnv", 4.79]] as const).map(([city_key, city, fuel, avg]) => {
    const prices = Array.from({ length: 120 }, (_, i) => Math.round((avg + Math.sin(i * 2.4) * 0.34 + Math.cos(i * 5.1) * 0.3 + (i % 29 === 0 ? 0.9 : 0)) * 20) / 20 - 0.01).sort((a, b) => a - b);
    return { state: "SP", city_key, city, fuel, avg_price: avg, stations: 120, first_day: addDays(-9), last_day: addDays(-5), prices: city ? prices : [],
      cheapest: city ? ["Posto Modelo", "Auto Posto Exemplo", "Posto da Avenida", "Posto Bom Dia", "Auto Posto Central"].map((name, i) => ({ id: `${city_key}-${i}`, name, address: ["Rua das Flores, 120 - Centro", "Avenida Um, 900 - Vila Nova", "Avenida Dois, 41 - Jardim Azul", "Rua do Sol, 77 - Mooca", "Rua da Estação, 5 - Lapa"][i], brand: "Branca", price: prices[i], day: addDays(-7) })) : [] };
  }),
});

const FUNCTIONS: Record<string, (body: any) => unknown> = {
  "check-subscription": () => ({ subscribed: true, plan: "premium", status: "active" }),
  "market-quotes": () => {
    const at = new Date().toISOString();
    return {
      quotes: {
        "stock:PETR4": { price: 36.85, changePct: 1.2, name: "Petrobras PN", logo: null, updatedAt: at },
        "stock:HGLG11": { price: 151.3, changePct: -0.35, name: "CSHG Logística", logo: null, updatedAt: at },
        "stock:^BVSP": { price: 158432, changePct: 0.62, name: "Índice demo", logo: null, updatedAt: at },
        "fx:USD": { price: 5.65, changePct: -0.24, name: "Dólar demo", logo: null, updatedAt: at },
        "fx:EUR": { price: 6.21, changePct: 0.11, name: "Euro demo", logo: null, updatedAt: at },
      },
      // Renda fixa: quanto o valor aplicado já rendeu (fator sobre o aplicado).
      factors: { [uuid(142)]: 1.0813, [uuid(143)]: 1.0 },
      indices: { cdi: 13.65, selic: 13.75, ipca12m: 4.47 }, brapiToken: true, marketOpen: false,
    };
  },
  "expand-map-link": () => ({ url: "https://www.google.com/maps/place/Bistr%C3%B4+da+Pra%C3%A7a/@-23.5892,-46.6344,17z/data=!8m2!3d-23.5892!4d-46.6344" }),
  "place-suggestions": (body) => {
    const all = ([["Bistrô da Praça", "eat", "Restaurante", "Vila Mariana", 4.8, 1240, -23.5892, -46.6344], ["Mirante das Luzes", "visit", "Mirante", "Sumaré", 4.7, 3180, -23.5462, -46.6788], ["Café Jardim", "eat", "Cafeteria", "Pinheiros", 4.6, 870, -23.5663, -46.6905],
      ["Casa das Artes", "visit", "Centro cultural", "Consolação", 4.8, 2050, -23.5537, -46.6602], ["Forno do Bairro", "eat", "Pizzaria", "Perdizes", 4.7, 1530, -23.5361, -46.6759], ["Parque das Figueiras", "visit", "Parque", "Moema", 4.9, 6400, -23.6012, -46.6655], ["Bar do Violão", "eat", "Bar", "Vila Madalena", 4.7, 960, -23.5546, -46.6912], ["Doceria da Esquina", "eat", "Confeitaria", "Jardins", 4.8, 720, -23.5667, -46.6622]] as const)
      .map(([name, kind, category, area, rating, reviews, lat, lng], i) => ({ id: `demo-${i}`, name, kind, category, area, address: `${area}, São Paulo`, rating, reviews, lat, lng, price: null, photo: null, url: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` }));
    const mine = all.filter((s) => fits(s, body?.want ?? "all"));
    return { state: "ready", day: new Date().toISOString().slice(0, 10), items: mine, spare: all.filter((s) => !mine.includes(s)), limited: false };
  },
  "asset-detail": () => ({ error: "Dados de mercado indisponíveis no demo." }),
  "ctrl-ai-chat": () => ({ content: "## Resumo do seu mês\n\n- A maior saída é o **aluguel**, com **R$ 1.850,00**.\n- As duas faturas de cartão somam **R$ 2.927,27**.\n- O **Duolingo Super** está marcado para cancelar antes da renovação de **R$ 359,90**.\n\nQuer ver o que vence nos próximos dias?\n\n*Resposta de exemplo da demonstração.*" }),
};

/* ---- tabelas em memória ---- */
const store: Record<string, Row[]> = Object.fromEntries(Object.entries(SEED).map(([k, v]) => [k, structuredClone(v)]));
const tableOf = (t: string) => (store[t] ??= []);

type Filter = (r: Row) => boolean;
const parseFilters = (params: URLSearchParams): { filters: Filter[]; order?: [string, boolean]; limit?: number; onConflict?: string } => {
  const filters: Filter[] = [];
  let order: [string, boolean] | undefined;
  let limit: number | undefined;
  for (const [k, raw] of params) {
    if (k === "select" || k === "columns") continue;
    if (k === "order") { const [col, dir] = raw.split("."); order = [col, dir !== "desc"]; continue; }
    if (k === "limit") { limit = Number(raw); continue; }
    if (k === "offset" || k === "on_conflict") continue;
    const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|is|in)\.(.*)$/.exec(raw);
    if (!m) continue;
    const [, neg, op, val] = m;
    const test = (r: Row): boolean => {
      const v = r[k];
      switch (op) {
        case "eq": return String(v) === val;
        case "neq": return String(v) !== val;
        case "gt": return v != null && v > val;
        case "gte": return v != null && v >= val;
        case "lt": return v != null && v < val;
        case "lte": return v != null && v <= val;
        case "is": return val === "null" ? v == null : String(v) === val;
        case "in": return val.replace(/[()]/g, "").split(",").includes(String(v));
      }
      return true;
    };
    filters.push(neg ? (r) => !test(r) : test);
  }
  return { filters, order, limit, onConflict: params.get("on_conflict") ?? undefined };
};

const json = (body: unknown, status = 200, count?: number) => new Response(body === undefined ? null : JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", ...(count !== undefined ? { "Content-Range": `0-${Math.max(count - 1, 0)}/${count}` } : {}) },
});

/** O que a pessoa muda na conta de exemplo, até recarregar. */
const extraMeta: Record<string, unknown> = {};
const session = () => {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 36000;
  const user = { id: DEMO_USER_ID, aud: "authenticated", role: "authenticated", email: "marina@exemplo.com", user_metadata: { full_name: "Marina Souza", ...extraMeta }, app_metadata: {}, created_at: `${monthStart(-7)}T12:00:00Z` };
  return { user, s: { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: DEMO_USER_ID, exp, role: "authenticated" })}.demo`, refresh_token: "demo", token_type: "bearer", expires_in: 36000, expires_at: exp, user } };
};

export const handle = async (url: URL, init: RequestInit | undefined, input: RequestInfo | URL): Promise<Response | null> => {
  const method = (init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
  const bodyText = typeof init?.body === "string" ? init.body : "";
  const body = bodyText ? JSON.parse(bodyText) : undefined;

  if (url.pathname.startsWith("/auth/v1/")) {
    const { s } = session();
    if (url.pathname.endsWith("/user")) { if (method === "PUT") Object.assign(extraMeta, body?.data); return json(session().user); }
    if (url.pathname.endsWith("/token")) return json(s);
    return json({});
  }
  const fn = /^\/functions\/v1\/([a-z-]+)/.exec(url.pathname);
  if (fn) return json((FUNCTIONS[fn[1]] ?? (() => ({ success: true, demo: true })))(body));
  if (url.pathname.startsWith("/rest/v1/rpc/")) {
    if (url.pathname.endsWith("/couple_members")) return json(store.profiles.filter((p) => [DEMO_USER_ID, PARTNER_ID].includes(p.id)).map((p) => ({ id: p.id, full_name: p.full_name, avatar_url: p.avatar_url })));
    if (url.pathname.endsWith("/couple_whereabouts")) {
      const all = tableOf("couple_where"), both = all.length > 1;
      return json(all.map((w) => (both || w.user_id === DEMO_USER_ID ? { ...w, seen_at: now() } : { user_id: w.user_id, lat: null, lng: null, accuracy: null, seen_at: null })));
    }
    if (url.pathname.endsWith("/my_devices")) return json([
      { id: "demo-pc", agent: navigator.userAgent, created_at: now(), seen_at: now(), current: true },
      { id: "demo-app", agent: "Mozilla/5.0 (Linux; Android 14; Galaxy S24; wv) Chrome/140 Mobile Safari/537.36", created_at: now(), seen_at: now(), current: false },
    ]);
    if (url.pathname.endsWith("/couple_is_premium")) return json(true);
    if (url.pathname.endsWith("/couple_hug")) return json("sent");
    if (url.pathname.endsWith("/save_driver_day")) {
      const days = tableOf("driver_days"), { _day, _earnings } = body as { _day: Row; _earnings: Row[] };
      let day = days.find((d) => d.work_date === _day.work_date);
      if (day) Object.assign(day, _day); else days.push((day = { id: crypto.randomUUID(), user_id: DEMO_USER_ID, ..._day }));
      store.driver_earnings = [...tableOf("driver_earnings").filter((e) => e.day_id !== day!.id), ..._earnings.map((e) => ({ id: crypto.randomUUID(), user_id: DEMO_USER_ID, day_id: day!.id, ...e }))];
      return json(day.id);
    }
    if (url.pathname.endsWith("/give_wish")) {
      const wish = tableOf("couple_wishes").find((w) => w.id === body?._wish_id);
      if (wish) Object.assign(wish, { given_at: now(), given_by: DEMO_USER_ID });
      store.couple_gift_plans = tableOf("couple_gift_plans").filter((x) => x.wish_id !== body?._wish_id);
      return json(null);
    }
    // +Share: foto de cada participante.
    if (url.pathname.endsWith("/get_share_partner_profiles")) return json(store.profiles.map((p) => ({ user_id: p.id, full_name: p.full_name, avatar_url: p.avatar_url })));
    return json(null);
  }
  const rest = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname);
  if (!rest) return null;
  const table = rest[1];
  const rows = tableOf(table);
  const { filters, order, limit, onConflict } = parseFilters(url.searchParams);
  const single = (init?.headers ? new Headers(init.headers) : new Headers()).get("accept")?.includes("pgrst.object");
  const pick = (list: Row[]) => {
    let out = list.filter((r) => filters.every((f) => f(r)));
    if (order) out = [...out].sort((a, b) => (a[order[0]] > b[order[0]] ? 1 : -1) * (order[1] ? 1 : -1));
    if (limit) out = out.slice(0, limit);
    return out;
  };

  if (method === "GET" || method === "HEAD") {
    const found = pick(rows);
    const out = table === "driver_days" ? found.map((d) => ({ ...d, driver_earnings: tableOf("driver_earnings").filter((e) => e.day_id === d.id) })) : found;
    if (single) return out.length ? json(out[0]) : json({ code: "PGRST116", message: "0 rows" }, 406);
    return json(out, 200, out.length);
  }
  const prefer = new Headers(init?.headers).get("prefer") ?? "";
  if (method === "POST") {
    const list: Row[] = Array.isArray(body) ? body : [body];
    const inserted: Row[] = [];
    for (const r of list) {
      const keys = onConflict ? onConflict.split(",") : null;
      // Como no banco: a mesma conta fixa, nota de contrato ou imposto só entra uma vez no mês.
      const twice = ([["fixed_id", "fixed_month"], ["contract_id", "contract_month"], ["tax", "tax_month"]] as const).some(([k, m]) => r[k] && rows.some((x) => x[k] === r[k] && x[m] === r[m]));
      if (table === "business_entries" && twice) return json({ code: "23505", message: "duplicate key" }, 409);
      const hit = keys ? rows.find((x) => keys.every((k) => String(x[k]) === String(r[k]))) : undefined;
      if (hit) {
        if (prefer.includes("ignore-duplicates")) continue;
        Object.assign(hit, r, { updated_at: now() }); inserted.push(hit); continue;
      }
      const row = { id: crypto.randomUUID(), user_id: DEMO_USER_ID, created_at: now(), updated_at: now(), ...r };
      rows.push(row); inserted.push(row);
    }
    return prefer.includes("return=representation") ? json(single ? inserted[0] : inserted, 201) : new Response(null, { status: 201 });
  }
  if (method === "PATCH") {
    const hits = pick(rows);
    hits.forEach((h) => Object.assign(h, body, { updated_at: now() }));
    return prefer.includes("return=representation") ? json(hits, 200) : new Response(null, { status: 204 });
  }
  if (method === "DELETE") {
    const hits = pick(rows);
    store[table] = rows.filter((r) => !hits.includes(r));
    return prefer.includes("return=representation") ? json(hits, 200) : new Response(null, { status: 204 });
  }
  return null;
};

export const sessionKey = /^sb-.*-auth-token$/;
export const sessionValue = () => JSON.stringify(session().s);
