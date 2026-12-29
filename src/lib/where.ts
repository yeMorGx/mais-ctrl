// Localização do casal: quem ligou, quando mandar uma posição nova e como ler a hora dela.
import { km, type Point } from "./places";

export type Where = { user_id: string; lat: number | null; lng: number | null; accuracy: number | null; seen_at: string | null; /** Aparece mesmo com o app fechado. */ always?: boolean };
export type Spot = Point & { accuracy: number; seen_at: string };
export const spotOf = (w?: Where | null): Spot | null => (w && w.lat !== null && w.lng !== null && w.seen_at ? { lat: Number(w.lat), lng: Number(w.lng), accuracy: Number(w.accuracy ?? 0), seen_at: w.seen_at } : null);

/** none: ninguém ligou. asked: só o par. waiting: só eu. both: os dois. */
export type Together = "none" | "asked" | "waiting" | "both";
export const togetherOf = (rows: Where[], me: string | undefined): Together => {
  const mine = rows.some((r) => r.user_id === me), theirs = rows.some((r) => r.user_id !== me);
  return mine && theirs ? "both" : mine ? "waiting" : theirs ? "asked" : "none";
};

/** Perto o bastante para dizer que estão juntos, descontando a margem de erro do sinal. Em quilômetros. */
export const isTogether = (a: Point & { accuracy: number }, b: Point & { accuracy: number }) => km(a, b) <= 0.08 + Math.min(0.12, (a.accuracy + b.accuracy) / 2000);

const MINUTE = 60_000;
export const minutesAgo = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / MINUTE));
/** Depois disso a posição aparece como antiga. */
export const STALE = 15;
export const seenText = (iso: string, now: number) => {
  const m = minutesAgo(iso, now);
  return m < 2 ? "agora" : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h`;
};

type Sent = Point & { accuracy: number; at: number };
/** Manda quando a pessoa andou, quando o sinal melhorou bastante ou de tempos em tempos, para a hora não envelhecer. */
export const shouldSend = (last: Sent | null, next: Point & { accuracy: number }, now: number) => {
  if (!last) return true;
  const age = now - last.at;
  if (age < 10_000) return false;
  // Um sinal ruim logo depois de um bom só faria o ponto pular.
  if (next.accuracy > 200 && next.accuracy > last.accuracy * 3 && age < 5 * MINUTE) return false;
  return age >= 2 * MINUTE || km(last, next) * 1000 > Math.max(30, next.accuracy / 2) || next.accuracy < last.accuracy / 2;
};

/** A casa de um dos dois, ou dos dois quando `member_id` é vazio. */
export type Home = Point & { id: string; member_id: string | null; address: string | null };
type Known = Point & { name: string; trip: boolean };
export type Stay = { home: Home } | { place: string } | null;
const nearest = <T extends Point>(p: Point, all: T[], reach: (x: T) => number) =>
  all.map((x) => ({ x, m: km(p, x) * 1000 })).filter(({ x, m }) => m <= reach(x)).sort((a, b) => a.m - b.m)[0]?.x;
/** Em casa ou num lugar que o casal marcou. Com sinal ruim, não arrisca. */
export const stayOf = (p: Point & { accuracy: number }, homes: Home[], places: Known[]): Stay => {
  if (p.accuracy > 300) return null;
  const home = nearest(p, homes, () => 100 + p.accuracy / 3);
  if (home) return { home };
  // Viagem é uma cidade ou uma região: basta estar por lá. Um lugar de verdade vale mais que ela.
  const spot = p.accuracy <= 150 && nearest(p, places.filter((x) => !x.trip), () => 60 + p.accuracy / 3);
  const place = spot || nearest(p, places.filter((x) => x.trip), () => 3000);
  return place ? { place: place.name } : null;
};
/** Eu, em uma frase. */
export const myStay = (s: NonNullable<Stay>, me: string, other: string) =>
  "place" in s ? `Você está em ${s.place}` : s.home.member_id && s.home.member_id !== me ? `Você está na casa de ${other}` : "Você está em casa";
/** `old`: a posição já tem um tempo. */
export const theirStay = (s: NonNullable<Stay>, me: string, other: string, old: boolean) =>
  "place" in s ? (old ? `${other} estava em ${s.place}` : `${other} está em ${s.place}`)
    : s.home.member_id === me ? (old ? `${other} estava na sua casa` : `${other} está na sua casa`)
    : old ? `${other} estava em casa` : `${other} está em casa`;
export const ourStay = (s: Stay, me: string, other: string) =>
  !s ? "Vocês estão juntos" : "place" in s ? `Vocês estão em ${s.place}` : !s.home.member_id ? "Vocês estão em casa" : s.home.member_id === me ? "Vocês estão na sua casa" : `Vocês estão na casa de ${other}`;
