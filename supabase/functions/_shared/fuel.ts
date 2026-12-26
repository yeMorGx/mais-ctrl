/** Preço do combustível por cidade, a partir da pesquisa semanal da ANP (CSV aberto). Sem rede: só lê e resume. */
export type FuelKind = "gasolina" | "aditivada" | "etanol" | "diesel" | "gnv";
export type Station = { state: string; city: string; id: string; name: string; address: string; brand: string; fuel: FuelKind; day: string; price: number };
export type Cheap = { /** CNPJ, só números: liga o preço à posição em fuel_stations. */ id: string; name: string; address: string; brand: string; price: number; day: string };
export type FuelRow = {
  state: string; /** Nome sem acento, em maiúsculas. "*" = média do estado. */ city_key: string; city: string; fuel: FuelKind;
  avg_price: number; stations: number; first_day: string; last_day: string; prices: number[]; cheapest: Cheap[];
};

// Diesel comum fica de fora: a referência é o S10. A premium (Podium, V-Power Racing) a ANP não pesquisa.
const PRODUCT: Record<string, FuelKind> = { GASOLINA: "gasolina", "GASOLINA ADITIVADA": "aditivada", ETANOL: "etanol", "DIESEL S10": "diesel", GNV: "gnv" };

export const cityKey = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
const LOWER = new Set(["de", "da", "do", "das", "dos", "e"]);
export const titleCase = (s: string) => s.toLowerCase().trim().split(/\s+/).map((w, i) => (i && LOWER.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");

/** Uma linha do CSV. Endereço com ";" vem entre aspas e não pode empurrar as outras colunas. */
export const splitLine = (line: string): string[] => {
  if (!line.includes('"')) return line.split(";");
  const out: string[] = [];
  let cur = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted; }
    else if (c === ";" && !quoted) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
};

const HEAD = ["Estado - Sigla", "Municipio", "Revenda", "CNPJ da Revenda", "Nome da Rua", "Numero Rua", "Bairro", "Produto", "Data da Coleta", "Valor de Venda", "Bandeira"];
export const readStations = (csv: string): Station[] => {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/), head = splitLine(lines[0] ?? "");
  const at = HEAD.map((h) => head.indexOf(h));
  // Se a ANP mudar o arquivo, melhor parar do que gravar preço errado.
  if (at.some((i) => i < 0)) throw new Error("O arquivo da ANP mudou de formato");
  const out: Station[] = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const c = splitLine(lines[i]);
    const [state, city, name, id, street, number, area, product, date, value, brand] = at.map((k) => (c[k] ?? "").trim());
    const fuel = PRODUCT[product], d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date), price = Number(value.replace(",", "."));
    if (!fuel || !d || !(price > 0.5 && price < 30) || !/^[A-Z]{2}$/.test(state) || !city) continue;
    const where = [titleCase(street) + (number && !/^s\/?n$/i.test(number) ? `, ${number}` : ""), titleCase(area)].filter(Boolean).join(" - ");
    out.push({ state, city, id, name: titleCase(name), address: where, brand: titleCase(brand), fuel, day: `${d[3]}-${d[2]}-${d[1]}`, price });
  }
  return out;
};

/** Basta para todos os postos pesquisados de São Paulo, a maior cidade da lista. */
const MAX = 200;
export const stationId = (cnpj: string) => cnpj.replace(/\D/g, "").padStart(14, "0");

export type Spot = { lat: number; lng: number };
type Registered = { cnpj?: string; municipio?: string; latitude?: string | number; longitude?: string | number };
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1];
/** Posição de cada posto no cadastro da ANP. Ponto fora do Brasil ou a mais de uns 60 km do centro da cidade é erro de digitação. */
export const readSpots = (list: Registered[]): Map<string, Spot> => {
  const cities = new Map<string, (Spot & { id: string })[]>();
  for (const s of list) {
    const [lat, lng] = [s.latitude, s.longitude].map((v) => Number(String(v ?? "").replace(",", ".")));
    if (!s.cnpj || !(lat > -34 && lat < 6 && lat !== 0) || !(lng > -74 && lng < -32)) continue;
    const city = s.municipio ?? "", all = cities.get(city);
    if (all) all.push({ id: stationId(s.cnpj), lat, lng }); else cities.set(city, [{ id: stationId(s.cnpj), lat, lng }]);
  }
  const out = new Map<string, Spot>();
  for (const all of cities.values()) {
    const lat = middle(all.map((s) => s.lat)), lng = middle(all.map((s) => s.lng));
    for (const s of all) if (Math.hypot(s.lat - lat, s.lng - lng) < 0.55) out.set(s.id, { lat: s.lat, lng: s.lng });
  }
  return out;
};

/** Domingo da semana do dia. A pesquisa da ANP vai de domingo a sábado. */
const weekOf = (day: string) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); };

const resume = (all: Station[], base: Pick<FuelRow, "state" | "city_key" | "city" | "fuel">, withStations: boolean): FuelRow => {
  const week = all.reduce((w, s) => (weekOf(s.day) > w ? weekOf(s.day) : w), "");
  const latest = new Map<string, Station>();
  for (const s of all) {
    if (weekOf(s.day) !== week) continue;
    const old = latest.get(s.id);
    if (!old || s.day > old.day) latest.set(s.id, s);
  }
  const list = [...latest.values()].sort((a, b) => a.price - b.price || b.day.localeCompare(a.day)), days = list.map((s) => s.day).sort();
  return {
    ...base, avg_price: Math.round((list.reduce((t, s) => t + s.price, 0) / list.length) * 1000) / 1000, stations: list.length,
    first_day: days[0], last_day: days[days.length - 1],
    prices: withStations ? list.map((s) => s.price) : [],
    cheapest: withStations ? list.slice(0, MAX).map(({ id, name, address, brand, price, day }) => ({ id: stationId(id), name, address, brand, price, day })) : [],
  };
};

/** Uma linha por cidade e combustível, mais a média de cada estado. `names`: "SP|SAO PAULO" → "São Paulo". */
export const summarize = (stations: Station[], names: Map<string, string>): FuelRow[] => {
  const groups = new Map<string, Station[]>();
  const add = (k: string, s: Station) => { const g = groups.get(k); if (g) g.push(s); else groups.set(k, [s]); };
  for (const s of stations) { add(`${s.state}|${cityKey(s.city)}|${s.fuel}`, s); add(`${s.state}|*|${s.fuel}`, s); }
  return [...groups].map(([k, list]) => {
    const [state, key, fuel] = k.split("|"), city = key !== "*";
    return resume(list, { state, city_key: key, city: city ? names.get(`${state}|${key}`) ?? titleCase(list[0].city) : "", fuel: fuel as FuelKind }, city);
  });
};
