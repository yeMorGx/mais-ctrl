// Só em desenvolvimento (rota /__ui): mostra os componentes HeroUI da plataforma com dados falsos.
import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { ShareTab } from "@/components/dashboard/ShareTab";
import { UpcomingPayments } from "@/components/dashboard/UpcomingPayments";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { CoupleOnboarding } from "@/components/couple/CoupleOnboarding";
import { CoupleDashboard } from "@/components/couple/CoupleDashboard";
import { COUPLE_SECTIONS, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { applyCouple, EMPTY_COUPLE, type CoupleData } from "@/hooks/useCoupleMoney";
import type { CoupleBill } from "@/lib/couple";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { BrandNameInput, WebsiteInput } from "@/components/hero/GhostInput";
import { AddSubscriptionDialog } from "@/components/dashboard/AddSubscriptionDialog";
import { SubscriptionList } from "@/components/dashboard/SubscriptionList";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { EditSubscriptionDialog } from "@/components/dashboard/EditSubscriptionDialog";
import { InvestmentsBoard } from "@/components/investments/InvestmentsBoard";
import { WalletPage } from "@/components/investments/wallet/WalletPage";
import type { WalletDemo } from "@/hooks/useWallet";
import { GlobalTicker } from "@/components/investments/GlobalTicker";
import { InvestCalculators } from "@/components/investments/InvestCalculators";
import { StatementTab } from "@/components/statement/StatementTab";
import { PurchasesTab } from "@/components/purchases/PurchasesTab";
import type { Purchase } from "@/lib/purchases";
import { AssetPage } from "@/components/investments/AssetPage";
import { WatchlistTab } from "@/components/investments/WatchlistTab";
import type { AssetDetail, HistoryPoint } from "@/lib/assets";
import ASSETS from "./uiPreviewAssets.json";
import { AffiliateJoin, AffiliatePanel } from "@/pages/Affiliate";
import type { Investment, MarketData } from "@/lib/investments";
import { MyCards } from "@/components/cards/MyCards";
import { FixedTab } from "@/components/fixed/FixedTab";
import { OverviewHome } from "@/components/dashboard/OverviewHome";
import type { UnifiedBill } from "@/components/dashboard/UnifiedBills";
import { applyChanges } from "@/hooks/useCardActivity";
import { cardSummary, monthOf, shiftMonth, type CardActivity } from "@/lib/cardMonth";
import { monthCharges } from "@/lib/monthTotal";
import { EMPTY_CARD, type UserCard } from "@/lib/userCards";

const ds = (d: number) => {
  const x = new Date(); x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

const DEMO = [
  {
    id: "s1", user_id: "demo-owner", name: "Crunchyroll", total_value: 24.9, frequency: "monthly", split_mode: "equal", renewal_date: ds(10),
    shared_subscription_partners: [
      { id: "p1", user_id: "demo-owner", name: "Ana Souza", value: 8.3, status: "active", avatar_url: null },
      { id: "p2", user_id: "u2", name: "Bruno Lima", value: 8.3, status: "active", avatar_url: null },
      { id: "p3", user_id: "u3", name: "Carla Dias", value: 8.3, status: "active", avatar_url: null },
    ],
  },
  {
    id: "s2", user_id: "u9", name: "Spotify", total_value: 34.9, frequency: "monthly", split_mode: "custom", renewal_date: ds(3),
    shared_subscription_partners: [
      { id: "q1", user_id: "u9", name: "Diego Rocha", value: 20, status: "active", avatar_url: null },
      { id: "q2", user_id: "demo-owner", name: "Ana Souza", value: 14.9, status: "active", avatar_url: null },
    ],
  },
];

const card = (p: Partial<UserCard> & Pick<UserCard, "id" | "name" | "last4">): UserCard => ({ ...EMPTY_CARD, ...p });
const DEMO_CARDS: UserCard[] = [
  card({ id: "k1", name: "Nubank", bank: "Nubank", last4: "4821", network: "mastercard", kind: "both", color: "roxo", closing_day: 3, due_day: 10, credit_limit: 4500 }),
  card({ id: "k2", name: "Itaú Black", bank: "Itaú", last4: "0917", network: "visa", color: "preto", pattern: "relevo", closing_day: 20, due_day: 28 }),
  card({ id: "k3", name: "Inter compras online", bank: "Inter", last4: "3350", network: "mastercard", format: "virtual", color: "laranja", pattern: "luz", due_day: 15 }),
  card({ id: "k4", name: "Caixa", bank: "Caixa", last4: "7702", network: "elo", kind: "debit", color: "azul", pattern: "facetas" }),
  card({ id: "k5", name: "Amex", last4: "1009", network: "amex", color: "prata", pattern: "liso", due_day: 5 }),
];
const NOW = monthOf(new Date());
const demoInst = (id: string, card_id: string | null, name: string, installment_value: number, total: number, paid: number) => ({
  id, card_id, card_name: null, name, installment_value, total_installments: total, current_installment: paid + 1, due_day: 10, start_date: shiftMonth(NOW, -paid), is_active: true,
});
const demoSub = (id: string, card_id: string | null, name: string, value: number) => ({
  id, card_id, name, website: null, value, next_value: null, frequency: "monthly", renewal_date: NOW, created_at: shiftMonth(NOW, -6),
});
const DEMO_ACTIVITY: CardActivity = {
  bills: [
    { id: "f1", card_id: "k1", card_name: "Nubank", amount: 1284.37, due_date: ds(6), reference_month: NOW, is_paid: false },
    { id: "f2", card_id: "k2", card_name: "Itaú Black", amount: 642.9, due_date: ds(-2), reference_month: NOW, is_paid: false },
  ],
  installments: [demoInst("p1", "k1", "Geladeira", 219.9, 12, 2), demoInst("p2", "k3", "Tênis", 89.9, 4, 3), demoInst("p3", null, "Curso de inglês", 150, 10, 1)],
  subscriptions: [demoSub("a1", "k1", "Netflix", 44.9), demoSub("a2", "k3", "Spotify", 23.9), demoSub("a3", null, "Crunchyroll", 24.9)],
  payments: [],
  fixed: [
    { id: "g1", name: "Aluguel", category: "Moradia", amount: 1500, due_day: 5, varies: false, card_id: null, start_month: shiftMonth(NOW, -3), end_month: null },
    { id: "g2", name: "Luz", category: "Contas da casa", amount: 180, due_day: 26, varies: true, card_id: null, start_month: shiftMonth(NOW, -3), end_month: null },
    { id: "g3", name: "Internet", category: "Internet e celular", amount: 99.9, due_day: 28, varies: false, card_id: "k3", start_month: NOW, end_month: null },
  ],
  fixedMonths: [],
};
const cb = (id: string, name: string, category: string, amount: number, due_day: number, p: Partial<CoupleBill> = {}): CoupleBill =>
  ({ id, name, category, amount, due_day, varies: false, start_month: shiftMonth(NOW, -2), end_month: null, every_months: 1, payer: null, split: null, owner_pct: null, source_id: null, website: null, created_by: "ana", ...p });
const cpaid = (bill_id: string, paid_by: string, amount: number) => ({ id: `m-${bill_id}`, bill_id, month: NOW, amount, paid_at: NOW, paid_by });
const DEMO_COUPLE: CoupleData = {
  ...EMPTY_COUPLE,
  bills: [cb("b1", "Aluguel", "Moradia", 1800, 5, { payer: "ana" }), cb("b2", "Luz", "Contas da casa", 210, 26, { varies: true }), cb("b3", "Netflix", "Assinaturas", 44.9, 12), cb("b4", "Internet", "Internet e celular", 99.9, 28),
    cb("b5", "Mercado", "Mercado", 420.5, 14, { start_month: NOW, end_month: NOW }), cb("b6", "Presente da mãe da Ana", "Outros", 150, 18, { start_month: NOW, end_month: NOW, split: "custom", owner_pct: 100 })],
  months: [cpaid("b1", "ana", 1800), cpaid("b3", "bruno", 44.9), cpaid("b5", "bruno", 420.5), cpaid("b6", "bruno", 150)],
  incomes: [{ id: "r1", member_id: "ana", name: "Salário", amount: 4200, recurrence: "monthly", received_on: null }, { id: "r2", member_id: "bruno", name: "Salário", amount: 3100, recurrence: "monthly", received_on: null }],
  dreams: [{ id: "s1", name: "Viagem para o Japão", target_amount: 18000, current_amount: 0, deadline: "2027-10-01", image_url: null }, { id: "s2", name: "Reserva", target_amount: 1000, current_amount: 0, deadline: null, image_url: null }],
  contributions: [{ id: "c1", dream_id: "s1", member_id: "ana", amount: 3000, contributed_on: ds(-40) }, { id: "c2", dream_id: "s1", member_id: "bruno", amount: 2200, contributed_on: ds(-10) }, { id: "c3", dream_id: "s2", member_id: "bruno", amount: 1000, contributed_on: ds(-3) }],
  assets: [{ id: "p1", category: "veiculo", name: "Carro", value: 42000 }, { id: "p2", category: "dinheiro", name: "Caixinha", value: 2500 }],
};
const DEMO_BILLS: UnifiedBill[] = [
  { id: "b1", name: "Netflix", value: 44.9, dueDate: new Date(Date.now() + 2 * 864e5), kind: "subscription", nature: "fixed", meta: "mensal" },
  { id: "b2", name: "Nubank · dez/26", value: 1284.37, dueDate: new Date(Date.now() + 6 * 864e5), kind: "card", nature: "variable", meta: "fatura do mês" },
  { id: "b3", name: "Geladeira", value: 219.9, dueDate: new Date(Date.now() + 9 * 864e5), kind: "installment", nature: "fixed", meta: "3/12" },
];

const SUBS = [
  { id: "x1", name: "ElevenLabs", value: 6.38, frequency: "monthly", payment_method: "credit", renewal_date: ds(2), plan_to_cancel: true, next_value: null },
  { id: "x2", name: "Netflix", value: 19.9, frequency: "monthly", payment_method: "credit", renewal_date: ds(5), plan_to_cancel: false, next_value: 44.9 },
  { id: "x3", name: "Spotify", value: 21.9, frequency: "monthly", payment_method: "pix", renewal_date: ds(20), plan_to_cancel: false, next_value: null },
];

const inv = (p: Partial<Investment> & Pick<Investment, "id" | "name" | "type">): Investment => ({
  institution: null, ticker: null, quantity: null, avg_price: null, invested_amount: 0, current_amount: 0,
  rate_mode: null, rate_value: null, start_date: null, maturity_date: null, ...p,
});
const INV: Investment[] = [
  inv({ id: "i1", name: "PETR4", type: "acao", ticker: "PETR4", quantity: 100, avg_price: 31.2, institution: "XP" }),
  inv({ id: "i2", name: "HGLG11", type: "fii", ticker: "HGLG11", quantity: 20, avg_price: 158 }),
  inv({ id: "i3", name: "Bitcoin", type: "cripto", ticker: "bitcoin", quantity: 0.012, avg_price: 310000 }),
  inv({ id: "i4", name: "CDB Banco Inter", type: "cdb", invested_amount: 5000, rate_mode: "cdi", rate_value: 110, start_date: "2025-12-18", maturity_date: "2027-12-18" }),
  inv({ id: "i5", name: "Tesouro IPCA+ 2035", type: "tesouro", invested_amount: 3000, rate_mode: "ipca", rate_value: 6.2, start_date: "2026-03-10" }),
  inv({ id: "i6", name: "Reserva", type: "reserva", invested_amount: 2000, current_amount: 2000 }),
];
const MARKET: MarketData = {
  quotes: {
    "stock:PETR4": { price: 36.85, changePct: 1.42, name: "Petrobras PN", logo: "https://icons.brapi.dev/icons/PETR4.svg", updatedAt: new Date().toISOString() },
    "stock:HGLG11": { price: 151.3, changePct: -0.35, name: "CSHG Logística", logo: null, updatedAt: new Date().toISOString() },
    "crypto:bitcoin": { price: 259667, changePct: -2.1, name: "Bitcoin", logo: "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png", updatedAt: new Date().toISOString() },
    "stock:^BVSP": { price: 158432, changePct: 0.62, name: "Ibovespa", logo: null, updatedAt: new Date().toISOString() },
    "stock:VALE3": { price: 61.2, changePct: -0.8, name: "Vale", logo: null, updatedAt: new Date().toISOString() },
    "stock:ITUB4": { price: 39.9, changePct: 0.4, name: "Itaú", logo: null, updatedAt: new Date().toISOString() },
    "stock:MGLU3": { price: 9.12, changePct: 2.3, name: "Magalu", logo: null, updatedAt: new Date().toISOString() },
    "fx:USD": { price: 5.6562, changePct: -0.24, name: "Dólar", logo: null, updatedAt: new Date().toISOString() },
    "fx:EUR": { price: 6.21, changePct: 0.11, name: "Euro", logo: null, updatedAt: new Date().toISOString() },
  },
  factors: { i4: 1.156, i5: 1.072 },
  indices: { cdi: 13.65, selic: 13.75, ipca12m: 4.47 },
  brapiToken: true,
  marketOpen: true,
};

// Carteira por lançamentos, com histórico e proventos reais de BBAS3 e HGLG11 e o resto fictício.
const tr = (id: string, investment_id: string, side: "buy" | "sell", traded_on: string, quantity: number, price: number, estimated = false) => ({ id, investment_id, side, traded_on, quantity, price, fees: 0, estimated });
const REAL = ASSETS as unknown as Record<string, AssetDetail & { history: HistoryPoint[] }>;
const DEMO_WALLET: WalletDemo = {
  items: [
    inv({ id: "w1", name: "BBAS3", type: "acao", ticker: "BBAS3", quantity: 80 }),
    inv({ id: "w2", name: "HGLG11", type: "fii", ticker: "HGLG11", quantity: 20 }),
    inv({ id: "w3", name: "PETR4", type: "acao", ticker: "PETR4", quantity: 0 }),
    ...INV.filter((i) => ["i4", "i5"].includes(i.id)),
  ],
  trades: [
    tr("t1", "w1", "buy", "2026-02-10", 100, 21.4), tr("t2", "w1", "sell", "2026-08-10", 20, 19), tr("t3", "w2", "buy", "2026-03-05", 12, 155), tr("t4", "w2", "buy", "2026-09-04", 8, 148, true),
    tr("t5", "w3", "buy", "2026-04-02", 50, 31), tr("t6", "w3", "sell", "2026-07-15", 50, 36),
  ],
  targets: [{ type: "acao", pct: 30 }, { type: "fii", pct: 30 }, { type: "tesouro", pct: 30 }, { type: "cripto", pct: 10 }],
  market: { ...MARKET, quotes: { ...MARKET.quotes, "stock:BBAS3": { price: 15.03, changePct: -0.92, name: "Banco do Brasil", logo: "https://icons.brapi.dev/icons/BBAS3.svg", updatedAt: new Date().toISOString() } } },
  histories: { BBAS3: REAL.BBAS3.history, HGLG11: REAL.HGLG11.history },
  dividends: { BBAS3: REAL.BBAS3.dividends, HGLG11: REAL.HGLG11.dividends },
};

// 30 dias fictícios de patrimônio, só para a prévia.
const DEMO_HISTORY = Array.from({ length: 22 }, (_, k) => ({ t: Date.now() - (21 - k) * 86_400_000 * 1.4, v: 19800 + k * 45 + Math.sin(k / 2) * 260 }));

const mk = (id: number, d: string, description: string, amount: number, category: string) => ({ id: String(id), source: "Nubank conta 12345-6", posted_on: d, description, amount, category });
const buy = (id: string, purchased_on: string, store: string, item: string, amount: number, category = "Compras", sub = false): Purchase =>
  ({ id, purchased_on, store, item, amount, category, kind: sub ? "subscription" : "purchase", billing_cycle: sub ? "monthly" : null, url: null, source: "extension" });
const DEMO_PURCHASES: Purchase[] = [
  buy("e", ds(0), "Mercado Livre", "Fone", 129.9), buy("f", ds(0), "Amazon", "Livro", 54.9, "Educação"),
  buy("a", "2026-11-28", "Mercado Livre", "Fone Bluetooth JBL Tune 520BT sem fio com microfone", 249.9),
  buy("b", "2026-11-20", "Amazon", "2 itens", 132.4), buy("c", "2026-11-08", "Spotify", "Spotify", 23.9, "Assinaturas", true),
  buy("d", "2026-10-12", "Shopee", "Capa de celular", 270),
];

const DEMO_STATEMENT = [
  mk(1, "2026-12-05", "SALARIO EMPRESA XYZ", 5000, "Renda"), mk(2, "2026-12-03", "IFOOD *RESTAURANTE", -58.9, "Alimentação"),
  mk(3, "2026-12-04", "Pix enviado Aluguel", -1500, "Moradia"), mk(4, "2026-12-06", "Spotify", -21.9, "Assinaturas"),
  mk(5, "2026-12-07", "Uber *TRIP", -23.4, "Transporte"), mk(6, "2026-11-05", "SALARIO EMPRESA XYZ", 5000, "Renda"),
  mk(7, "2026-11-06", "Spotify", -21.9, "Assinaturas"), mk(8, "2026-10-06", "Spotify", -21.9, "Assinaturas"), mk(9, "2026-09-06", "Spotify", -21.9, "Assinaturas"),
];

export default function UiPreview() {
  const confirm = useConfirm();
  const [myCards, setMyCards] = useState(DEMO_CARDS);
  const [activity, setActivity] = useState(DEMO_ACTIVITY);
  const [couple, setCouple] = useState(DEMO_COUPLE);
  const [coupleTab, setCoupleTab] = useState<CoupleSectionKey>("month");
  const [date, setDate] = useState(ds(5));
  const [freq, setFreq] = useState("monthly");
  const [answer, setAnswer] = useState("");
  const [bname, setBname] = useState("");
  const [bsite, setBsite] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [asset, setAsset] = useState("BBAS3");
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("app-theme", "dark");
    return () => document.documentElement.classList.remove("app-theme");
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div id="topo"><GlobalTicker premium={false} /></div>
      <div id="topo-pill" className="p-6 pb-0"><GlobalTicker premium={false} pill /></div>
      <div className="p-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <h1 className="text-2xl font-semibold">Componentes HeroUI (prévia local)</h1>
        <div id="visao-geral">
          <OverviewHome bills={DEMO_BILLS} subscriptions={[]} subscriptionCount={1} onGo={() => {}} onAddSubscription={() => {}}
            demoPurchases={DEMO_PURCHASES} demoIncome={null}
            demoCharges={monthCharges({ ...activity, purchases: DEMO_PURCHASES, financings: [], loans: [], debts: [] }, NOW)}
            demoCards={{ cards: myCards, summaryOf: (id) => cardSummary(id, activity, new Date()) }} />
        </div>
        <div id="gastos-fixos"><FixedTab demo={{ cards: myCards, activity, onActivity: async (c) => setActivity((d) => applyChanges(d, c)) }} /></div>
        <div id="meus-cartoes"><MyCards demo={{ cards: myCards, onChange: setMyCards, activity, onActivity: async (c) => setActivity((d) => applyChanges(d, c)) }} /></div>
        <div id="ativo">
          <AssetPage key={asset} symbol={asset} onBack={() => setAsset(asset === "BBAS3" ? "HGLG11" : "BBAS3")}
            demo={{ detail: (ASSETS as unknown as Record<string, AssetDetail & { history: HistoryPoint[] }>)[asset], history: (ASSETS as unknown as Record<string, { history: HistoryPoint[] }>)[asset].history }} />
        </div>
        <div id="favoritos">
          <WatchlistTab onOpen={setAsset} demo={{
            symbols: ["BBAS3", "HGLG11"], targets: { BBAS3: 18.5 },
            market: { quotes: {
              "stock:BBAS3": { price: 15.03, changePct: -0.92, name: "Banco do Brasil S.A.", logo: null, updatedAt: "" },
              "stock:HGLG11": { price: 144.2, changePct: 1.58, name: "Patria Log", logo: null, updatedAt: "" },
            }, factors: {}, indices: { cdi: null, selic: null, ipca12m: null } },
            search: [{ symbol: "BBAS3", name: "Banco do Brasil S.A.", logo: null, price: 15.03, changePct: -0.92, type: "stock", sector: null },
              { symbol: "HGLG11", name: "Patria Log", logo: null, price: 144.2, changePct: 1.58, type: "fund", sector: null }],
          }} />
        </div>
        <div id="compras"><PurchasesTab demo={DEMO_PURCHASES} /></div>
        <div id="extrato"><StatementTab demo={DEMO_STATEMENT} /></div>
        <div id="calculadoras"><InvestCalculators committedMonthly={1850} /></div>
        <div id="afiliado-join"><AffiliateJoin onJoin={() => {}} busy={false} /></div>
        <div id="afiliado-painel">
          <AffiliatePanel
            affiliate={{ id: "a1", user_id: "u1", code: "ANA20", pix_key: null, status: "active", created_at: ds(-40) }}
            stats={{ is_affiliate: true, total_referrals: 7, approved_referrals: 3, pending_commissions_cents: 1194, available_commissions_cents: 3582, total_paid_cents: 0, total_earned_cents: 4776 }}
            commissions={[
              { id: "c1", stripe_invoice_id: "x", amount_cents: 598, currency: "brl", status: "pending", available_at: ds(10), created_at: ds(-4) },
              { id: "c2", stripe_invoice_id: "y", amount_cents: 1194, currency: "brl", status: "available", available_at: ds(-6), created_at: ds(-20) },
            ]}
            referrals={[{ id: "r1", referred_user_id: "z", status: "approved", signup_at: ds(-25), approved_at: ds(-20), created_at: ds(-25) }]}
            payouts={[]}
            onPayout={async () => true}
          />
        </div>
        <div id="carteira"><WalletPage userId="demo" demo={DEMO_WALLET} /></div>
        <div id="investimentos"><InvestmentsBoard scope={null} live demo={{ items: INV, market: MARKET, history: DEMO_HISTORY }} /></div>
        <div id="subs" className="space-y-4">
          <Button onPress={() => setAddOpen(true)}>Nova assinatura (teste)</Button>
          <AddSubscriptionDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={() => {}} />
          <Button onPress={() => setEditOpen(true)}>Editar (teste)</Button>
          <EditSubscriptionDialog open={editOpen} onOpenChange={setEditOpen} onSuccess={() => {}} subscription={editOpen ? SUBS[2] : null} />
          <SubscriptionList onUpdate={() => {}} showEdit subscriptions={SUBS} />
          <AlertsPanel subscriptions={SUBS} />
        </div>
        <div id="logos" className="space-y-4 rounded-3xl bg-card p-5">
          <div className="flex flex-wrap gap-3">
            {["ElevenLabs", "Claude", "Midjourney", "Hostinger", "Academia", "Aluguel", "Spotify", "Crunchyroll"].map((n) => (
              <div key={n} className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name={n} size={44} />{n}</div>
            ))}
            <div className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name="Meu curso" website="https://www.alura.com.br/cursos" size={44} />site: alura</div>
            <div className="flex w-24 flex-col items-center gap-1 text-xs"><SubscriptionLogo name="Teste" website="naoexistexyz123.com" size={44} />site falso</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[44px_1fr_1fr] items-center">
            <SubscriptionLogo name={bname || " "} website={bsite} size={44} />
            <BrandNameInput id="ghost-name" placeholder="Nome" value={bname} onChange={setBname} />
            <WebsiteInput id="ghost-site" brandName={bname} placeholder="ex.: elevenlabs.io" value={bsite} onChange={setBsite} />
          </div>
        </div>
        <div id="mais2">
          <div className="mb-4 flex flex-wrap gap-2">{Object.values(COUPLE_SECTIONS).filter((s) => s.key !== "settings").map((s) => <Button key={s.key} variant="outline" onPress={() => setCoupleTab(s.key as CoupleSectionKey)}>{s.label}</Button>)}</div>
          <CoupleDashboard section={coupleTab} couple={{ id: "c", owner_id: "ana", partner_id: "bruno", couple_name: "Casa da Ana e do Bruno", status: "active", started_at: "2023-10-21", created_at: ds(-300), updated_at: ds(-1) }}
            demo={{ data: couple, people: [{ id: "ana", name: "Ana", avatar: null, me: true }, { id: "bruno", name: "Bruno", avatar: null, me: false }],
              activities: [{ id: "x1", actor_id: "bruno", action: "marcou como paga", metadata: { name: "Netflix" }, created_at: new Date(Date.now() - 36e5).toISOString() }, { id: "x2", actor_id: "ana", action: "adicionou", metadata: { name: "Internet" }, created_at: new Date(Date.now() - 2e8).toISOString() }],
              change: (c) => setCouple((d) => applyCouple(d, c)), setSplit: (split) => setCouple((d) => ({ ...d, split })) }} />
        </div>
        <CoupleOnboarding couple={null} />
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <CoupleOnboarding couple={{ id: "c1", couple_name: "Ana & Bruno", status: "pending" } as any} />
        <div className="grid gap-4 rounded-3xl bg-card p-5 sm:grid-cols-3">
          <div className="space-y-2"><p className="text-sm">Data</p><DateInput value={date} onChange={(e) => setDate(e.target.value)} /><p className="text-xs text-muted-foreground">{date}</p></div>
          <div className="space-y-2"><p className="text-sm">Frequência</p><HeroSelect value={freq} onChange={setFreq} options={[{ value: "monthly", label: "Mensal" }, { value: "yearly", label: "Anual" }]} /></div>
          <div className="space-y-2"><p className="text-sm">Número (sem setas)</p><Input type="number" defaultValue={24.9} /></div>
          <div className="space-y-2">
            <Button variant="danger" onPress={async () => setAnswer(String(await confirm({ title: 'Excluir "Netflix"?', description: "Essa ação não pode ser desfeita.", confirmLabel: "Excluir" })))}>Testar confirmação</Button>
            <p className="text-xs text-muted-foreground">resposta: {answer}</p>
          </div>
        </div>
        <ShareTab demo={DEMO} canCreate isPremium={false} />
        <UpcomingPayments subscriptions={[
          { id: "a", name: "Netflix", value: 55.9, renewal_date: ds(0), payment_method: "Crédito" },
          { id: "b", name: "Spotify", value: 34.9, renewal_date: ds(3), payment_method: "Pix" },
        ]} />
      </div>
      </div>
    </div>
  );
}
