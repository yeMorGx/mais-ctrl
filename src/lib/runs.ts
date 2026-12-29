/** +Driver (corridas e entregas): quanto sobra para quem roda. Contas puras, sem banco. Dias são sempre "aaaa-mm-dd". */
export type Work = "passageiro" | "comida" | "encomenda" | "loja";
export type Vehicle = "carro" | "moto" | "bicicleta";
export type Fuel = "gasolina" | "aditivada" | "etanol" | "diesel" | "gnv";
export const FUELS: { value: Fuel; label: string }[] = [
  { value: "gasolina", label: "Gasolina" }, { value: "aditivada", label: "Gasolina aditivada" }, { value: "etanol", label: "Etanol" }, { value: "diesel", label: "Diesel" }, { value: "gnv", label: "GNV" },
];
/** Valor fechado do dia ou da rota; quantidade × valor; diária + quantidade × valor. */
export type PayKind = "total" | "unit" | "daily";

export type RunProfile = {
  user_id: string; works: Work[]; sources: string[]; vehicle: Vehicle; fuel: Fuel | null; km_per_liter: number | null;
  state: string | null; city_key: string | null;
  /** Código de vehicles.ts ou o nome que a pessoa digitou. */
  model?: string | null;
  /** Cor da pintura no desenho do veículo (vehicles.ts). */
  color?: string | null;
  /** A renda já cadastrada no +Ctrl é este mesmo dinheiro: não somar de novo. */
  same_income: boolean;
  /** Combustível e gastos são pagos num cartão cadastrado: já estão na fatura. */
  costs_on_card: boolean;
};
export type RunEarning = {
  id: string; source: string; label: string | null; kind: PayKind; amount: number;
  base: number | null; units: number | null; unit_price: number | null; received_on: string | null;
  /** Digitado ou lido do print. */
  entry?: "typed" | "print";
};
export type RunDay = {
  id: string; work_date: string; km: number | null; minutes: number | null;
  /** Combustível, preço e consumo daquele dia. Mudar o cadastro não mexe no que já passou. */
  fuel: Fuel | null; fuel_price: number | null; fuel_typed: boolean; km_per_liter: number | null;
  driver_earnings: RunEarning[];
};
export type RunCost = { id: string; spent_on: string; category: string; amount: number; note: string | null };

export const WORKS: { id: Work; label: string; hint: string }[] = [
  { id: "passageiro", label: "Levo passageiros", hint: "Uber, 99, inDrive" },
  { id: "comida", label: "Entrego comida", hint: "iFood, Rappi, 99Food, Keeta" },
  { id: "encomenda", label: "Entrego encomendas", hint: "Mercado Livre, Shopee, Amazon, Loggi" },
  { id: "loja", label: "Sou motoboy de loja", hint: "Diária, taxa por entrega ou os dois" },
];

export type Source = { id: string; label: string; works: Work[]; kind: PayKind; /** O dinheiro costuma cair depois: começa em "A receber". */ later?: boolean; /** Pede o nome (a loja, a transportadora). */ named?: boolean; logo?: string };
export const SOURCES: Source[] = [
  { id: "uber", label: "Uber", works: ["passageiro"], kind: "total", logo: "/brands/app/uber.png" },
  { id: "99", label: "99", works: ["passageiro"], kind: "total", logo: "/brands/app/99.png" },
  { id: "indrive", label: "inDrive", works: ["passageiro"], kind: "total", logo: "/brands/app/indrive.png" },
  { id: "ifood", label: "iFood", works: ["comida"], kind: "total", logo: "/brands/app/ifood.png" },
  { id: "rappi", label: "Rappi", works: ["comida"], kind: "total", logo: "/brands/app/rappi.png" },
  { id: "99food", label: "99Food", works: ["comida"], kind: "total", logo: "/brands/app/99food.png" },
  { id: "keeta", label: "Keeta", works: ["comida"], kind: "total", logo: "/brands/app/keeta.png" },
  { id: "mercadolivre", label: "Mercado Livre", works: ["encomenda"], kind: "total", later: true, logo: "/brands/app/mercado-livre.png" },
  { id: "shopee", label: "Shopee", works: ["encomenda"], kind: "unit", later: true, logo: "/brands/app/shopee.png" },
  { id: "amazon", label: "Amazon", works: ["encomenda"], kind: "total", later: true, logo: "/brands/app/amazon.png" },
  { id: "loggi", label: "Loggi", works: ["encomenda"], kind: "total", later: true, logo: "/brands/app/loggi.png" },
  { id: "lalamove", label: "Lalamove", works: ["encomenda"], kind: "total", logo: "/brands/app/lalamove.png" },
  { id: "transportadora", label: "Transportadora", works: ["encomenda"], kind: "unit", later: true, named: true },
  { id: "loja", label: "Loja ou restaurante", works: ["loja"], kind: "daily", later: true, named: true },
  { id: "outro", label: "Outro", works: ["passageiro", "comida", "encomenda", "loja"], kind: "total", named: true },
];
export const sourceOf = (id: string): Source => SOURCES.find((s) => s.id === id) ?? SOURCES[SOURCES.length - 1];

export const COST_CATEGORIES = ["Manutenção", "Óleo", "Pneu", "Lavagem", "Aluguel do veículo", "Pedágio ou estacionamento", "Alimentação", "Ajudante", "Desconto ou multa", "Outros"];

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sum = <T,>(list: T[], of: (x: T) => number) => list.reduce((t, x) => t + of(x), 0);

/** Antes das 5h o turno ainda é o de ontem. */
export const shiftDate = (now: Date) => isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getHours() < 5 ? 1 : 0)));

/** Combustível por km rodado, em reais. Zero quando falta o preço ou o consumo. */
export const fuelPerKm = (price: number | null | undefined, use: number | null | undefined) => (Number(price) > 0 && Number(use) > 0 ? Number(price) / Number(use) : 0);
/** O que o GPS contou, no dia em que a pessoa começou. */
export const gpsDay = (t: { km: number; ms: number }, now: Date) => ({ date: shiftDate(new Date(now.getTime() - t.ms)), km: t.km, minutes: Math.round(t.ms / 60_000) });

export const earningTotal = (e: Pick<RunEarning, "kind" | "amount" | "base" | "units" | "unit_price">) =>
  cents(e.kind === "total" ? Number(e.amount) || 0 : (e.kind === "daily" ? Number(e.base) || 0 : 0) + (Number(e.units) || 0) * (Number(e.unit_price) || 0));

type DayInput = Pick<RunDay, "km" | "minutes" | "fuel" | "fuel_price" | "km_per_liter"> & { driver_earnings: Pick<RunEarning, "amount" | "units">[] };
/** O resultado de um dia. O que não dá para calcular vem nulo, e a tela esconde. */
export const dayResult = (d: DayInput) => {
  const gross = cents(sum(d.driver_earnings, (e) => Number(e.amount)));
  const km = Number(d.km) || null, minutes = Number(d.minutes) || null;
  const units = sum(d.driver_earnings, (e) => Number(e.units) || 0) || null;
  const known = !!(km && d.fuel && Number(d.fuel_price) && Number(d.km_per_liter));
  const fuel = known ? cents((km! / Number(d.km_per_liter)) * Number(d.fuel_price)) : 0;
  const net = cents(gross - fuel);
  return {
    gross, fuel, net, km, minutes, units, fuelKnown: known,
    perHour: minutes ? cents(net / (minutes / 60)) : null,
    perKm: km ? cents(net / km) : null,
    perUnit: units ? cents(net / units) : null,
    /** Em que km o combustível do dia foi pago. Nulo se faltou dado ou se o dia não pagou o combustível. */
    paidKm: known && gross > 0 && fuel < gross ? Math.round((km! * fuel) / gross) : null,
  };
};

const inMonth = (iso: string, month: string) => iso.slice(0, 7) === month.slice(0, 7);

export const monthResult = (days: RunDay[], costs: RunCost[], month: string) => {
  const mine = days.filter((d) => inMonth(d.work_date, month)), results = mine.map(dayResult);
  const gross = cents(sum(results, (r) => r.gross)), fuel = cents(sum(results, (r) => r.fuel));
  const other = cents(sum(costs.filter((c) => inMonth(c.spent_on, month)), (c) => Number(c.amount)));
  const received = cents(sum(mine.flatMap((d) => d.driver_earnings).filter((e) => e.received_on), (e) => Number(e.amount)));
  const net = cents(gross - fuel - other);
  return { days: mine.length, gross, fuel, costs: other, net, received, average: mine.length ? cents(net / mine.length) : 0 };
};

/** Média por hora em cada dia da semana (0 = domingo). Só conta dia com horas anotadas. */
export const byWeekday = (days: RunDay[]) => {
  const slots = Array.from({ length: 7 }, (_, day) => ({ day, count: 0, net: 0, minutes: 0 }));
  for (const d of days) {
    const r = dayResult(d);
    if (!r.minutes) continue;
    const [y, m, n] = d.work_date.split("-").map(Number), slot = slots[new Date(y, m - 1, n).getDay()];
    slot.count++; slot.net += r.net; slot.minutes += r.minutes;
  }
  const list = slots.map((s) => ({ day: s.day, count: s.count, perHour: s.minutes ? cents(s.net / (s.minutes / 60)) : null }));
  // Com um dia só de cada, a comparação seria sorte.
  const solid = list.filter((s) => s.count >= 2);
  const best = solid.length >= 3 ? solid.reduce((a, b) => (b.perHour! > a.perHour! ? b : a)) : null;
  return { list, best };
};

/** O que já foi trabalhado e ainda não caiu, por empresa ou loja. */
export const receivables = (days: RunDay[]) => {
  const groups = new Map<string, { key: string; source: string; label: string | null; amount: number; ids: string[]; since: string }>();
  for (const d of days) for (const e of d.driver_earnings) {
    if (e.received_on) continue;
    const key = `${e.source}|${(e.label ?? "").trim().toLowerCase()}`;
    const g = groups.get(key) ?? { key, source: e.source, label: e.label, amount: 0, ids: [], since: d.work_date };
    g.amount = cents(g.amount + Number(e.amount)); g.ids.push(e.id);
    if (d.work_date < g.since) g.since = d.work_date;
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.amount - a.amount);
};

/** Quanto falta para as contas do mês e quantos dias iguais à média isso dá. */
export const daysToPay = ({ bills, other, net, average }: { bills: number; other: number; net: number; average: number }) => {
  const missing = Math.max(0, cents(bills - other - net));
  return { missing, days: missing === 0 ? 0 : average > 0 ? Math.ceil(missing / average) : null };
};

/** O que as corridas põem na renda do mês, na Visão geral. */
export const runsIncome = (profile: RunProfile | null, days: RunDay[], costs: RunCost[], month: string) => {
  const m = monthResult(days, costs, month);
  if (!profile || profile.same_income || (!m.days && !m.costs)) return null;
  const out = profile.costs_on_card ? 0 : cents(m.fuel + m.costs);
  const total = cents(m.gross - out);
  return { total, received: cents(m.received - out), pending: cents(m.gross - m.received) };
};

/** Último ganho igual, para repetir o combinado (diária, valor por pacote) sem digitar de novo. */
export const lastLike = (days: RunDay[], source: string, label?: string | null): RunEarning | null => {
  const same = (e: RunEarning) => e.source === source && (!label || (e.label ?? "").trim().toLowerCase() === label.trim().toLowerCase());
  return [...days].sort((a, b) => b.work_date.localeCompare(a.work_date)).flatMap((d) => d.driver_earnings).find(same) ?? null;
};
