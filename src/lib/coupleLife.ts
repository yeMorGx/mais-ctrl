/** Couple a dois: desejos, lugares, encontros e datas. Só contas, sem tela. */
import type { Home } from "./where";
import type { CoupleEvent } from "./coupleCalendar";

export type WishKind = "style" | "beauty" | "tech" | "home" | "book" | "sport" | "outing" | "other";
export type Wish = {
  id: string; member_id: string; title: string; kind: WishKind; url: string | null; image_path: string | null; price: number | null;
  details: string | null; loved: boolean; given_at: string | null; given_by: string | null; opened_at: string | null; created_at: string;
};
/** Só existe no aparelho de quem vai dar. */
export type GiftPlan = { id: string; giver_id: string; wish_id: string | null; title: string; target: number | null; saved: number };
export type PlaceKind = "eat" | "visit" | "trip";
export type Place = {
  id: string; created_by: string | null; name: string; kind: PlaceKind; url: string | null; instagram: string | null; price: number | null; note: string | null;
  lat: number | null; lng: number | null; address: string | null; /** Caminho no nosso balde ou, até a cópia ficar pronta, o endereço do Google. */ image_path: string | null;
  visited_on: string | null; rating: number | null; again: boolean | null; created_at: string;
};
export type PlaceVote = { id: string; place_id: string; member_id: string; want: boolean };
export type Outing = { id: string; place_id: string | null; title: string; scheduled_on: string; at_time: string | null; amount: number | null; payer: string | null; done_at: string | null };
export type CoupleDate = { id: string; member_id: string | null; title: string; day: string; yearly: boolean };
export type CoupleLife = { wishes: Wish[]; plans: GiftPlan[]; places: Place[]; votes: PlaceVote[]; outings: Outing[]; dates: CoupleDate[]; events: CoupleEvent[]; homes: Home[]; budget: number | null };

export const FREE_WISHES = 5;
export const FREE_PLACES = 5;

const utc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 864e5);
const p2 = (n: number) => String(n).padStart(2, "0");

/** Próxima vez que a data cai, de hoje em diante. 29/02 vira 28/02 em ano comum. null se já passou e não se repete. */
export const nextTime = (day: string, yearly: boolean, today: string): string | null => {
  if (!yearly) return day.slice(0, 10) >= today ? day.slice(0, 10) : null;
  const [m, d] = [+day.slice(5, 7), +day.slice(8, 10)];
  const inYear = (y: number) => `${y}-${p2(m)}-${p2(Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate()))}`;
  const y = +today.slice(0, 4);
  return inYear(y) >= today ? inYear(y) : inYear(y + 1);
};

export type Moment = { id: string; title: string; on: string; days: number; kind: "together" | "birthday" | "holiday" | "own"; member: string | null; date: CoupleDate | null };
/** Todas as datas de vocês, da mais próxima para a mais distante. */
export const moments = (dates: CoupleDate[], together: string | null, holidays: { id: string; title: string; day: string }[], today: string): Moment[] => {
  const add = (m: Omit<Moment, "on" | "days">, day: string, yearly: boolean): Moment[] => {
    const on = nextTime(day, yearly, today);
    return on ? [{ ...m, on, days: daysBetween(today, on) }] : [];
  };
  return [
    ...(together ? add({ id: "together", title: "Aniversário de namoro", kind: "together", member: null, date: null }, together, true) : []),
    ...holidays.flatMap((h) => add({ id: h.id, title: h.title, kind: "holiday", member: null, date: null }, `2000-${h.day}`, true)),
    ...dates.flatMap((d) => add({ id: d.id, title: d.title, kind: d.member_id ? "birthday" : "own", member: d.member_id, date: d }, d.day, d.yearly)),
  ].sort((a, b) => a.days - b.days || a.title.localeCompare(b.title));
};
/** Avisa quando falta um mês, uma semana ou um dia: devolve a faixa em que a data está. */
export const reminder = (days: number): "today" | "day" | "week" | "month" | null =>
  days === 0 ? "today" : days === 1 ? "day" : days <= 7 ? "week" : days <= 30 ? "month" : null;

/** Como cada lugar está entre vocês. `mine` sem voto = ainda na pilha de cartas. */
export const placeState = (place: Place, votes: PlaceVote[], me: string) => {
  const mine = votes.find((v) => v.place_id === place.id && v.member_id === me)?.want ?? null;
  const other = votes.some((v) => v.place_id === place.id && v.member_id !== me && v.want);
  return { mine, other, match: mine === true && other };
};

/** Encontros do mês: quanto já foi e quanto sobra do que vocês combinaram. */
export const outingsIn = (outings: Outing[], budget: number | null, month: string) => {
  const list = outings.filter((o) => o.scheduled_on.slice(0, 7) === month.slice(0, 7));
  const used = Math.round(list.reduce((s, o) => s + Number(o.amount ?? 0), 0) * 100) / 100;
  return { list, used, left: budget === null ? null : Math.round((budget - used) * 100) / 100 };
};

/** Ideias prontas. `free`: não precisa gastar. Sem preço nas outras: quanto custa depende da cidade. */
export type Idea = { key: string; title: string; kind: PlaceKind; free: boolean };
export const IDEAS: Idea[] = [
  { key: "picnic", title: "Piquenique no parque", kind: "visit", free: true },
  { key: "sunset", title: "Ver o pôr do sol num lugar alto", kind: "visit", free: true },
  { key: "cook", title: "Cozinhar juntos um prato que nunca fizeram", kind: "eat", free: false },
  { key: "breakfast", title: "Café da manhã fora de casa", kind: "eat", free: false },
  { key: "museum", title: "Museu num dia de entrada grátis", kind: "visit", free: true },
  { key: "street", title: "Uma feira e a barraca mais cheia", kind: "eat", free: false },
  { key: "blind", title: "Cada um escolhe o prato do outro", kind: "eat", free: false },
  { key: "firstdate", title: "Repetir o primeiro encontro de vocês", kind: "visit", free: false },
  { key: "stars", title: "Sair da cidade para ver estrelas", kind: "trip", free: true },
  { key: "bike", title: "Passeio de bicicleta", kind: "visit", free: true },
  { key: "cinema", title: "Cinema com pipoca grande", kind: "visit", free: false },
  { key: "tourist", title: "Turistas por um dia na própria cidade", kind: "visit", free: true },
  { key: "newkitchen", title: "Uma cozinha de um país que vocês não provaram", kind: "eat", free: false },
  { key: "roadtrip", title: "Bate e volta para a cidade vizinha", kind: "trip", free: false },
  { key: "gamenight", title: "Noite de jogos sem celular", kind: "visit", free: true },
  { key: "music", title: "Um show de alguém que vocês não conhecem", kind: "visit", free: false },
  { key: "dessert", title: "Só a sobremesa, em três lugares diferentes", kind: "eat", free: false },
  { key: "hike", title: "Trilha com banho de cachoeira", kind: "trip", free: true },
];

export type Draw = "any" | "free" | "fits";
export type Drawn = { id: string; title: string; kind: PlaceKind; place: Place | null };
/** O que pode sair na raspadinha. O que os dois querem entra três vezes. */
export const drawPool = (life: CoupleLife, me: string, mode: Draw, left: number | null): Drawn[] => {
  const open = life.places.filter((p) => !p.visited_on && p.kind !== "trip").flatMap((p) => {
    const s = placeState(p, life.votes, me);
    if (s.mine === false) return [];
    const price = p.price === null ? null : Number(p.price);
    if (mode === "free" && price !== 0) return [];
    if (mode === "fits" && (price === null || price > (left ?? Infinity))) return [];
    const card: Drawn = { id: p.id, title: p.name, kind: p.kind, place: p };
    return s.match ? [card, card, card] : [card];
  });
  const ideas = IDEAS.filter((i) => i.free || mode === "any").map((i): Drawn => ({ id: i.key, title: i.title, kind: i.kind, place: null }));
  return [...open, ...ideas];
};
/** Sorteia sem repetir o último. */
export const pick = (pool: Drawn[], last: string | null, random = Math.random): Drawn | null => {
  const rest = pool.filter((x) => x.id !== last);
  const from = rest.length ? rest : pool;
  return from.length ? from[Math.min(from.length - 1, Math.floor(random() * from.length))] : null;
};

/** Endereço digitado → link que abre com segurança, ou null. */
export const cleanUrl = (raw: string): string | null => {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : null;
  } catch { return null; }
};
export const siteOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
