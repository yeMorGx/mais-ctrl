import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { CalendarPlus, Check, ExternalLink, Heart, Instagram, MapPin, Pencil, Plus, RotateCcw, Star, Trash2, X } from "lucide-react";
import { Field, Segment } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { couplePath } from "@/components/dashboard/shell/sections";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { serif } from "@/components/story/chapters";
import { useToast } from "@/hooks/use-toast";
import { useMyPlace } from "@/hooks/useMyPlace";
import { useDevices } from "@/hooks/useDevices";
import { useWhere } from "@/hooks/useWhere";
import { hasPhone, onComputer } from "@/lib/devices";
import type { Suggestion } from "@/hooks/useNearby";
import { googlePhoto, type LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore, Person } from "@/hooks/useCoupleMoney";
import { cleanUrl, FREE_PLACES, IDEAS, placeState, siteOf, type Place, type PlaceKind } from "@/lib/coupleLife";
import { homeArea, placeAt, type Point } from "@/lib/places";
import { instagramHandle, instagramOf, mapLinkIn, placeFromLink, readShared, type Shared } from "@/lib/shareLink";
import { isTogether, minutesAgo, myStay, ourStay, seenText, STALE, stayOf, theirStay, type Home } from "@/lib/where";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";
import { FormDialog, type Save } from "./CoupleDialogs";
import { Nearby } from "./Nearby";
import { Hearts, HeartsBurst, Moment, PremiumAsk } from "./gift";
import { HomeDialog } from "./HomeDialog";
import { MapOnPhone } from "./MapOnPhone";
import type { House, Pin } from "./PlacesMap";
import type { SaveLife } from "./life";
import { brl, Face, monthName, Panel } from "./parts";
import { PhotoField, type Picked } from "./PhotoField";
import { Picture } from "./scenes";
import { useNovo } from "./useNovo";
import { TogetherBar, useNow } from "./TogetherBar";
import { VisitDialog } from "./VisitDialog";
import { WhereField, type Where } from "./WhereField";

// O mapa é pesado: só baixa quando a pessoa abre Lugares.
const PlacesMap = lazy(() => import("./PlacesMap").catch(() => ({ default: () => <p role="alert" className="rounded-[24px] bg-card p-6 text-[14.5px] text-muted-foreground">O mapa não carregou. Abra Lugares de novo com internet.</p> })));

export const PLACE_KIND: Record<PlaceKind, string> = { eat: "Para comer", visit: "Para visitar", trip: "Para viajar" };
const PASSED = "ctrl.couple.ideas";
const readPassed = (): string[] => { try { return JSON.parse(localStorage.getItem(PASSED) ?? "[]"); } catch { return []; } };
type Card = { id: string; title: string; kind: PlaceKind; place: Place | null };

/** Lugares: cartas para deslizar, o que os dois querem e o passaporte do que já viveram. */
export const PlacesTab = ({ store, life, today, save, saveMoney }: { store: CoupleStore; life: LifeStore; today: string; save: SaveLife; saveMoney: Save }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const me = store.me!, other = store.people.find((p) => p.id !== me?.id) ?? null;
  const { places, votes, homes } = life.data;
  const [form, setForm] = useState<{ editing: Place | null; at?: Point; shared?: Shared } | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const [match, setMatch] = useState<Place | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const [visit, setVisit] = useState<Place | null>(null);
  const [stamped, setStamped] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [passed, setPassed] = useState(readPassed);
  const open = places.filter((p) => !p.visited_on).map((p) => ({ p, s: placeState(p, votes, me?.id) }));
  const both = open.filter((x) => x.s.match).map((x) => x.p);
  const one = open.filter((x) => x.s.mine && !x.s.match).map((x) => x.p);
  const skipped = votes.filter((v) => v.member_id === me?.id && !v.want && open.some((x) => x.p.id === v.place_id));
  const been = places.filter((p) => p.visited_on).sort((a, b) => b.visited_on!.localeCompare(a.visited_on!));
  const deck: Card[] = [
    ...open.filter((x) => x.s.mine === null).map(({ p }) => ({ id: p.id, title: p.name, kind: p.kind, place: p })),
    ...IDEAS.filter((i) => !passed.includes(i.key) && !places.some((p) => p.name === i.title)).map((i) => ({ id: i.key, title: i.title, kind: i.kind, place: null })),
  ];
  const full = !life.premium && open.length >= FREE_PLACES;
  const limit = `No grátis cabem ${FREE_PLACES} lugares. No +Premium, quantos vocês quiserem.`;
  const add = (at?: Point, shared?: Shared) => (full ? setAsk(limit) : setForm({ editing: null, at, shared }));
  const pins = useMemo(() => places.flatMap((p): Pin[] => {
    if (p.lat === null || p.lng === null) return [];
    const place = { ...p, lat: p.lat, lng: p.lng };
    if (p.visited_on) return [{ place, state: "been", label: `Vocês foram em ${stampDay(p.visited_on)}` }];
    const s = placeState(p, votes, me?.id);
    if (s.mine === false) return [];
    if (s.match) return [{ place, state: "both", label: "Os dois querem" }];
    return [{ place, state: "one", label: s.mine ? `Esperando ${other?.name ?? "seu par"}` : `${other?.name ?? "Seu par"} quer ir` }];
  }), [places, votes, me?.id, other?.name]);
  const near = useMemo(() => homeArea(pins.map((x) => x.place))[0] ?? null, [pins]);
  const { me: here, checking, asking, locate, correct } = useMyPlace();
  const findMe = async () => {
    const got = await locate();
    if (got === "denied") toast({ title: "A localização está bloqueada", description: "Libere nas permissões do site e toque de novo.", variant: "destructive" });
    else if (got === "error") toast({ title: "Não deu para achar você agora", description: "Veja se a localização do aparelho está ligada e tente de novo.", variant: "destructive" });
    return typeof got === "object" ? got : null;
  };
  // Com a tela do mapa aberta, a posição do par é conferida mais vezes.
  const where = useWhere(store.demo ? null : store.couple, 15_000);
  const { mine, theirs } = where;
  // No computador, o mapa só aparece para quem tem o celular conectado. Sem ele, confere de tempos em tempos se conectou.
  const [computer] = useState(onComputer);
  const [linked, setLinked] = useState(false);
  const gate = useDevices({ enabled: computer && !store.demo, every: linked ? false : 15_000 });
  const phoneOn = hasPhone(gate.devices, Date.now());
  useEffect(() => { if (phoneOn) setLinked(true); }, [phoneOn]);
  const mapped = !computer || store.demo || phoneOn || gate.isError, waiting = !mapped && gate.isPending;
  const now = useNow();
  const [look, setLook] = useState(0);
  // Ligada, a pessoa vê no mapa a mesma posição que o par vê.
  const at = where.state === "none" || where.state === "asked" ? here : mine ?? here;
  const locateMe = async () => { const got = await findMe(); if (got && !computer && (where.state === "both" || where.state === "waiting")) void where.found(got); return got; };
  const move = (p: Point) => { correct(p); if (at === mine && mine) void where.fix(p); toast({ title: "Ponto salvo", description: "Ele vale sempre que você estiver neste lugar." }); };

  // Em casa, ou num lugar que o casal marcou.
  const known = useMemo(() => pins.map(({ place }) => ({ name: place.name, trip: place.kind === "trip", lat: place.lat, lng: place.lng })), [pins]);
  const myHome = homes.find((h) => h.member_id === me?.id) ?? homes.find((h) => !h.member_id) ?? null;
  const mineStay = at && stayOf(at, homes, known), theirsStay = where.state === "both" && theirs ? stayOf(theirs, homes, known) : null;
  const old = !!theirs && minutesAgo(theirs.seen_at, now) >= STALE;
  const theirLine = theirsStay && other ? theirStay(theirsStay, me.id, other.name, old) : null;
  const ours = mineStay ?? theirsStay, side = !!mine && !!theirs && isTogether(mine, theirs);
  const together = other ? ourStay(ours, me.id, other.name) : "";
  // Os dois na mesma casa, mesmo que o sinal separe um pouco os pontos.
  const inside = ours && "home" in ours && (side || (!!mineStay && !!theirsStay && "home" in theirsStay && theirsStay.home.id === ours.home.id)) ? ours.home : null;
  const pair = where.state === "both" && mine && theirs && me && other ? { me, other, mine, theirs, tag: theirLine && !old ? theirLine : `${other.name}, ${seenText(theirs.seen_at, now)}`, together, inside, old, live: where.always && minutesAgo(theirs.seen_at, now) < 5 } : null;
  const houses = homes.map((h): House => ({
    home: h, mine: h.member_id === null || h.member_id === me?.id,
    label: h.member_id === null ? "Nossa casa" : h.member_id === me?.id ? "Minha casa" : `Casa de ${other?.name ?? "seu par"}`,
    lit: [mineStay, old ? null : theirsStay].some((s) => !!s && "home" in s && s.home.id === h.id),
  }));
  const [homeForm, setHomeForm] = useState<{ home: Home | null } | null>(null);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const adjust = (id: string) => { setHomeForm(null); setAdjusting(id); document.querySelector(".couple-map")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const loose = open.filter((x) => x.p.lat === null && x.s.mine !== false).map((x) => x.p);
  useNovo({ lugar: (params) => { const text = params.get("compartilhado"); add(undefined, text ? readShared(text) : undefined); } });

  const swipe = (c: Card, want: boolean) => {
    if (c.place) {
      const other = placeState(c.place, votes, me.id).other;
      save([{ op: "insert", in: "votes", row: { place_id: c.place.id, member_id: me.id, want } }], "");
      if (want && other) setMatch(c.place);
      return true;
    }
    if (want && full) { setAsk(limit); return false; }
    if (want) {
      const id = crypto.randomUUID();
      save([{ op: "insert", in: "places", row: { id, name: c.title, kind: c.kind, url: null, price: null, note: null } }, { op: "insert", in: "votes", row: { place_id: id, member_id: me.id, want: true } }], "");
      return true;
    }
    const next = [...passed, c.id];
    setPassed(next);
    try { localStorage.setItem(PASSED, JSON.stringify(next)); } catch { /* modo privado */ }
    return true;
  };
  const want = (s: Suggestion) => {
    if (full) { setAsk(limit); return false; }
    const id = crypto.randomUUID();
    save([{ op: "insert", in: "places", row: { id, name: s.name, kind: s.kind, url: s.url, price: null, note: null, lat: s.lat, lng: s.lng, address: s.address, image_path: googlePhoto(s.photo) } }, { op: "insert", in: "votes", row: { place_id: id, member_id: me.id, want: true } }], `${s.name} no mapa de vocês`);
    setPlaced(id);
    return true;
  };
  const schedule = (p: Place) => navigate(`${couplePath("outings")}?novo=encontro&lugar=${p.id}`);
  const detail = places.find((p) => p.id === seen) ?? null;

  return (
    <div className="space-y-5">
      <div>
        {waiting ? <div className="h-[470px] animate-pulse rounded-[24px] bg-card sm:h-[520px]" /> : !mapped ? <MapOnPhone me={me} other={other} /> : <Suspense fallback={<div className="h-[470px] animate-pulse rounded-[24px] bg-card sm:h-[520px]" />}><PlacesMap pins={pins} photo={life.photo} here={at} hereTag={mineStay && myStay(mineStay, me.id, other?.name ?? "seu par")} houses={houses} adjusting={adjusting} onAdjust={(p) => { if (adjusting) void save([{ op: "update", in: "homes", id: adjusting, row: p }], ""); }} onAdjusted={() => setAdjusting(null)} onHome={(home) => setHomeForm({ home })} pair={pair} look={look} asking={asking} onLocate={locateMe} onCorrect={move} focus={placed} onOpen={setSeen} onMark={add} /></Suspense>}
        {me && other && (mapped || where.state !== "none") && <TogetherBar where={where} computer={computer} map={mapped} me={me} other={other} stay={side || (pair && inside) ? together : theirLine} onLocate={findMe} onSee={() => { setLook((n) => n + 1); document.querySelector(".couple-map")?.scrollIntoView({ behavior: "smooth", block: "center" }); }} />}
        {homeForm && me && <HomeDialog homes={homes} home={homeForm.home} me={me} other={other} near={here ?? near} save={save} onLocate={findMe} onAdjust={adjust} onClose={() => setHomeForm(null)} />}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[12.5px] text-muted-foreground">
          {mapped && loose.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-[13.5px]">Fora do mapa:
              {loose.slice(0, 3).map((p) => <button key={p.id} type="button" onClick={() => setForm({ editing: p })} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 font-medium text-foreground hover:bg-foreground/15"><MapPin className="h-3.5 w-3.5" style={{ color: CORAL }} />{p.name}</button>)}
              {loose.length > 3 && <span>{`e mais ${loose.length - 3}`}</span>}
            </p>
          )}
          {mapped && <p className="ml-auto"><a className="hover:underline" href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>, <a className="hover:underline" href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a>, <a className="hover:underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>}
        </div>
      </div>
      <Nearby coupleId={store.couple.id} near={myHome ?? near} atHome={!!myHome} here={here} checking={checking} asking={asking} onLocate={findMe} places={places} today={today} local={life.local} onWant={want} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
        <section aria-label="Cartas para escolher">
          <Deck cards={deck} photo={life.photo} other={other} onSwipe={swipe} onAdd={() => add()} />
          {skipped.length > 0 && <Button variant="ghost" size="sm" className="mx-auto mt-2 flex text-muted-foreground" onClick={() => save(skipped.map((v) => ({ op: "delete" as const, in: "votes" as const, id: v.id })), "")}><RotateCcw className="mr-2 h-3.5 w-3.5" />Rever os que você passou</Button>}
        </section>

        <div className="min-w-0 space-y-3">
          <Panel title="Os dois querem" action={<Button size="sm" onClick={() => add()}><Plus className="mr-1.5 h-4 w-4" />Novo lugar</Button>}>
            {both.length === 0 ? <p className="text-[14.5px] text-muted-foreground">Quando vocês dois quiserem o mesmo lugar, ele aparece aqui.</p> : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {both.map((p) => (
                  <li key={p.id} className="relative overflow-hidden rounded-[20px]">
                    <button type="button" onClick={() => setSeen(p.id)} className="relative block h-44 w-full text-left">
                      <Picture kind={p.kind} seed={p.id} name={p.name} src={life.photo(p.image_path)} className="absolute inset-0 h-full w-full" />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                      <span className="absolute left-3 top-3 flex -space-x-2">{store.people.map((x) => <span key={x.id} className="rounded-full bg-[#161616] p-[2px]"><Face person={x} size={26} /></span>)}</span>
                      <span className="absolute inset-x-4 bottom-3 pr-24 text-white"><span className="line-clamp-2 block text-[1.55rem] leading-[1.05]" style={serif}>{p.name}</span>{p.price !== null && <span className="mt-0.5 block text-[13px] tabular-nums">{Number(p.price) === 0 ? "De graça" : brl(Number(p.price))}</span>}</span>
                    </button>
                    <Button size="sm" className="absolute bottom-3 right-3" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => schedule(p)}>Marcar</Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {one.length > 0 && (
            <Panel title={`Esperando ${other?.name ?? "seu par"}`}>
              <ul className="-mx-2">
                {one.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSeen(p.id)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-secondary/40">
                      <Picture kind={p.kind} seed={p.id} name={p.name} src={life.photo(p.image_path)} className="h-12 w-12 shrink-0 rounded-xl" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{p.name}</span><span className="block text-[13px] text-muted-foreground">{PLACE_KIND[p.kind]}</span></span>
                      {p.price !== null && <span className="text-[14px] tabular-nums">{Number(p.price) === 0 ? "De graça" : brl(Number(p.price))}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>

      <Passport been={been} stamped={stamped} onOpen={setSeen} />

      <PlaceSheet place={detail} photo={life.photo(detail?.image_path ?? null)} drop={life.dropPhoto} mine={!!detail && placeState(detail, votes, me?.id).mine === true} onClose={() => setSeen(null)} save={save} saveMoney={saveMoney}
        onSchedule={schedule} onVisit={(p) => { setSeen(null); setVisit(p); }} onEdit={(p) => { setSeen(null); setForm({ editing: p }); }} />
      <PlaceForm open={!!form} editing={form?.editing ?? null} at={form?.at ?? null} shared={form?.shared ?? null} near={near ?? here} me={me} life={life} save={save} onClose={() => setForm(null)} onPlaced={setPlaced} />
      <VisitDialog what={visit ? { outing: null, place: visit } : null} store={store} today={today} save={save} saveMoney={saveMoney} onClose={() => setVisit(null)} onDone={(p) => setStamped(p?.id ?? null)} />
      <Match place={match} people={store.people} onClose={() => setMatch(null)} onSchedule={schedule} />
      <PremiumAsk what={ask} onClose={() => setAsk(null)} />
    </div>
  );
};

/* ---------- cartas ---------- */

const Deck = ({ cards, photo, other, onSwipe, onAdd }: { cards: Card[]; photo: LifeStore["photo"]; other: Person | null; onSwipe: (c: Card, want: boolean) => boolean; onAdd: () => void }) => {
  // Lado para onde a carta sai.
  const [out, setOut] = useState<1 | -1>(1);
  const top = cards[0];
  const go = (want: boolean) => { if (!top) return; setOut(want ? 1 : -1); onSwipe(top, want); };
  return (
    <div>
      <div className="relative mx-auto aspect-[.82] w-full max-w-[400px]" tabIndex={0} role="group" aria-label="Seta para a direita: quero ir. Seta para a esquerda: agora não."
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(true); if (e.key === "ArrowLeft") go(false); }}>
        {!top && (
          <div className="absolute inset-0 grid place-items-center rounded-[28px] border border-dashed border-foreground/15 p-8 text-center">
            <div><p className="text-[1.9rem] leading-tight" style={serif}>Vocês viram tudo</p><p className="mt-2 text-[14.5px] text-muted-foreground">Viu um lugar legal? Coloque aqui e {other?.name} decide do outro lado.</p><Button className="mt-5" onClick={onAdd}>Colocar um lugar</Button></div>
          </div>
        )}
        <AnimatePresence custom={out}>
          {cards.slice(0, 3).reverse().map((c) => <Postcard key={c.id} card={c} photo={photo(c.place?.image_path ?? null)} depth={cards.indexOf(c)} other={other} out={out} onSwipe={(want) => { setOut(want ? 1 : -1); return onSwipe(c, want); }} />)}
        </AnimatePresence>
      </div>
      {top && (
        <div className="mt-5 flex items-center justify-center gap-6">
          <button type="button" aria-label="Agora não" onClick={() => go(false)} className="grid h-14 w-14 place-items-center rounded-full bg-secondary text-muted-foreground transition hover:text-foreground active:scale-90"><X className="h-6 w-6" /></button>
          <button type="button" aria-label="Quero ir" onClick={() => go(true)} className="grid h-[72px] w-[72px] place-items-center rounded-full transition hover:brightness-105 active:scale-90" style={{ background: CORAL, color: "#2B0B08" }}><Heart className="h-8 w-8" fill="currentColor" /></button>
        </div>
      )}
    </div>
  );
};

const Postcard = ({ card, photo, depth, other, out, onSwipe }: { card: Card; photo: string | null; depth: number; other: Person | null; out: 1 | -1; onSwipe: (want: boolean) => boolean }) => {
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 260], [-14, 14]);
  const yes = useTransform(x, [20, 110], [0, 1]), no = useTransform(x, [-110, -20], [1, 0]);
  const p = card.place;
  return (
    <motion.article className={cn("absolute inset-0 touch-pan-y select-none overflow-hidden rounded-[28px] bg-[#FBF0E1] p-3 text-[#2B0B08] shadow-[0_18px_40px_-18px_rgba(0,0,0,.7)]", depth === 0 && "cursor-grab active:cursor-grabbing")}
      style={{ x, rotate }} aria-hidden={depth > 0} drag={depth === 0 ? "x" : false} dragSnapToOrigin dragElastic={0.9} dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 110 || Math.abs(i.velocity.x) > 600) onSwipe(i.offset.x > 0); }}
      initial={still ? false : { scale: 0.86, y: 46, opacity: 0 }} animate={{ scale: 1 - depth * 0.05, y: depth * 16, opacity: 1 }}
      variants={{ exit: (dir: 1 | -1) => (still ? { opacity: 0 } : { x: dir * 520, rotate: dir * 24, opacity: 0, transition: { duration: 0.35 } }) }} custom={out} exit="exit"
      transition={{ type: "spring", stiffness: 260, damping: 24 }}>
      <div className="relative h-[62%] overflow-hidden rounded-[18px]">
        <Picture kind={card.kind} seed={card.id} name={card.title} src={photo} className="absolute inset-0 h-full w-full" />
        {p?.instagram && <a href={p.instagram} target="_blank" rel="noopener noreferrer" tabIndex={depth ? -1 : 0} draggable={false} onPointerDownCapture={(e) => e.stopPropagation()} className="absolute bottom-3 left-3 inline-flex h-10 items-center gap-2 rounded-full bg-[#2B0B08]/85 px-4 text-[13.5px] font-medium text-[#FBF0E1] hover:bg-[#2B0B08]"><Instagram className="h-4 w-4" />{instagramHandle(p.instagram) ?? "Ver no Instagram"}</a>}
        <motion.span aria-hidden className="absolute left-4 top-4 -rotate-12 rounded-xl border-4 border-[#FBF0E1] bg-[#FF8E78] px-4 py-1.5 text-[1.3rem] font-bold text-[#2B0B08]" style={{ opacity: yes }}>Quero</motion.span>
        <motion.span aria-hidden className="absolute right-4 top-4 rotate-12 rounded-xl border-4 border-[#FBF0E1] bg-[#2B0B08] px-4 py-1.5 text-[1.3rem] font-bold text-[#FBF0E1]" style={{ opacity: no }}>Agora não</motion.span>
      </div>
      <div className="flex h-[38%] flex-col px-2.5 pt-4">
        <h3 className="line-clamp-2 text-[1.85rem] leading-[1.03]" style={serif}>{card.title}</h3>
        {p?.note && <p className="mt-1.5 line-clamp-1 text-[14px] text-[#2B0B08]/75">{p.note}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pb-2.5 text-[13.5px] font-medium text-[#2B0B08]/75">
          {p ? <span className="flex items-center gap-2"><Face person={other} size={26} />{other?.name} quer ir</span> : <span>Uma ideia para vocês</span>}
          {p && p.price !== null && <span className="font-semibold tabular-nums text-[#2B0B08]">{Number(p.price) === 0 ? "De graça" : brl(Number(p.price))}</span>}
        </div>
      </div>
    </motion.article>
  );
};

/** Os dois quiseram o mesmo lugar. */
const Match = ({ place, people, onClose, onSchedule }: { place: Place | null; people: Person[]; onClose: () => void; onSchedule: (p: Place) => void }) => {
  const still = useReducedMotion();
  if (!place) return null;
  const spring = (delay: number) => (still ? { duration: 0 } : { delay, type: "spring" as const, stiffness: 180, damping: 14 });
  return (
    <Moment open onClose={onClose} title="Vocês dois querem">
      <div className="relative flex h-40 w-72 items-center justify-center">
        {people.slice(0, 2).map((p, i) => (
          <motion.span key={p.id} className="absolute rounded-full ring-4 ring-[#FBF0E1]" initial={{ x: still ? (i ? 50 : -50) : i ? 420 : -420 }} animate={{ x: i ? 50 : -50 }} transition={spring(0.05)}><Face person={p} size={124} className="bg-[#2B0B08]" /></motion.span>
        ))}
        <HeartsBurst count={26} />
        <motion.span className="absolute z-10 grid h-16 w-16 place-items-center rounded-full" style={{ background: CORAL }} initial={{ scale: still ? 1 : 0 }} animate={{ scale: 1 }} transition={spring(0.45)}><Heart className="h-8 w-8 text-[#2B0B08]" fill="currentColor" /></motion.span>
      </div>
      <p className="mt-9 text-[3rem] leading-none sm:text-[4rem]" style={serif}>Vocês dois querem</p>
      <p className="mt-3 max-w-[30ch] text-[1.15rem] text-white/80">{place.name}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" className="h-12 px-7 text-[16px]" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => onSchedule(place)}>Marcar o dia</Button>
        <Button size="lg" variant="ghost" className="h-12 text-[16px] text-white hover:bg-white/10 hover:text-white" onClick={onClose}>Continuar vendo</Button>
      </div>
    </Moment>
  );
};

/* ---------- passaporte ---------- */

const INKS = ["#A83226", "#6B1F1A", "#C2523C"];
/** O dia no carimbo: 25 dez 2026. */
const stampDay = (iso: string) => `${Number(iso.slice(8, 10))} ${monthName(iso, "MMM")} ${iso.slice(0, 4)}`;
const Passport = ({ been, stamped, onOpen }: { been: Place[]; stamped: string | null; onOpen: (id: string) => void }) => {
  const still = useReducedMotion();
  return (
    <section aria-label="Passaporte" className="relative overflow-hidden rounded-[24px] bg-[#FBF0E1] p-5 text-[#2B0B08] sm:p-7">
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "repeating-radial-gradient(circle at 85% -20%, transparent 0 13px, rgba(142,42,42,.13) 13px 14px)" }} />
      <div className="relative flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-[2rem] leading-none" style={serif}>Passaporte de vocês</h2>
        <p className="text-[14px] font-medium">{been.length === 0 ? "Nenhum carimbo ainda" : `${been.length} ${been.length === 1 ? "carimbo" : "carimbos"}`}</p>
      </div>
      {been.length === 0 ? <p className="relative mt-4 max-w-[46ch] text-[14.5px] text-[#2B0B08]/75">Foram a um lugar daqui? Digam como foi e ele vira o primeiro carimbo.</p> : (
        <ul className="relative mt-6 flex flex-wrap justify-center gap-x-4 gap-y-5 sm:justify-start sm:gap-x-7">
          {been.map((p, i) => {
            const ink = INKS[i % INKS.length], fresh = p.id === stamped && !still;
            return (
              <motion.li key={p.id} initial={fresh ? { scale: 2.6, opacity: 0, rotate: 12 } : false} animate={{ scale: 1, opacity: 1, rotate: [-6, 4, -3, 7][i % 4] }} transition={{ type: "spring", stiffness: 420, damping: 20 }}>
                <button type="button" onClick={() => onOpen(p.id)} className={cn("flex h-[138px] w-[148px] flex-col items-center justify-center gap-1.5 border-[3px] p-3 text-center transition hover:scale-105", i % 3 === 1 ? "rounded-2xl" : "rounded-[50%]")} style={{ borderColor: ink, color: ink, outline: `1.5px solid ${ink}`, outlineOffset: -9 }}>
                  <span className="line-clamp-2 max-w-[112px] text-[1.15rem] leading-[1.02]" style={serif}>{p.name}</span>
                  {p.rating && <Hearts value={p.rating} size={11} />}
                  <span className="text-[11.5px] font-semibold tabular-nums">{stampDay(p.visited_on!)}</span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

/* ---------- um lugar ---------- */

const PlaceSheet = ({ place, photo, drop, mine, save, saveMoney, onClose, onSchedule, onVisit, onEdit }: { place: Place | null; photo: string | null; drop: LifeStore["dropPhoto"]; mine: boolean; save: SaveLife; saveMoney: Save; onClose: () => void; onSchedule: (p: Place) => void; onVisit: (p: Place) => void; onEdit: (p: Place) => void }) => {
  const confirm = useConfirm();
  if (!place) return null;
  const pinned = place.lat !== null && place.lng !== null;
  const map = pinned ? `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`;
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
        <DialogHeader className="sr-only"><DialogTitle>{place.name}</DialogTitle><DialogDescription>{PLACE_KIND[place.kind]}</DialogDescription></DialogHeader>
        <Picture kind={place.kind} seed={place.id} name={place.name} src={photo} className="mt-5 aspect-[1.5] w-full rounded-[20px]" />
        <div>
          <p className="text-[1.9rem] leading-tight" style={serif}>{place.name}</p>
          <p className="mt-1 text-[14.5px] text-muted-foreground">{[PLACE_KIND[place.kind], place.price === null ? null : Number(place.price) === 0 ? "de graça" : brl(Number(place.price)), place.note].filter(Boolean).join(", ")}</p>
          {place.address && <p className="mt-1 text-[14px] text-muted-foreground">{place.address}</p>}
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[14px] font-medium text-primary">
            <a href={map} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:underline"><MapPin className="h-3.5 w-3.5" />{pinned ? "Como chegar" : "Procurar no mapa"}</a>
            {place.url && <a href={place.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:underline">{mapLinkIn(place.url) ? "Ver no Google Maps" : `Abrir ${siteOf(place.url)}`}<ExternalLink className="h-3.5 w-3.5" /></a>}
            {place.instagram && <a href={place.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:underline"><Instagram className="h-3.5 w-3.5" />{instagramHandle(place.instagram) ?? "Ver no Instagram"}</a>}
          </p>
          {place.visited_on && <p className="mt-3 flex flex-wrap items-center gap-3 text-[14px]" style={{ color: CORAL }}><Hearts value={place.rating ?? 0} />{place.again ? "Vocês voltariam" : "Uma vez bastou"}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2 h-12 text-[16px]" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => onSchedule(place)}><CalendarPlus className="mr-2 h-4 w-4" />{place.visited_on ? "Marcar de novo" : "Marcar o dia"}</Button>
          {!place.visited_on && <Button variant="outline" onClick={() => onVisit(place)}><Check className="mr-2 h-4 w-4" />Já fomos</Button>}
          {place.kind === "trip" && !place.visited_on && Number(place.price) > 0 && <Button variant="outline" onClick={async () => { onClose(); saveMoney([{ op: "insert", in: "dreams", row: { name: place.name, target_amount: Number(place.price), deadline: null, current_amount: 0, image_url: null } }], "Virou um sonho. Agora é guardar.", { action: "criou o sonho", name: place.name }); }}><Star className="mr-2 h-4 w-4" />Virar sonho</Button>}
          <Button variant="outline" onClick={() => onEdit(place)}><Pencil className="mr-2 h-4 w-4" />Editar</Button>
          <Button variant="outline" onClick={async () => { if (!(await confirm({ title: `Excluir "${place.name}"?`, description: mine || place.visited_on ? "O lugar some para vocês dois." : "Some para vocês dois, mesmo que seu par queira ir.", confirmLabel: "Excluir" }))) return; onClose(); if (await save([{ op: "delete", in: "places", id: place.id }], "Lugar excluído")) void drop(place.image_path); }}><Trash2 className="mr-2 h-4 w-4" />Excluir</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const BLANK = { name: "", kind: "eat" as PlaceKind, url: "", instagram: "", price: "", note: "" };
const PlaceForm = ({ open, editing, at, shared, near, me, life, save, onClose, onPlaced }: { open: boolean; editing: Place | null; at: Point | null; shared: Shared | null; near: Point | null; me: Person; life: LifeStore; save: SaveLife; onClose: () => void; onPlaced: (id: string) => void }) => {
  const [where, setWhere] = useState<Where | null>(null);
  const [f, setF] = useState(BLANK);
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [reading, setReading] = useState(false);
  const [start, setStart] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setError(null); setPhoto(null); setF(editing ? { name: editing.name, kind: editing.kind, url: editing.url ?? "", instagram: editing.instagram ?? "", price: editing.price === null ? "" : String(editing.price), note: editing.note ?? "" } : { ...BLANK, name: shared?.name ?? "", ...(shared?.link ? { [shared.from === "instagram" ? "instagram" : "url"]: shared.link } : {}) }); } }, [open, editing, shared]);
  useEffect(() => {
    setReading(false); setStart("");
    if (!open) return;
    if (editing) { setWhere(editing.lat !== null && editing.lng !== null ? { lat: editing.lat, lng: editing.lng, address: editing.address ?? "" } : null); return; }
    setWhere(at && { ...at, address: "" });
    if (!at && shared) {
      // Veio de outro app: o ponto sai do link do mapa. Sem isso, a busca já abre com o nome.
      if (shared.from !== "map" || !shared.link) { setStart(shared.name); return; }
      const stop = new AbortController();
      setReading(true);
      placeFromLink(shared.link, shared.name, stop.signal).catch(() => null).then((x) => {
        if (stop.signal.aborted) return;
        setReading(false);
        if (!x) { setStart(shared.name); setError("O link não mostrou o ponto. Procure o lugar em Onde fica."); return; }
        setWhere({ lat: x.lat, lng: x.lng, address: x.address || x.name });
        setF((f) => ({ ...f, name: f.name || x.name, ...(x.kind ? { kind: x.kind } : {}) }));
      });
      return () => stop.abort();
    }
    if (!at) return;
    // Ponto tocado no mapa: descobre o endereço. O ponto fica onde a pessoa tocou.
    const stop = new AbortController();
    placeAt(at, stop.signal).then((f) => { if (f) setWhere((w) => w && { ...w, address: f.address || f.name }); }).catch(() => { /* fica só o ponto */ });
    return () => stop.abort();
  }, [open, editing, at, shared]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  const submit = async () => {
    const url = cleanUrl(f.url), instagram = instagramOf(f.instagram), price = f.price === "" ? null : Number(f.price.replace(",", "."));
    if (!f.name.trim()) return setError("Diga qual é o lugar.");
    if (f.url.trim() && !url) return setError("Esse link não parece um site. Copie o endereço inteiro.");
    if (f.instagram.trim() && !instagram) return setError("Esse Instagram não parece certo. Use o @ do lugar ou cole o link.");
    if (price !== null && !(price >= 0)) return setError("O valor precisa ser um número.");
    const id = editing?.id ?? crypto.randomUUID();
    setBusy(true);
    let path: string | null = null;
    try { if (photo) path = await life.upload(photo.blob, "lugar"); } catch { setBusy(false); return setError("Não deu para enviar a foto. Confira a internet e tente de novo."); }
    // Sem foto nova, a coluna fica fora: a cópia da foto do Google pode estar entrando agora.
    const row = { name: f.name.trim(), kind: f.kind, url, instagram, price, note: f.note.trim() || null, lat: where?.lat ?? null, lng: where?.lng ?? null, address: where?.address || null, ...(path && { image_path: path }) };
    // Quem coloca o lugar já quer ir.
    const ok = await save(editing ? [{ op: "update", in: "places", id, row }] : [{ op: "insert", in: "places", row: { id, ...row } }, { op: "insert", in: "votes", row: { place_id: id, member_id: me.id, want: true } }], editing ? "Lugar atualizado" : "Lugar na pilha do seu par");
    if (photo) void life.dropPhoto(ok ? editing?.image_path ?? null : path);
    setBusy(false);
    if (ok) { if (where) onPlaced(id); onClose(); }
  };
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar lugar" : "Novo lugar"} hint={editing ? undefined : "Vira uma carta para o seu par. Se os dois quiserem, dá match."} error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Colocar"}>
      <Segment label="Tipo de lugar" value={f.kind} onChange={(kind) => set({ kind })} options={[["eat", "Comer"], ["visit", "Visitar"], ["trip", "Viajar"]]} />
      {reading ? (
        <p role="status" className="flex h-12 items-center gap-3 rounded-xl bg-secondary/60 px-3.5 text-[14px]"><MapPin className="h-4 w-4 shrink-0 animate-bounce motion-reduce:animate-none" style={{ color: CORAL }} />Achando o lugar no mapa...</p>
      ) : <WhereField value={where} near={near} start={start} onClear={() => setWhere(null)} onPick={(x, link) => { const own = f.name.trim() && f.name.trim() !== x.name; setWhere({ lat: x.lat, lng: x.lng, address: (own ? [x.name, x.address].filter(Boolean).join(", ") : x.address || x.name).slice(0, 200) }); set({ ...(f.name.trim() ? {} : { name: x.name }), ...(x.kind ? { kind: x.kind } : {}), ...(link && !f.url.trim() ? { url: link } : {}) }); }} />}
      <PhotoField shown={photo?.url ?? life.photo(editing?.image_path ?? null)} alt="Foto do lugar" onPick={(p) => { setPhoto(p); setError(null); }} onError={setError} />
      <Field label="Nome" htmlFor="cp-name"><Input id="cp-name" maxLength={80} placeholder="Ex.: Aquele japonês novo" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Instagram" htmlFor="cp-insta"><Input id="cp-insta" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={500} placeholder="@ do lugar ou link do post" value={f.instagram} onChange={(e) => set({ instagram: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quanto deve dar (R$)" htmlFor="cp-price"><Input id="cp-price" type="number" step="0.01" min={0} placeholder="0,00" value={f.price} onChange={(e) => set({ price: e.target.value })} /></Field>
        <Field label="Site ou outro link" htmlFor="cp-url"><Input id="cp-url" inputMode="url" maxLength={2000} value={f.url} onChange={(e) => set({ url: e.target.value })} /></Field>
      </div>
      <Field label="Recado" htmlFor="cp-note"><Input id="cp-note" maxLength={200} placeholder="Ex.: dizem que a sobremesa é ótima" value={f.note} onChange={(e) => set({ note: e.target.value })} /></Field>
    </FormDialog>
  );
};
