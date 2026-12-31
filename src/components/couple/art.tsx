import { cn } from "@/lib/utils";
import { IDEAS, type PlaceKind, type WishKind } from "@/lib/coupleLife";

/** As fotos prontas do Couple ficam em public/couple, uma por chave. Autores em CREDITOS.txt. */
export const ART_KEYS = ["picnic", "sunset", "cook", "breakfast", "museum", "street", "dinner", "stars", "bike", "cinema", "city", "park", "noodles", "road", "mountain", "games", "music", "dessert", "waterfall", "pizza", "beach"] as const;
type ArtKey = (typeof ART_KEYS)[number];
export const photoOf = (key: ArtKey) => `/couple/${key}.webp`;
/** A foto de cada tipo de desejo, para quando ele não tem uma. */
export const wishPhoto = (kind: WishKind) => `/couple/wish-${kind}.webp`;

/** As ideias prontas têm cada uma a sua cena. */
const BY_IDEA: Record<string, ArtKey> = {
  picnic: "picnic", sunset: "sunset", cook: "cook", breakfast: "breakfast", museum: "museum", street: "street", blind: "dinner", firstdate: "park", stars: "stars", bike: "bike", cinema: "cinema", tourist: "city",
  newkitchen: "noodles", roadtrip: "road", gamenight: "games", music: "music", dessert: "dessert", hike: "waterfall",
};
/** Um lugar sem foto ganha a cena que combina com o nome dele. */
const BY_NAME: [ArtKey, PlaceKind[], RegExp][] = [
  ["picnic", ["eat", "visit", "trip"], /piquenique|picnic/],   ["pizza", ["eat"], /pizz/], ["noodles", ["eat"], /japon|japan|sushi|temak|ramen|lamen|chines|corean|korean|tailand|thai|oriental|yakisoba/], ["dessert", ["eat"], /sorvet|gelat|\bacai|doceria|confeit|sobremesa|ice cream|dessert/],
  ["breakfast", ["eat"], /\bcafe|cafeteria|padaria|brunch|coffee|bakery|breakfast/], ["street", ["eat", "visit"], /\bfeira|mercad|market|\bfair\b/], ["cinema", ["visit"], /\bcine|movie/], ["music", ["visit", "eat"], /\bshow|festival|concert|musica|karaok/],
  ["museum", ["visit"], /museu|galeria|gallery|teatro|theat|exposic|pinacoteca|palacio|centro cultural|biblioteca|castelo/], ["beach", ["visit", "trip"], /praia|beach|\bilha|island|litoral|\bmar\b/], ["waterfall", ["visit", "trip"], /cachoeira|waterfall|trilha|\btrail|\bhik/],
  ["sunset", ["visit", "trip"], /mirante|por do sol|sunset|lookout|viewpoint/], ["stars", ["visit", "trip"], /camping|acamp|estrela|\bstars/], ["bike", ["visit"], /bicicleta|ciclovia|\bbike/], ["park", ["visit"], /parque|jardim|\bpraca|bosque|\bpark|garden|\bhorto/], ["city", ["visit", "trip"], /centro|bairro|downtown|city|cidade/],
];
const BY_KIND: Record<PlaceKind, ArtKey> = { eat: "dinner", visit: "park", trip: "mountain" };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const artOf = (kind: PlaceKind, seed: string, name?: string | null): ArtKey => {
  // Encontro marcado a partir de uma ideia guarda só o título dela.
  const idea = BY_IDEA[seed] ?? BY_IDEA[IDEAS.find((i) => i.title === name)?.key ?? ""];
  if (idea) return idea;
  const n = plain(name ?? "");
  return BY_NAME.find(([, kinds, re]) => kinds.includes(kind) && re.test(n))?.[0] ?? BY_KIND[kind];
};

/* ---------- Datas ---------- */
export type DateArtKey = "xmas" | "lovers" | "together" | "birthday" | "own";
export const datePhoto = (art: DateArtKey) => `/couple/date-${art}.webp`;
export const DateArt = ({ art, className }: { art: DateArtKey; className?: string }) => <img src={datePhoto(art)} alt="" aria-hidden draggable={false} loading="lazy" className={cn("object-cover", className)} />;
