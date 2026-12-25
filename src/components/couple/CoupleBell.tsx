import { useMemo, useState, type ReactNode } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { couplePath, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Couple } from "@/hooks/useCouple";
import { useCoupleLife } from "@/hooks/useCoupleLife";
import { useCoupleMoney } from "@/hooks/useCoupleMoney";
import { useWhere } from "@/hooks/useWhere";
import { addDays, ahead, type AgendaItem } from "@/lib/coupleCalendar";
import { daysBetween, placeState } from "@/lib/coupleLife";
import { billsOn, Bubbles, lookOf, marksOf } from "./agenda";
import { CORAL } from "./CoupleLove";
import { Bow, wrapStyle } from "./gift";
import { inDays } from "./OutingsTab";
import { brl, Face } from "./parts";
import { Picture } from "./scenes";

const SECTION: Record<AgendaItem["kind"], CoupleSectionKey> = { event: "calendar", outing: "outings", date: "dates", bill: "bills" };

/** Sino do Couple: o presente que espera, os lugares do par e o que vem nos próximos 7 dias. */
export const CoupleBell = ({ couple }: { couple: Couple }) => {
  const store = useCoupleMoney(couple), life = useCoupleLife(couple);
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const asked = useWhere(couple).state === "asked";
  const loading = store.loading || life.loading, failed = store.failed || life.failed;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const me = store.me?.id ?? "", other = store.people.find((p) => !p.me);
  const { events, outings, dates, wishes, places, votes } = life.data;
  const week = useMemo(() => ahead({ events, outings }, marksOf(couple, dates), billsOn(store, [today, addDays(today, 6)]), today, 7),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, outings, dates, couple.started_at, couple.created_at, store.data, store.pair, today]);
  const gift = wishes.find((w) => w.member_id === me && w.given_at && !w.opened_at);
  const cards = places.filter((p) => { const s = placeState(p, votes, me); return !p.visited_on && s.other && s.mine === null; });
  const count = loading || failed ? 0 : week.length + (gift ? 1 : 0) + (cards.length ? 1 : 0) + (asked ? 1 : 0);
  const go = (to: CoupleSectionKey) => { setOpen(false); navigate(couplePath(to)); window.scrollTo({ top: 0 }); };
  const row = (key: string, to: CoupleSectionKey, art: ReactNode, title: string, line: string, end?: string) => (
    <li key={key}>
      <button type="button" onClick={() => go(to)} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none">
        <span className="flex w-[54px] shrink-0 justify-center">{art}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-medium">{title}</span><span className="block truncate text-[12.5px] text-muted-foreground">{line}</span></span>
        {end && <span className="text-[13.5px] font-semibold tabular-nums">{end}</span>}
      </button>
    </li>
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={count ? `Avisos de vocês: ${count}` : "Avisos de vocês"} className="relative grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Bell className="h-[18px] w-[18px]" />
          {count > 0 && <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums" style={{ background: CORAL, color: "#2B0B08" }}>{count}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(360px,calc(100vw-24px))] rounded-[20px] border-0 bg-card p-2">
        <div className="max-h-[min(440px,66svh)] overflow-y-auto">
          {(gift || asked || cards.length > 0) && (
            <ul className="mb-1">
              {gift && row("gift", "wishes", <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-xl" style={wrapStyle(gift.id)}><Bow className="w-9" /></span>, `${store.person(gift.given_by)?.name ?? "Seu par"} te deu um presente`, "Toque para abrir")}
              {asked && row("where", "places", <Face person={other ?? null} size={44} />, `${other?.name ?? "Seu par"} quer aparecer no mapa com você`, "Toque para ver e aceitar")}
              {cards.length > 0 && row("cards", "places", <Picture kind={cards[0].kind} seed={cards[0].id} name={cards[0].name} src={life.photo(cards[0].image_path)} className="h-11 w-11 rounded-xl" />, `${other?.name ?? "Seu par"} quer ir a ${cards.length} ${cards.length === 1 ? "lugar" : "lugares"}`, "Veja se dá match")}
            </ul>
          )}
          <p className="px-2.5 pb-1.5 pt-2 text-[14px] font-semibold">Próximos 7 dias</p>
          {loading ? <p className="px-2.5 pb-4 pt-1 text-[14px] text-muted-foreground">Carregando...</p> : failed ? <p className="px-2.5 pb-4 pt-1 text-[14px] text-muted-foreground">Não deu para carregar os avisos agora.</p> : week.length === 0 ? <p className="px-2.5 pb-4 pt-1 text-[14px] text-muted-foreground">Nada marcado para vocês esta semana.</p> : (
            <ul>{week.map(({ day, item }) => {
              const look = lookOf(item, store, life);
              return row(item.key, SECTION[item.kind], look.place ? <Picture kind={look.place.kind} seed={look.place.id} name={look.place.name} src={look.photo} className="h-11 w-11 rounded-xl" /> : <Bubbles look={look} size={30} ring="hsl(var(--card))" />, item.title, `${inDays(daysBetween(today, day))}${item.time ? `, às ${item.time}` : ""}`, item.kind === "bill" ? brl(item.due.amount) : undefined);
            })}</ul>
          )}
        </div>
        <button type="button" onClick={() => go("calendar")} className="mt-1 h-11 w-full rounded-xl text-[14.5px] font-semibold transition hover:brightness-105" style={{ background: CORAL, color: "#2B0B08" }}>Abrir calendário</button>
      </PopoverContent>
    </Popover>
  );
};
