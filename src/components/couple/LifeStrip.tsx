import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket } from "lucide-react";
import { couplePath, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { serif } from "@/components/story/chapters";
import type { Couple } from "@/hooks/useCouple";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { daysBetween, IDEAS, placeState, reminder } from "@/lib/coupleLife";
import { CORAL } from "./CoupleLove";
import { DateArt } from "./art";
import { dateArt, dateIcon, useMoments } from "./DatesTab";
import { Bow, wrapStyle } from "./gift";
import { inDays } from "./OutingsTab";
import { day } from "./parts";
import { Picture, Scene } from "./scenes";

/** Logo abaixo da foto, em Nosso mês: o presente que espera, a data perto, o próximo encontro e as cartas do par. No máximo três. */
export const LifeStrip = ({ couple, store, life, today }: { couple: Couple; store: CoupleStore; life: LifeStore; today: string }) => {
  const navigate = useNavigate();
  const list = useMoments(couple, life.data.dates, today);
  const me = store.me?.id ?? "", other = store.people.find((p) => p.id !== me);
  if (life.loading || life.failed) return null;
  const { wishes, outings, places, votes } = life.data;
  const gift = wishes.find((w) => w.member_id === me && w.given_at && !w.opened_at);
  const next = outings.filter((o) => !o.done_at).sort((a, b) => a.scheduled_on.localeCompare(b.scheduled_on))[0];
  const spot = next && places.find((p) => p.id === next.place_id);
  const cards = places.filter((p) => { const s = placeState(p, votes, me); return !p.visited_on && s.other && s.mine === null; });
  const date = list[0], near = date && reminder(date.days);
  const tile = (key: string, to: CoupleSectionKey, title: string, line: string, art: ReactNode) => (
    <button key={key} type="button" onClick={() => { navigate(couplePath(to)); window.scrollTo({ top: 0 }); }}
      className="group flex min-h-[104px] w-full min-w-[272px] flex-1 items-center gap-4 overflow-hidden rounded-[20px] bg-card pr-5 text-left transition hover:bg-secondary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      <span className="relative h-full min-h-[104px] w-[104px] shrink-0 overflow-hidden">{art}</span>
      <span className="min-w-0 py-3"><span className="line-clamp-2 block text-[1.35rem] leading-[1.05]" style={serif}>{title}</span><span className="mt-1.5 block text-[13.5px] text-muted-foreground">{line}</span></span>
    </button>
  );
  // No dia, o desenho da data. Antes dele, a contagem com o símbolo embaixo.
  const DateIcon = date && dateIcon(date);
  const count = date && DateIcon && (date.days === 0 ? <DateArt art={dateArt(date)} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110" />
    : <span className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: CORAL, color: "#2B0B08" }}><span className="text-[2.7rem] font-semibold leading-none tracking-tight tabular-nums">{date.days}</span><DateIcon className="mt-1.5 h-5 w-5" strokeWidth={2.2} /></span>);
  const tiles = [
    gift && tile("gift", "wishes", `${store.person(gift.given_by)?.name ?? "Seu par"} te deu um presente`, "Toque para abrir", <span className="absolute inset-0 grid place-items-center" style={wrapStyle(gift.id)}><Bow className="w-20 drop-shadow-lg" /></span>),
    near && date && tile("date", "dates", date.title, date.days === 0 ? "É hoje" : date.days === 1 ? "É amanhã" : `Faltam ${date.days} dias, ${day(date.on)}`, count),
    next && tile("next", "outings", next.title, next.scheduled_on < today ? "Como foi?" : `${inDays(daysBetween(today, next.scheduled_on))}${next.at_time ? `, às ${next.at_time.slice(0, 5)}` : ""}`, <Picture kind={spot?.kind ?? "visit"} seed={next.place_id ?? next.id} name={spot?.name ?? next.title} src={life.photo(spot?.image_path ?? null)} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110" />),
    cards.length > 0 && tile("cards", "places", `${other?.name} quer ir a ${cards.length} ${cards.length === 1 ? "lugar" : "lugares"}`, "Veja se dá match", <Picture kind={cards[0].kind} seed={cards[0].id} name={cards[0].name} src={life.photo(cards[0].image_path)} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-110" />),
    !next && tile("draw", "outings", "Raspe e descubra o próximo encontro", "Sem ter que escolher", <span className="absolute inset-0 grid place-items-center" style={{ background: "linear-gradient(135deg, #C9574A, #FF8E78 45%, #F7B5A6 60%, #B8473B)" }}><Ticket className="h-10 w-10 text-[#FFF3E6]" /></span>),
    !cards.length && tile("ideas", "places", IDEAS[0].title, "Uma ideia para vocês", <Scene kind={IDEAS[0].kind} seed={IDEAS[0].key} className="absolute inset-0 h-full w-full" />),
    !near && date && tile("later", "dates", date.title, `Faltam ${date.days} dias`, count),
  ].filter(Boolean).slice(0, 3);
  return <section aria-label="A dois" className="flex gap-3 overflow-x-auto [scrollbar-width:none]">{tiles}</section>;
};
