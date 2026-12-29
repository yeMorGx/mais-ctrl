// O ponto que a pessoa arrastou para o lugar certo. Fica só no aparelho, e vale sempre que o sinal cair outra vez no mesmo lugar errado.
import { isDemo } from "@/demo/install";
import { km, round, type Point } from "./places";

export type Signal = Point & { /** Raio de erro, em metros. */ accuracy: number };
/** `from`: o que o aparelho dizia quando a pessoa arrastou. */
type Fix = { point: Point; from: Signal };
const KEY = "ctrl.place.fixed", MAX = 8;

let memory: Fix[] = [];
let last: Signal | null = null, loose: Point | null = null;

const read = (): Fix[] => {
  if (isDemo) return memory;
  try { const list = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(list) ? list : []; } catch { return memory; }
};
const write = (list: Fix[]) => {
  memory = list.slice(0, MAX);
  if (!isDemo) try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* modo privado: vale até fechar a página */ }
};

const meters = (a: Point, b: Point) => km(a, b) * 1000;
const covers = (f: Fix, now: Signal) => {
  // O GPS chegou, e quando a pessoa arrastou só havia o sinal da rede: agora ele sabe dizer se ela está mesmo ali.
  if (now.accuracy <= 50 && f.from.accuracy > 150) return meters(f.point, now) <= 200;
  return meters(f.from, now) <= Math.min(1000, Math.max(150, now.accuracy + f.from.accuracy));
};
const keep = (point: Point, from: Signal) => write([{ point: { lat: round(point.lat), lng: round(point.lng) }, from }, ...read().filter((f) => !covers(f, from))]);

/** Onde a pessoa está, já com o acerto dela, se houver um para este sinal. */
export const settle = (now: Signal): Signal => {
  last = now;
  if (loose) { keep(loose, now); loose = null; }
  const f = read().find((x) => covers(x, now));
  return f ? { ...f.point, accuracy: 0 } : now;
};
/** Os acertos em números, para o app Android fazer a mesma conta com o site fechado: ponto certo, e o que o aparelho dizia. */
export const fixRows = () => read().map((f) => [f.point.lat, f.point.lng, f.from.lat, f.from.lng, f.from.accuracy]);
/** A pessoa arrastou o próprio ponto. Sem sinal ainda, espera o primeiro desta visita. */
export const dragTo = (p: Point) => { if (last) keep(p, last); else loose = p; };
