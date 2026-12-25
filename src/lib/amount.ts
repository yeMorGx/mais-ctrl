/**
 * Digitação de valores: 100000 aparece como 100.000 enquanto a pessoa digita.
 * `raw` é o número como o resto do app usa, com ponto decimal e sem milhar ("100000.5"). A tela mostra no idioma da pessoa.
 */
export type AmountStyle = { en: boolean; /** Casas depois da vírgula. Nulo: quantas quiser (cripto, cotas, taxas). */ places: number | null };
const MAX_INT = 12;
const marks = (en: boolean) => (en ? { group: ",", dec: "." } : { group: ".", dec: "," });

const tidy = (int: string, dec: string | null, places: number | null, minus: boolean) => {
  if (!int && dec === null) return minus ? "-" : "";
  const whole = int.replace(/^0+(?=\d)/, "").slice(0, MAX_INT) || "0";
  return `${minus ? "-" : ""}${whole}${dec === null ? "" : `.${dec.slice(0, places ?? 10)}`}`;
};

/** Texto solto, colado ou vindo de outro campo: "R$ 100.000,50", "100,000.50", "100000.5". */
export const readAmount = (text: string, { en, places }: AmountStyle): string => {
  const s = text.replace(/[^\d.,-]/g, ""), minus = s.startsWith("-");
  const dot = s.lastIndexOf("."), comma = s.lastIndexOf(","), last = Math.max(dot, comma);
  let cut = last;
  if (last >= 0 && (dot < 0 || comma < 0)) {
    const mark = s[last], after = s.length - last - 1;
    // Um tipo só de separador: repetido, ou com três casas depois, é milhar.
    if (s.indexOf(mark) !== last || (after === 3 && !/^-?0/.test(s) && (places !== null || mark === marks(en).group))) cut = -1;
  }
  const only = (x: string) => x.replace(/\D/g, "");
  return cut < 0 ? tidy(only(s), null, places, minus) : tidy(only(s.slice(0, cut)), only(s.slice(cut)), places, minus);
};

/** Como aparece no campo. */
export const showAmount = (raw: string, { en }: AmountStyle): string => {
  const { group, dec } = marks(en), minus = raw.startsWith("-");
  const [int, rest] = raw.replace("-", "").split(".");
  return `${minus ? "-" : ""}${int.replace(/\B(?=(\d{3})+(?!\d))/g, group)}${rest === undefined ? "" : dec + rest}`;
};

/** Depois de sair do campo, ou vindo salvo: 219.9 vira 219.90 e "50." vira 50. */
export const settleAmount = (raw: string, places: number | null): string => {
  const [int, rest] = raw.split(".");
  if (!rest || int === "-" || !int) return int === "-" ? "" : int;
  return places === null ? raw : `${int}.${rest.slice(0, places).padEnd(places, "0")}`;
};

/** O número que sai para o app. */
export const amountValue = (raw: string) => (raw === "-" ? "" : raw.replace(/\.$/, ""));
export const sameAmount = (a: string, b: string) => (a === "" || b === "" ? a === b : Number(a) === Number(b));

/**
 * Um toque no teclado. `text` é o campo depois do toque, `caret` onde o cursor ficou, `key` o que entrou.
 * O ponto vale como vírgula ("29.90"); se vierem três casas ("100.000"), era milhar. `dotted` lembra disso entre um toque e outro.
 */
export const typeAmount = (text: string, caret: number, key: string | null, dotted: boolean, style: AmountStyle): { raw: string; caret: number; dotted: boolean } => {
  const { group, dec } = marks(style.en);
  let s = text, viaGroup = dotted;
  if (key === group || key === dec) {
    const had = s.slice(0, caret - 1).includes(dec) || s.slice(caret).includes(dec);
    s = s.slice(0, caret - 1) + (had ? "" : dec) + s.slice(caret);
    if (had) caret--;
    else viaGroup = key === group;
  }
  const minus = s.trim().startsWith("-");
  const keep = (x: string) => x.replace(new RegExp(`[^\\d${dec}]`, "g"), "");
  const before = keep(s.slice(0, caret)).length;
  const [int, ...rest] = keep(s).split(dec);
  const decimals = rest.length ? rest.join("") : null;
  if (decimals === null) viaGroup = false;
  const thousands = viaGroup && style.places !== null && decimals!.length === 3;
  const raw = thousands ? tidy(int + decimals, null, style.places, minus) : tidy(int, decimals, style.places, minus);
  // O cursor volta para depois dos mesmos algarismos, e não para o fim.
  const shown = showAmount(raw, style), dropped = Math.max(0, int.length - int.replace(/^0+(?=\d)/, "").length) - (!int && decimals !== null ? 1 : 0);
  let left = before - dropped - (thousands && before > int.length ? 1 : 0), at = minus ? 1 : 0;
  while (left > 0 && at < shown.length) { if (shown[at] !== group) left--; at++; }
  return { raw, caret: at, dotted: viaGroup && !thousands };
};
