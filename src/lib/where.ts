// Localização do casal: quem ligou, quando mandar uma posição nova e como ler a hora dela.
import { km, type Point } from "./places";

export type Where = { user_id: string; lat: number | null; lng: number | null; accuracy: number | null; seen_at: string | null };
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
