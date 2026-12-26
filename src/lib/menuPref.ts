import type { Space } from "@/components/dashboard/shell/sections";

/** Como a pessoa arrumou o menu de um espaço. Só guarda nomes de telas; o que ela não mexeu segue o padrão. */
export type MenuPref = { /** Telas e títulos ("#nome"), na ordem. */ order?: string[]; hidden?: string[]; /** Barra de baixo do celular. */ dock?: string[] };
export type MenuPrefs = Partial<Record<Space, MenuPref>>;
type Group<T> = { id: string; title?: string; items: T[] };

export const DOCK_SIZE = 4;

const names = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))].slice(0, 60) : undefined);
/** O valor vem da conta da pessoa: qualquer coisa fora do formato é ignorada. */
export const parseMenu = (raw: unknown): MenuPrefs => {
  const out: MenuPrefs = {};
  for (const space of ["solo", "couple", "business"] as const) {
    const p = (raw as Record<string, Record<string, unknown>> | null | undefined)?.[space];
    if (p && typeof p === "object") out[space] = { order: names(p.order), hidden: names(p.hidden), dock: names(p.dock) };
  }
  return out;
};

export const defaultOrder = <T extends { key: string }>(groups: Group<T>[]) => groups.flatMap((g) => [`#${g.id}`, ...g.items.map((i) => i.key)]);

/** A ordem escolhida, com só o que existe hoje. Tela nova entra logo depois da vizinha que ela tem no padrão. */
export const orderOf = <T extends { key: string }>(groups: Group<T>[], pref: MenuPref = {}) => {
  const all = defaultOrder(groups), out = (pref.order ?? []).filter((k) => all.includes(k));
  all.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(all[i - 1]) + 1 : 0, 0, k); });
  return out;
};

/** Menu pronto para mostrar. Telas postas acima do primeiro título ficam num grupo sem título. */
export const arrange = <T extends { key: string }>(groups: Group<T>[], pref: MenuPref | undefined, home: string): Group<T>[] => {
  const items = new Map(groups.flatMap((g) => g.items.map((i) => [i.key, i] as const))), out: Group<T>[] = [{ id: "top", items: [] }];
  for (const k of orderOf(groups, pref)) {
    if (k[0] === "#") { const g = groups.find((x) => `#${x.id}` === k)!; out.push({ id: g.id, title: g.title, items: [] }); }
    else if (k === home || !pref?.hidden?.includes(k)) out[out.length - 1].items.push(items.get(k)!);
  }
  return out.filter((g) => g.items.length);
};

/** Telas da barra do celular: as escolhidas que a pessoa pode abrir, completadas com as do padrão. */
export const dockOf = (available: string[], pref: MenuPref | undefined, standard: string[]) =>
  [...new Set([...(pref?.dock ?? []), ...standard])].filter((k) => available.includes(k)).slice(0, DOCK_SIZE);

/** Põe uma tela numa posição da barra. Se ela já está lá, as duas trocam de lugar. */
export const putInDock = (dock: string[], at: number, key: string) => {
  const from = dock.indexOf(key), out = [...dock];
  if (from >= 0) out[from] = dock[at];
  out[at] = key;
  return out;
};
