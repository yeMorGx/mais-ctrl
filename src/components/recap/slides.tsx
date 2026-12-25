import { useId, useMemo, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import type { Recap } from "@/lib/recap";
import { HALF, PIECES, piecePath } from "@/lib/spaceMorph";
import { BONE, Cap, CORAL, Count, DEEP, display, EASE, Fade, fit, GREEN, INK, KIND_NAME, Mark, MINT, money, moneyCents, monthName, Rise, split, useSize } from "./parts";

export type SlideDef = { key: string; bg: string; fg: string; label: string; shape?: "heart"; view: ReactNode };

/** Área útil de cada tela: respeita a barra de progresso em cima e o dedo embaixo. */
const Stage = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`relative flex h-full w-full flex-col px-[6cqw] pb-[max(5cqh,env(safe-area-inset-bottom))] pt-[max(11cqh,84px)] ${className}`}>{children}</div>
);
const Lead = ({ children, delay = 0.1 }: { children: ReactNode; delay?: number }) => (
  <Rise delay={delay} className="relative text-[clamp(1.35rem,3.4cqh,2.4rem)] font-semibold leading-tight tracking-tight">{children}</Rise>
);
const Note = ({ children, delay = 0.9, className = "" }: { children: ReactNode; delay?: number; className?: string }) => (
  <Fade delay={delay} className={`relative max-w-[34ch] text-[clamp(1.05rem,2.5cqh,1.6rem)] font-medium leading-snug ${className}`}>{children}</Fade>
);
const Big = ({ value, fmt = money, vh = 22, delay = 0.35 }: { value: number; fmt?: (n: number) => string; vh?: number; delay?: number }) => (
  <Rise delay={delay - 0.1} style={{ ...display, fontSize: fit(fmt(value), vh) }} className="font-extrabold"><Count to={value} format={fmt} delay={delay} /></Rise>
);

/* 1. Abertura: as 4 pétalas entram pelos cantos e montam a logo; os números do ano rolam por cima. */
const Cover = ({ r, name }: { r: Recap; name: string }) => (
  <Stage className="justify-between">
    <motion.div className="pointer-events-none absolute left-1/2 top-1/2 h-[max(118cqw,92cqh)] w-[max(118cqw,92cqh)]" style={{ x: "-50%", y: "-50%" }} animate={{ rotate: 90 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }}>
      {PIECES.map(([sx, sy], i) => (
        <motion.svg key={i} viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} className="absolute inset-0 h-full w-full" aria-hidden
          initial={{ x: `${sx * 60}%`, y: `${sy * 60}%`, rotate: sx * sy * 60 }} animate={{ x: 0, y: 0, rotate: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 1.3, ease: EASE }}>
          <path d={piecePath([sx, sy], 0)} fill="#17B577" />
        </motion.svg>
      ))}
    </motion.div>
    <Lead delay={0.5}>{name ? `${name}, seu ano no +Ctrl` : "Seu ano no +Ctrl"}</Lead>
    <div className="relative flex justify-center font-extrabold tabular-nums" style={{ ...display, fontSize: "min(41cqw, 56cqh)", letterSpacing: "-0.06em" }} role="img" aria-label={String(r.year)}>
      {[...String(r.year)].map((d, i) => <Digit key={i} to={Number(d)} delay={0.35 + i * 0.12} />)}
    </div>
    <Note delay={1.5}>{`${r.charges.toLocaleString("pt-BR")} gastos registrados em ${r.months.length} meses.`}</Note>
  </Stage>
);
const Digit = ({ to, delay }: { to: number; delay: number }) => (
  <span className="relative block h-[0.86em]" style={{ clipPath: "inset(0 -15%)" }} aria-hidden>
    <motion.span className="flex flex-col" initial={{ y: "0%" }} animate={{ y: `${-((10 + to) / 20) * 100}%` }} transition={{ delay, duration: 1.7, ease: [0.16, 1, 0.3, 1] }}>
      {Array.from({ length: 20 }, (_, i) => <span key={i} className="block h-[0.86em] leading-[0.86]">{i % 10}</span>)}
    </motion.span>
  </span>
);

/* 2. Quanto gastou: 12 colunas que ocupam a base inteira; o mês mais caro fica verde. */
const Spent = ({ r }: { r: Recap }) => {
  const top = Math.max(...r.months.map((m) => m.spent), 1);
  const { most, least } = r.spent;
  return (
    <Stage>
      <Lead>{`Em ${r.year} você gastou`}</Lead>
      <Big value={r.spent.total} />
      {most && <Note className="mt-[2.5cqh]" delay={1.3}>{least
        ? `${Cap(monthName(most.month))} foi o mês mais caro, com ${money(most.total)}. O mais barato foi ${monthName(least.month)}, com ${money(least.total)}.`
        : `${Cap(monthName(most.month))} foi o mês mais caro, com ${money(most.total)}.`}</Note>}
      <div className="mt-auto flex h-[46cqh] items-end gap-[1.2cqw]">
        {r.months.map((m, i) => {
          const hot = m.month === most?.month;
          return (
            <div key={m.month} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
              <motion.div className="w-full" style={{ background: hot ? GREEN : "#262626", height: `${Math.max(3, (m.spent / top) * 100)}%`, originY: 1, borderRadius: "min(3cqw,28px) min(0.8cqw,8px) min(3cqw,28px) min(0.8cqw,8px)" }}
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.5 + i * 0.06, duration: 0.9, ease: EASE }} />
              <span className="text-center text-[clamp(0.75rem,1.8cqh,1rem)] font-semibold uppercase" style={{ color: hot ? GREEN : "#8a8a8a" }}>{monthName(m.month).slice(0, 1)}</span>
            </div>
          );
        })}
      </div>
    </Stage>
  );
};

/* 3. Para onde foi: a tela vira blocos do tamanho de cada tipo de gasto. */
const BLOCKS = [[INK, BONE], [GREEN, INK], [DEEP, BONE], [MINT, INK], ["#D8D3C8", INK], ["#8FA79A", INK], ["#5C6B63", BONE], ["#EAC46B", INK]] as const;
const Kinds = ({ r }: { r: Recap }) => {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const list = r.spent.kinds;
  const boxes = useMemo(() => split(list.map((k) => k.total), { x: 0, y: 0, w, h }), [list, w, h]);
  const total = r.spent.total || 1;
  return (
    <Stage className="gap-[2.5cqh]">
      <div>
        <Lead>{`Para onde foram ${money(r.spent.total)}`}</Lead>
      </div>
      <div ref={ref} className="relative min-h-0 flex-1">
        {w > 0 && list.map((k, i) => {
          const b = boxes[i];
          const [bg, fg] = BLOCKS[i % BLOCKS.length];
          const pct = Math.round((k.total / total) * 100);
          const side = Math.min(b.w, b.h);
          const roomy = b.w > 58 && b.h > 58;
          const num = Math.min(b.w * 0.3, b.h * 0.34, 190);
          return (
            <motion.div key={k.kind} className="absolute overflow-hidden" title={KIND_NAME[k.kind]} style={{ left: b.x + 3, top: b.y + 3, width: b.w - 6, height: b.h - 6, background: bg, color: fg, borderRadius: `${Math.min(56, side * 0.24)}px ${Math.min(14, side * 0.08)}px` }}
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25 + i * 0.09, duration: 0.8, ease: EASE }}>
              {roomy && (
                <div className="flex h-full flex-col justify-between" style={{ padding: `${Math.max(9, Math.min(30, side * 0.13))}px` }}>
                  <span className="font-semibold leading-tight" style={{ fontSize: `clamp(10px, ${b.w * 0.125}px, max(15px, 2.1cqh))` }}>{KIND_NAME[k.kind]}</span>
                  <span>
                    <span className="block font-extrabold" style={{ ...display, fontSize: num }}><Count to={pct} format={(n) => `${Math.round(n)}%`} delay={0.5 + i * 0.09} /></span>
                    {b.h > 130 && b.w > 96 && <span className="mt-1.5 block text-[clamp(0.8rem,1.9cqh,1.15rem)] font-medium opacity-80">{money(k.total)}</span>}
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </Stage>
  );
};

/* 4. Assinaturas: os apps passam em fileiras e embaixo fica quanto cada um levou. */
const Subs = ({ r }: { r: Recap }) => {
  const still = useReducedMotion();
  const { subs } = r;
  const row = Array.from({ length: Math.ceil(9 / subs.top.length) }, () => subs.top).flat();
  return (
    <Stage className="justify-end">
      <div className="pointer-events-none absolute inset-x-0 top-[13cqh] flex -rotate-[7deg] flex-col gap-[1.6cqh] md:top-[13cqh] md:-rotate-[2.5deg]" aria-hidden>
        {[0, 1, 2].map((line) => (
          <motion.div key={line} className={`flex w-max gap-[1.6cqh] ${line === 2 ? "md:hidden" : ""}`} initial={{ opacity: 0 }} animate={{ opacity: 1, x: still ? "-10%" : line % 2 ? ["-50%", "0%"] : ["0%", "-50%"] }}
            transition={{ opacity: { delay: line * 0.12, duration: 0.6 }, x: { duration: 38 + line * 6, repeat: Infinity, ease: "linear" } }}>
            {[...row, ...row].map((s, i) => <span key={i} className="grid h-[11cqh] w-[11cqh] shrink-0 place-items-center overflow-hidden rounded-[2.6cqh] md:h-[13cqh] md:w-[13cqh] md:rounded-[3cqh] bg-black/30 [&>*]:!h-full [&>*]:!w-full [&>*]:!rounded-none"><SubscriptionLogo name={subs.top[(i + line * 3) % subs.top.length].name} website={subs.top[(i + line * 3) % subs.top.length].website} size={96} /></span>)}
          </motion.div>
        ))}
      </div>
      <Lead delay={0.3}>{subs.count === 1 ? "1 assinatura levou" : `${subs.count} assinaturas levaram`}</Lead>
      <Big value={subs.total} vh={17} delay={0.5} />
      <ol className="mt-[3cqh] space-y-[1.4cqh]">
        {subs.top.slice(0, 3).map((s, i) => (
          <li key={s.name} className="relative flex items-center gap-3 overflow-hidden rounded-[18px_6px] px-4 py-[1.5cqh]">
            <motion.span className="absolute inset-y-0 left-0 rounded-[18px_6px]" style={{ background: i ? "rgba(255,255,255,.1)" : GREEN, width: `${Math.max(38, (s.total / subs.top[0].total) * 100)}%`, originX: 0 }}
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.9 + i * 0.12, duration: 0.9, ease: EASE }} />
            <span className="relative truncate text-[clamp(1rem,2.4cqh,1.5rem)] font-semibold" style={{ color: i ? BONE : INK }}>{s.name}</span>
            <span className="relative ml-auto shrink-0 text-[clamp(0.95rem,2.2cqh,1.35rem)] font-semibold tabular-nums" style={{ color: !i && subs.top[0].total > 0 ? INK : BONE }}>{money(s.total)}</span>
          </li>
        ))}
      </ol>
    </Stage>
  );
};

/* 5. O que mudou nas assinaturas: preço que subiu e o que foi cancelado. */
const Changes = ({ r }: { r: Recap }) => {
  const { raised, cancelled } = r.subs;
  return (
    <Stage className="justify-between gap-[3cqh]">
      {raised && (
        <div>
          <Lead>{`${raised.name} subiu de preço`}</Lead>
          <div className="mt-[1.5cqh] flex flex-col font-extrabold" style={{ ...display, fontSize: fit(moneyCents(raised.to), 19) }}>
            <Rise delay={0.3} className="mb-[0.12em]" style={{ fontSize: "0.56em" }}>
              <span className="relative inline-block opacity-55">{moneyCents(raised.from)}
                <motion.span className="absolute left-0 right-0 top-1/2 h-[0.07em] bg-current" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ originX: 0 }} transition={{ delay: 1, duration: 0.5, ease: EASE }} />
              </span>
            </Rise>
            <Rise delay={0.9}>{moneyCents(raised.to)}</Rise>
          </div>
          <Note className="mt-[2cqh]" delay={1.4}>{`São ${moneyCents(raised.to - raised.from)} a mais em cada cobrança.`}</Note>
        </div>
      )}
      {cancelled && (
        <Fade delay={raised ? 1.7 : 0.3} className="rounded-[44px_12px] p-[max(24px,3.4cqh)]" style={{ background: INK, color: BONE }}>
          <p className="text-[clamp(1.2rem,3cqh,2rem)] font-semibold leading-tight tracking-tight">{cancelled.names.length === 1 ? "Você cancelou 1 assinatura" : `Você cancelou ${cancelled.names.length} assinaturas`}</p>
          <ul className="mt-[2.4cqh] flex flex-wrap gap-2.5">
            {cancelled.names.slice(0, 5).map((n) => <li key={n} className="flex items-center gap-2.5 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-[clamp(0.95rem,2.2cqh,1.25rem)] font-medium"><SubscriptionLogo name={n} size={36} className="!rounded-full" />{n}</li>)}
          </ul>
          <p className="mt-[2.4cqh] text-[clamp(1.05rem,2.5cqh,1.6rem)] font-medium leading-snug" style={{ color: GREEN }}>{`${moneyCents(cancelled.monthly)} a menos por mês`}</p>
        </Fade>
      )}
    </Stage>
  );
};

/* 6. Compras online: um cupom que sai da impressora. */
const Receipt = ({ r }: { r: Recap }) => {
  const p = r.purchases!;
  return (
    <Stage className="items-start gap-[3cqh] md:flex-row md:items-center md:gap-[6cqw]">
      <div className="w-full md:flex-1">
        <Lead>{p.count === 1 ? "1 compra online" : `${p.count} compras online`}</Lead>
        <Big value={p.total} vh={15} />
        <Note className="mt-[1.5cqh]" delay={1}>{`${p.stores[0].store} foi onde você mais gastou.`}</Note>
      </div>
      <div className="min-h-0 w-full flex-1 overflow-hidden md:flex md:h-full md:max-w-[520px] md:flex-col md:justify-center">
        <div className="relative z-10 h-3 rounded-full" style={{ background: INK }} />
        <motion.div className="mx-4 -mt-1.5 px-6 pb-9 pt-8" style={{ background: "#fff", color: INK, clipPath: "polygon(0 0,100% 0,100% calc(100% - 12px),95% 100%,90% calc(100% - 12px),85% 100%,80% calc(100% - 12px),75% 100%,70% calc(100% - 12px),65% 100%,60% calc(100% - 12px),55% 100%,50% calc(100% - 12px),45% 100%,40% calc(100% - 12px),35% 100%,30% calc(100% - 12px),25% 100%,20% calc(100% - 12px),15% 100%,10% calc(100% - 12px),5% 100%,0 calc(100% - 12px))" }}
          initial={{ y: "-101%" }} animate={{ y: ["-101%", "-72%", "-70%", "-38%", "-36%", "0%"] }} transition={{ delay: 0.6, duration: 2.2, times: [0, 0.25, 0.35, 0.6, 0.7, 1], ease: "easeInOut" }}>
          <Mark color={INK} className="mx-auto h-9 w-9" />
          <ul className="mt-6 space-y-[1.5cqh] text-[clamp(0.95rem,2.1cqh,1.2rem)]">
            {p.stores.slice(0, 5).map((s) => (
              <li key={s.store} className="flex items-baseline gap-3">
                <span className="min-w-0 truncate font-semibold">{s.store}</span>
                <span className="shrink-0 text-black/50">{`${s.count}x`}</span>
                <span className="ml-auto shrink-0 font-semibold tabular-nums">{moneyCents(s.total)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-[2.4cqh] flex items-baseline justify-between border-t-2 border-dashed border-black/20 pt-[2cqh] text-[clamp(1.1rem,2.6cqh,1.5rem)] font-bold"><span>Total</span><span className="tabular-nums">{moneyCents(p.total)}</span></div>
        </motion.div>
      </div>
    </Stage>
  );
};

/* 7. O que sobrou: a logo enche até a parte da renda que não foi gasta. */
const Saved = ({ r }: { r: Recap }) => {
  const s = r.saved!;
  const id = useId();
  const still = useReducedMotion();
  const level = HALF - (Math.max(0, Math.min(100, s.pct)) / 100) * HALF * 2;
  const wave = "M-120 0C-110 -2.2 -100 -2.2 -90 0S-70 2.2 -60 0S-40 -2.2 -30 0S-10 2.2 0 0S20 -2.2 30 0S50 2.2 60 0S80 -2.2 90 0S110 2.2 120 0V80H-120Z";
  return (
    <Stage>
      <Lead>{s.total >= 0 ? "Sobraram" : "Os gastos passaram da renda em"}</Lead>
      <Big value={Math.abs(s.total)} vh={18} />
      <Note className="mt-[1.5cqh]" delay={1.2}>{s.total >= 0
        ? `É ${s.pct}% do que entrou. Em ${s.positive} de ${s.months} meses você gastou menos do que recebeu.`
        : `Em ${s.positive} de ${s.months} meses você gastou menos do que recebeu.`}</Note>
      <div className="relative mt-auto flex min-h-0 flex-1 items-end justify-center pt-[3cqh]">
        <svg viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} className="h-full max-h-[52cqh] w-full" role="img" aria-label={`${s.pct}%`}>
          <defs><clipPath id={id}>{PIECES.map((k) => <path key={k.join()} d={piecePath(k, 0)} />)}</clipPath></defs>
          <g clipPath={`url(#${id})`}>
            <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} fill="#1E1E1E" />
            <motion.g initial={{ y: HALF + 4 }} animate={{ y: level }} transition={{ delay: 0.6, duration: 2, ease: EASE }}>
              <motion.path d={wave} fill="#128257" animate={still ? undefined : { x: [0, 60] }} transition={{ duration: 5, repeat: Infinity, ease: "linear" }} style={{ y: -1.2 }} />
              <motion.path d={wave} fill={GREEN} animate={still ? undefined : { x: [0, -60] }} transition={{ duration: 3.6, repeat: Infinity, ease: "linear" }} />
            </motion.g>
          </g>
        </svg>
      </div>
    </Stage>
  );
};

/* 8. Investimentos: a carteira mês a mês desenhada na largura inteira. */
const Invested = ({ r }: { r: Recap }) => {
  const v = r.invested!;
  const pts = r.months.map((m) => m.wealth);
  const max = Math.max(...pts, 1);
  const x = (i: number) => (pts.length > 1 ? (i / (pts.length - 1)) * 100 : 100);
  const y = (n: number) => 100 - (n / max) * 92;
  const line = pts.map((n, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(n).toFixed(2)}`).join("");
  return (
    <Stage>
      <div className="relative z-10">
        <Lead>{v.total >= 0 ? "Você investiu" : "Você resgatou"}</Lead>
        <Big value={Math.abs(v.total)} vh={20} />
        <Note className="mt-[1.5cqh]" delay={1.2}>{`A carteira foi de ${money(v.from)} em ${monthName(r.months[0].month)} para ${money(v.to)} em ${monthName(r.months.at(-1)!.month)}.`}</Note>
      </div>
      <motion.div className="absolute inset-x-0 bottom-0 h-[50cqh]" initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ delay: 0.5, duration: 2, ease: [0.65, 0, 0.35, 1] }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          <path d={`${line}L100 100L0 100Z`} fill={DEEP} />
          <path d={line} fill="none" stroke={INK} strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      </motion.div>
      <motion.div className="absolute right-[6cqw] rounded-[16px_5px] px-4 py-2 text-[clamp(1rem,2.4cqh,1.5rem)] font-bold tabular-nums" style={{ background: INK, color: BONE, bottom: `calc(${((100 - y(v.to)) / 100) * 50}cqh + 18px)` }}
        initial={{ opacity: 0, scale: 0.6, originY: 1 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.3, type: "spring", stiffness: 300, damping: 20 }}>{money(v.to)}</motion.div>
    </Stage>
  );
};

/* 9. Couple: o coração da passagem entre os espaços, do tamanho da tela. */
const Dreams = ({ r }: { r: Recap }) => {
  const d = r.dreams!;
  const still = useReducedMotion();
  return (
    <Stage className="justify-between">
      <motion.div className="pointer-events-none absolute left-1/2 top-[47%] h-[min(120cqw,86cqh)] w-[min(120cqw,86cqh)]" style={{ x: "-50%", y: "-50%" }} initial={{ scale: 0 }} animate={still ? { scale: 1 } : { scale: [0, 1.06, 1, 1.05, 1] }}
        transition={{ delay: 0.2, duration: 2.2, times: [0, 0.4, 0.55, 0.75, 1], ease: "easeInOut" }}><Mark p={1} color="#FF7A61" className="h-full w-full" /></motion.div>
      <div className="relative">
        <Lead>Nos sonhos do Couple você guardou</Lead>
        <Big value={d.total} vh={20} />
      </div>
      <ul className="relative space-y-[1.2cqh]">
        {d.list.slice(0, 3).map((x, i) => (
          <motion.li key={x.name} className="flex items-baseline justify-between gap-4 rounded-[22px_7px] px-5 py-[1.8cqh] text-[clamp(1.05rem,2.5cqh,1.5rem)] font-semibold" style={{ background: INK, color: BONE }}
            initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.3 + i * 0.12, duration: 0.7, ease: EASE }}>
            <span className="min-w-0 truncate">{x.name}</span><span className="shrink-0 tabular-nums" style={{ color: CORAL }}>{money(x.total)}</span>
          </motion.li>
        ))}
      </ul>
    </Stage>
  );
};

/** Só entram as telas que têm dado. */
export const slidesOf = (r: Recap, name: string, share: ReactNode): SlideDef[] => [
  { key: "capa", bg: GREEN, fg: INK, label: "Abertura", view: <Cover r={r} name={name} /> },
  ...(r.spent.total > 0 ? [{ key: "gastos", bg: INK, fg: BONE, label: "Gastos do ano", view: <Spent r={r} /> }] : []),
  ...(r.spent.kinds.length > 1 ? [{ key: "tipos", bg: BONE, fg: INK, label: "Para onde foi", view: <Kinds r={r} /> }] : []),
  ...(r.subs.count ? [{ key: "assinaturas", bg: DEEP, fg: BONE, label: "Assinaturas", view: <Subs r={r} /> }] : []),
  ...(r.subs.raised || r.subs.cancelled ? [{ key: "mudancas", bg: GREEN, fg: INK, label: "O que mudou", view: <Changes r={r} /> }] : []),
  ...(r.purchases ? [{ key: "compras", bg: MINT, fg: INK, label: "Compras online", view: <Receipt r={r} /> }] : []),
  ...(r.saved ? [{ key: "sobrou", bg: INK, fg: BONE, label: "O que sobrou", view: <Saved r={r} /> }] : []),
  ...(r.invested && r.invested.total !== 0 ? [{ key: "investiu", bg: GREEN, fg: INK, label: "Investimentos", view: <Invested r={r} /> }] : []),
  ...(r.dreams ? [{ key: "sonhos", bg: CORAL, fg: INK, label: "Sonhos do Couple", shape: "heart" as const, view: <Dreams r={r} /> }] : []),
  { key: "imagem", bg: INK, fg: BONE, label: "Imagem para postar", view: share },
];
