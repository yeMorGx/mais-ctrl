import type { Fuel } from "./runs";

/**
 * Motos e carros comuns em app e entrega, com o consumo publicado, em km por litro.
 * Moto: teste controlado do Instituto Mauá ou da fábrica (só gasolina). Carro: Inmetro, na cidade, gasolina e etanol.
 * Modelo sem número publicado fica sem `kml`: a pessoa digita. Nunca preencher por estimativa.
 * Fontes (dez/2026): motoo.com.br (Yamaha e PCX), webmotors.com.br (Pop, Biz, Mottu), em.com.br (CG, Bros, Elite),
 * infomoney.com.br (tabelas do Inmetro de 2019 e 2025).
 */
export type Model = { id: string; type: "moto" | "carro"; brand: string; name: string; /** Vale até este ano. */ to?: number; /** Vale a partir deste ano. */ from?: number; kml?: { gasolina: number; etanol?: number } };

const moto = (id: string, brand: string, name: string, gasolina?: number, years: Pick<Model, "to" | "from"> = {}): Model => ({ id, type: "moto", brand, name, ...years, ...(gasolina ? { kml: { gasolina } } : {}) });
const car = (id: string, brand: string, name: string, kml?: [number, number], years: Pick<Model, "to" | "from"> = {}): Model => ({ id, type: "carro", brand, name, ...years, ...(kml ? { kml: { gasolina: kml[0], etanol: kml[1] } } : {}) });

export const MODELS: Model[] = [
  moto("cg-160", "Honda", "CG 160", 45.9), moto("bros-160", "Honda", "NXR 160 Bros", 47), moto("biz-125", "Honda", "Biz 125", 62.8), moto("pop-110i", "Honda", "Pop 110i", 49.1),
  moto("pcx-160", "Honda", "PCX 160", 44.5), moto("pcx-150", "Honda", "PCX 150", 41.4), moto("elite-125", "Honda", "Elite 125", 49.9),
  moto("factor-150-2026", "Yamaha", "Factor 150", 55.3, { from: 2026 }), moto("factor-150", "Yamaha", "Factor 150", undefined, { to: 2025 }), moto("fz15", "Yamaha", "Fazer FZ15", 49.9),
  moto("fz25", "Yamaha", "Fazer FZ25", 37), moto("crosser-150", "Yamaha", "Crosser 150", 43.1), moto("lander-250", "Yamaha", "Lander 250", 39.4), moto("r15", "Yamaha", "R15", 54.7),
  moto("mottu-sport-110i", "Mottu", "Sport 110i", 65),
  moto("cg-150", "Honda", "CG 150"), moto("cg-125", "Honda", "CG 125"), moto("xre-190", "Honda", "XRE 190"), moto("xre-300", "Honda", "XRE 300"), moto("sahara-300", "Honda", "Sahara 300"), moto("cb-300f", "Honda", "CB 300F Twister"), moto("cb-250f", "Honda", "CB 250F Twister"), moto("adv", "Honda", "ADV"),
  moto("factor-125", "Yamaha", "Factor 125"), moto("fazer-150", "Yamaha", "Fazer 150"), moto("nmax-160", "Yamaha", "NMax 160"), moto("fluo-125", "Yamaha", "Fluo 125"), moto("neo-125", "Yamaha", "Neo 125"),
  moto("dk-150", "Haojue", "DK 150"), moto("dr-160", "Haojue", "DR 160"),

  car("onix-10", "Chevrolet", "Onix 1.0", [13.8, 9.6], { from: 2020 }), car("onix-10-turbo", "Chevrolet", "Onix 1.0 Turbo", [13.5, 9.3]), car("onix-plus-10", "Chevrolet", "Onix Plus 1.0", [13.9, 9.7]), car("onix-plus-turbo", "Chevrolet", "Onix Plus 1.0 Turbo", [13.5, 9.2]),
  car("hb20-10", "Hyundai", "HB20 1.0", [13.3, 9.9], { from: 2020 }), car("hb20s-10", "Hyundai", "HB20S 1.0", [13.4, 9.7], { from: 2020 }),
  car("kwid", "Renault", "Kwid", [14.6, 10.4]), car("mobi", "Fiat", "Mobi 1.0", [14, 9.8]), car("argo-10", "Fiat", "Argo 1.0", [13.6, 9.4]), car("cronos-10", "Fiat", "Cronos 1.0", [13.4, 9.7]),
  car("polo-10", "Volkswagen", "Polo 1.0", [13.5, 9.3]), car("virtus-10", "Volkswagen", "Virtus 1.0", [13.2, 9.2]), car("p208-10", "Peugeot", "208 1.0", [13.6, 9.5]),
  car("onix-10-2019", "Chevrolet", "Onix 1.0", [12.9, 8.8], { to: 2019 }), car("onix-14", "Chevrolet", "Onix 1.4", [12.5, 8.6], { to: 2019 }), car("prisma-10", "Chevrolet", "Prisma 1.0", [13.1, 8.9]), car("prisma-14", "Chevrolet", "Prisma 1.4", [12.9, 8.8]),
  car("hb20-10-2019", "Hyundai", "HB20 1.0", [12.5, 8.5], { to: 2019 }), car("hb20-16", "Hyundai", "HB20 1.6", [11.6, 8.1], { to: 2019 }),
  car("ka-10", "Ford", "Ka 1.0", [13.4, 9.2]), car("ka-15", "Ford", "Ka 1.5", [12.5, 8.4]), car("gol-10", "Volkswagen", "Gol 1.0", [12.9, 9]), car("gol-16", "Volkswagen", "Gol 1.6", [11.1, 7.8]),
  car("sandero-10", "Renault", "Sandero 1.0", [14.2, 9.5]), car("sandero-16", "Renault", "Sandero 1.6", [12.8, 8.6]),
  car("strada-14", "Fiat", "Strada 1.4", [10.8, 7.4]), car("saveiro-16", "Volkswagen", "Saveiro 1.6", [10.8, 7.5]), car("creta-16", "Hyundai", "Creta 1.6", [10.1, 7.1]),
  car("voyage", "Volkswagen", "Voyage"), car("fox", "Volkswagen", "Fox"), car("logan", "Renault", "Logan"), car("etios", "Toyota", "Etios"), car("yaris", "Toyota", "Yaris"), car("corolla", "Toyota", "Corolla"),
  car("versa", "Nissan", "Versa"), car("march", "Nissan", "March"), car("city", "Honda", "City"), car("fit", "Honda", "Fit"), car("cobalt", "Chevrolet", "Cobalt"), car("spin", "Chevrolet", "Spin"),
  car("siena", "Fiat", "Grand Siena"), car("uno", "Fiat", "Uno"), car("palio", "Fiat", "Palio"), car("fiorino", "Fiat", "Fiorino"), car("kangoo", "Renault", "Kangoo"), car("c3", "Citroën", "C3"),
];

export const modelOf = (id: string | null | undefined) => MODELS.find((m) => m.id === id) ?? null;
/** Aditivada não muda o consumo publicado. GNV e diesel não têm número aqui. */
export const officialUse = (model: string | null | undefined, fuel: Fuel | null): number | null => {
  const kml = modelOf(model)?.kml;
  return (fuel === "gasolina" || fuel === "aditivada" ? kml?.gasolina : fuel === "etanol" ? kml?.etanol : null) ?? null;
};
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
/** "pcx160", "PCX" e "honda pcx" acham a mesma moto. */
export const findModels = (type: Model["type"], text: string) => {
  const words = text.trim().split(/\s+/).map(plain).filter(Boolean);
  return MODELS.filter((m) => m.type === type && words.every((w) => plain(m.brand + m.name).includes(w)));
};

/** O desenho do veículo. Modelo desconhecido usa o mais comum do tipo. */
export type Shape = "scooter" | "cub" | "street" | "trail" | "sport" | "hatch" | "sedan" | "suv" | "pickup" | "van" | "bike";
const SHAPES: [Shape, RegExp][] = [
  ["scooter", /pcx|elite|nmax|xmax|fluo|neo|lead|adv|burgman|sh ?\d|citycom|scooter|dafra maxsym|vespa/], ["cub", /biz|pop|cub|dream|crypton|mottu|sport 110/], ["trail", /bros|xre|sahara|crosser|lander|tenere|dr ?1\d\d|tornado|falcon|versys|gs ?\d|himalayan|trail/], ["sport", /\br ?\d{1,2}\b|ninja|cbr/],
  ["sedan", /plus|hb20s|cronos|virtus|prisma|voyage|logan|corolla|versa|city|cobalt|siena|etios sedan|yaris sedan|civic|sentra/], ["suv", /creta|kicks|tracker|t-?cross|nivus|renegade|compass|duster|hr-?v|pulse|fastback|spin/], ["pickup", /strada|saveiro|montana|toro|hilux|s10|ranger|oroch/], ["van", /fiorino|kangoo|doblo|partner|master|sprinter|kombi|express/],
];
const MOTO: Shape[] = ["scooter", "cub", "trail", "sport"];
export const shapeOf = (vehicle: "carro" | "moto" | "bicicleta", model?: string | null): Shape => {
  if (vehicle === "bicicleta") return "bike";
  const m = modelOf(model), name = (m ? `${m.brand} ${m.name}` : model ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), bike = vehicle === "moto";
  return SHAPES.find(([shape, words]) => MOTO.includes(shape) === bike && words.test(name))?.[0] ?? (bike ? "street" : "hatch");
};

/** Cores de pintura. A primeira vale enquanto a pessoa não escolhe. */
export const PAINTS = [
  { id: "branco", label: "Branco", hex: "#eef1ef", shade: "#c3cbc7" }, { id: "prata", label: "Prata", hex: "#aeb8b4", shade: "#87928e" }, { id: "cinza", label: "Cinza", hex: "#75807c", shade: "#58625e" },
  { id: "preto", label: "Preto", hex: "#4a5450", shade: "#333b38" }, { id: "vermelho", label: "Vermelho", hex: "#e23b3b", shade: "#a92a2c" }, { id: "azul", label: "Azul", hex: "#3a7be0", shade: "#2a5aa8" },
  { id: "verde", label: "Verde", hex: "#1fd18a", shade: "#159a65" }, { id: "amarelo", label: "Amarelo", hex: "#f4c430", shade: "#c1971b" }, { id: "laranja", label: "Laranja", hex: "#f27b2c", shade: "#b9581a" }, { id: "marrom", label: "Marrom", hex: "#8a5a3c", shade: "#66412a" },
] as const;
