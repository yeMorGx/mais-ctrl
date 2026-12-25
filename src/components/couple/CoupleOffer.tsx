import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Heart, X } from "lucide-react";
import { couplePath } from "@/components/dashboard/shell/sections";
import { sans, serif } from "@/components/story/chapters";
import { logCoupleActivity, useCouple, type Couple } from "@/hooks/useCouple";
import { moneyOf, useCoupleMoney, type CoupleChange, type CoupleStore } from "@/hooks/useCoupleMoney";
import { supabase } from "@/integrations/supabase/client";
import { coupleMonth, isOnce, ownerShare } from "@/lib/couple";
import { monthOf } from "@/lib/cardMonth";
import { onCoupleOffer, type CoupleOffer as Offer, type OfferItem } from "@/lib/coupleOffer";
import { CORAL } from "./CoupleLove";
import { brl, day, Face, monthName } from "./parts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const INK = "#2B0B08";
/** Tempo na tela sem ninguém mexer. */
const WAIT = 14_000, DONE = 6_000;

/**
 * Leva algo do Meu espaço para o Couple. Depois de cadastrar, pergunta. Pelo botão direito, coloca direto.
 * Contas vão para Contas, investimentos para Patrimônio e tarefas com dia para o Calendário.
 */
export const CoupleOffer = ({ hidden, onOpen }: { hidden: boolean; onOpen: (path: string) => void }) => {
  const [offer, setOffer] = useState<{ key: number; what: Offer; now: boolean } | null>(null);
  useEffect(() => onCoupleOffer((what, now) => setOffer((o) => ({ key: (o?.key ?? 0) + 1, what, now }))), []);
  useEffect(() => { if (hidden) setOffer(null); }, [hidden]);
  const { data: couple } = useCouple(!!offer);
  return (
    <AnimatePresence mode="wait">
      {offer && couple?.status === "active" && couple.partner_id && <Card key={offer.key} couple={couple} what={offer.what} now={offer.now} onClose={() => setOffer(null)} onOpen={() => { setOffer(null); onOpen(placeIn(offer.what)); }} />}
    </AnimatePresence>
  );
};

/** Onde ficou: em Contas, no mês em que começa; no Calendário, no dia. */
const placeIn = (what: Offer) => couplePath(what.to) + (what.to === "bills" ? `?mes=${what.items[0].start_month}` : what.to === "calendar" ? `?dia=${what.item.starts_on}` : "");

const when = (i: OfferItem) => {
  if (isOnce(i)) return "uma vez";
  if (i.end_month) return "por mês, até a última parcela";
  return i.every_months === 12 ? "por ano" : i.every_months > 1 ? `a cada ${i.every_months} meses` : "por mês";
};

/** Como cada destino confere, grava e desfaz. `there`: já está lá. `add` devolve os ids criados. */
const plan = (what: Offer, store: CoupleStore) => {
  const couple_id = store.couple.id, me = store.me?.id ?? null;
  if (what.to === "bills") {
    const { items } = what, one = items.length === 1 ? items[0] : null;
    // Conta encerrada no Couple antes desta começar não conta como repetida.
    const fresh = items.filter((i) => !store.data.bills.some((b) => b.source_id === i.id && (!b.end_month || b.end_month >= i.start_month)));
    return {
      there: async () => !fresh.length,
      add: async () => {
        const rows = fresh.map((i) => ({ ...i, id: crypto.randomUUID(), source_id: i.id }));
        const undo = () => store.change(rows.map((r) => ({ op: "delete", in: "bills", id: r.id })));
        const changes = rows.flatMap(({ paid, ...bill }): CoupleChange[] => [
          { op: "insert", in: "bills", row: { ...bill, payer: me, split: null, owner_pct: null } },
          ...(paid ? [{ op: "insert" as const, in: "months" as const, row: { bill_id: bill.id, month: bill.start_month, amount: bill.amount, paid_at: new Date().toISOString(), paid_by: me } }] : []),
        ]);
        // Pode ter gravado só uma parte: limpa, para tentar de novo não repetir a conta.
        try { await store.change(changes, one ? { action: "adicionou", name: one.name, amount: one.amount } : { action: `trouxe ${rows.length} contas do Meu espaço` }); }
        catch (e) { await undo().catch(() => undefined); throw e; }
        return undo;
      },
    };
  }
  const table = what.to === "wealth" ? "couple_investments" : "couple_events";
  return {
    there: async () => {
      const q = db.from(table).select("id").eq("couple_id", couple_id);
      const { data, error } = await (what.to === "wealth"
        ? what.item.ticker ? q.eq("type", what.item.type).eq("ticker", what.item.ticker) : q.eq("type", what.item.type).eq("name", what.item.name)
        : q.eq("title", what.item.title).eq("starts_on", what.item.starts_on)).limit(1);
      if (error) throw error;
      return !!data?.length;
    },
    add: async () => {
      const id = crypto.randomUUID();
      const { error } = await db.from(table).insert({ ...what.item, id, couple_id, created_by: me, ...(what.to === "calendar" ? { member_id: null, repeats: "none", remind: null } : {}) });
      if (error) throw error;
      if (what.to === "wealth" && me) await logCoupleActivity(couple_id, me, "adicionou investimento", "investment", id, { name: what.item.name });
      return async () => { const { error: failed } = await db.from(table).delete().eq("id", id); if (failed) throw failed; };
    },
  };
};

type State = "ask" | "busy" | "done" | "there";
const Card = ({ couple, what, now, onClose, onOpen }: { couple: Couple; what: Offer; now: boolean; onClose: () => void; onOpen: () => void }) => {
  const store = useCoupleMoney(couple);
  const qc = useQueryClient();
  const reduce = useReducedMotion();
  const [state, setState] = useState<State>(now ? "busy" : "ask");
  const [failed, setFailed] = useState(false);
  const [held, setHeld] = useState(false);
  const undoIt = useRef<(() => Promise<void>) | null>(null);
  const started = useRef(false);
  // Sem saber quem está usando, a conta sairia com o pagador errado.
  const ready = !store.loading && !store.failed && store.people.some((p) => p.me);
  useEffect(() => { if (store.failed) onClose(); }, [store.failed, onClose]);

  const refresh = () => {
    if (what.to === "wealth") { qc.invalidateQueries({ queryKey: ["couple_investments", couple.id] }); qc.invalidateQueries({ queryKey: ["couple_activities", couple.id] }); }
    if (what.to === "calendar") qc.invalidateQueries({ queryKey: ["couple-life", couple.id] });
  };
  const add = async () => {
    setState("busy"); setFailed(false);
    const job = plan(what, store);
    try {
      if (await job.there()) return setState("there");
      undoIt.current = await job.add();
      refresh(); setState("done");
    } catch { setState("ask"); setFailed(true); }
  };
  const undo = async () => {
    setState("busy"); setFailed(false);
    try { await undoIt.current?.(); refresh(); onClose(); }
    catch { setState("done"); setFailed(true); }
  };
  useEffect(() => {
    if (!now || !ready || started.current) return;
    started.current = true;
    void add();
    // Uma vez só, quando os dados do casal chegam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, ready]);

  const waiting = ready && !held && state !== "busy";
  useEffect(() => {
    if (!waiting) return;
    const t = window.setTimeout(onClose, state === "ask" ? WAIT : DONE);
    return () => window.clearTimeout(t);
    // onClose muda a cada desenho do painel; o tempo só recomeça quando o estado muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, state]);
  if (!ready) return null;

  const items = what.to === "bills" ? what.items : [];
  const one = items.length === 1 ? items[0] : null;
  const total = Math.round(items.reduce((s, i) => s + i.amount, 0) * 100) / 100;
  const owner = items.length ? Math.round(total * ownerShare(null, store.data.split, coupleMonth(moneyOf(store.data), store.pair, items[0].start_month).income) * 100) / 100 : 0;
  const part = (id: string) => (id === store.pair.owner ? owner : Math.round((total - owner) * 100) / 100);
  const other = store.people.find((p) => !p.me)?.name ?? "Seu par";
  const name = what.to === "calendar" ? what.item.title : what.to === "wealth" ? what.item.name : one ? one.name : `${items.length} contas`;
  const detail = what.to === "calendar" ? day(what.item.starts_on) : what.to === "wealth" ? brl(Number(what.item.current_amount)) : `${brl(total)}${one ? ` ${when(one)}` : ""}`;

  const settled = state === "done" || state === "there";
  const asking = what.to === "bills" ? `Dividido como vocês combinaram. ${other} passa a ver esta conta.` : `${other} passa a ver.`;
  const after = what.to === "bills" ? (items[0].start_month > monthOf(new Date()) ? `Começa em ${monthName(items[0].start_month)}. Dá para mudar a divisão em Contas.` : "Dá para mudar a divisão em Contas.") : what.to === "wealth" ? "Entrou na soma do patrimônio de vocês." : "Marcado no calendário de vocês dois.";
  const line = failed ? "Não deu para salvar. Confira a internet e tente de novo." : state === "there" ? "Vocês já tinham colocado lá." : state === "done" ? after : asking;
  const solid = "h-11 flex-1 rounded-full bg-[#2B0B08] px-5 text-[14.5px] font-semibold text-[#FBF0E1] transition hover:bg-[#3d130e] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0B08]";
  const soft = "h-11 rounded-full bg-[#2B0B08]/10 px-5 text-[14.5px] font-semibold transition hover:bg-[#2B0B08]/20 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0B08]";
  return (
    <motion.div role="region" aria-label="Adicionar no Couple" aria-live="polite" data-couple-offer
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.96 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHeld(true); }} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[430px] lg:bottom-7">
      <div className="relative rounded-[26px] px-5 pb-5 pt-9 shadow-[0_24px_60px_-12px_rgba(0,0,0,.75)]" style={{ ...sans, background: CORAL, color: INK }}>
        <div className="absolute -top-7 left-5 flex" aria-hidden>
          {store.people.map((p, i) => <span key={p.id} className="rounded-full" style={{ marginLeft: i ? -14 : 0, boxShadow: `0 0 0 4px ${CORAL}` }}><Face person={p} size={54} className="!bg-[#2B0B08]" /></span>)}
          {settled && <motion.span initial={{ scale: reduce ? 1 : 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className="-ml-3 mt-7 grid h-7 w-7 place-items-center rounded-full bg-[#FBF0E1]" style={{ boxShadow: `0 0 0 3px ${CORAL}` }}>{state === "there" ? <Heart className="h-3.5 w-3.5" fill="currentColor" /> : <Check className="h-4 w-4" strokeWidth={3} />}</motion.span>}
        </div>
        <button type="button" aria-label="Fechar" onClick={onClose} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full transition hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B0B08]"><X className="h-[18px] w-[18px]" /></button>

        <p className="pr-10 text-[1.75rem] leading-[1.05]" style={serif}>{state === "there" ? "Já está no Couple" : state === "done" ? "Está no Couple" : now && state === "busy" ? "Levando para o Couple" : "Adicionar no Couple?"}</p>
        <p className="mt-1.5 text-[14.5px] leading-snug"><b className="break-words font-semibold">{name}</b>, {detail}</p>
        {what.to === "bills" && state !== "there" && (
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {store.people.map((p) => (
              <span key={p.id} className="min-w-0 rounded-2xl bg-[#2B0B08]/10 px-3.5 py-2.5"><span className="block truncate text-[13px]">{p.name}</span><span className="block text-[16px] font-semibold tabular-nums">{brl(part(p.id))}</span></span>
            ))}
          </div>
        )}
        <p role={failed ? "alert" : undefined} className="mt-3 text-[13px] leading-snug">{line}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={state === "busy"} onClick={settled ? onOpen : add} className={solid}>{state === "busy" ? "Salvando..." : settled ? "Ver no Couple" : "Adicionar"}</button>
          {state === "done" ? <button type="button" onClick={undo} className={soft}>Desfazer</button> : <button type="button" disabled={state === "busy"} onClick={onClose} className={soft}>{state === "there" ? "Fechar" : "Agora não"}</button>}
        </div>
      </div>
    </motion.div>
  );
};
