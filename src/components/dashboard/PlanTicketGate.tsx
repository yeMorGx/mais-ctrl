import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Scissors } from "lucide-react";
import TearTicket from "@/components/reactbits/TearTicket";
import { LogoMark } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";

/* ══ Ticket de plano ativado ═══════════════════════════════
   Toda vez que a conta passa a ter um plano pago (comprado no
   site ou dado pela equipe), aparece este ticket por cima do
   painel. Ele só sai quando a pessoa rasga o canhoto: aí vira
   "Plano ativado" e ela segue para o painel.

   "Já viu" fica no banco (tabela plan_ticket_seen, uma linha por
   conta) com plano + assinatura do Stripe, então o ticket volta
   se o plano mudar (ex.: +Premium → vitalício) ou se a pessoa
   assinar de novo depois de cancelar. O localStorage é só cópia
   de reserva, caso o banco não responda. */

const INK = "#0B100E";
const PAPER = "#F4F1EA";
const MINT = "#1FD18A";
const serif = { fontFamily: "'Instrument Serif', Georgia, serif" } as const;

const PLAN_NAME: Record<string, string> = {
  premium: "+Premium",
  lifetime: "+Premium vitalício",
  basic: "+Essential",
};

type Props = {
  userId: string;
  /* plano pago atual; nada ou "free" não mostra o ticket */
  plan: string | null | undefined;
  /* muda quando é outra assinatura (Stripe) */
  subscriptionKey: string | null | undefined;
  /* número do ticket, de preferência o id da assinatura */
  ticketId: string | null | undefined;
  endDate: string | null | undefined;
  name: string;
  /* segura o ticket enquanto outra animação está na tela */
  blocked?: boolean;
  /* avisa enquanto o ticket está na tela ou ainda pode aparecer */
  onBusy?: (busy: boolean) => void;
};

const storageKey = (userId: string) => `ctrl.planTicket.${userId}`;

export function PlanTicketGate({ userId, plan, subscriptionKey, ticketId, endDate, name, blocked, onBusy }: Props) {
  const paid = !!plan && plan !== "free";
  const signature = paid ? `${plan}:${subscriptionKey || "sem-stripe"}` : null;
  const [seen, setSeen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [torn, setTorn] = useState(false);
  const [closed, setClosed] = useState(false);
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 600);
  const root = useRef<HTMLDivElement | null>(null);

  /* lê o que já foi rasgado: do banco, ou do aparelho se o banco falhar */
  useEffect(() => {
    let alive = true;
    (async () => {
      let value: string | null = null;
      try {
        const { data, error } = await supabase
          .from("plan_ticket_seen")
          .select("signature")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw error;
        value = data?.signature ?? null;
      } catch {
        try {
          value = localStorage.getItem(storageKey(userId));
        } catch {
          value = null;
        }
      }
      if (alive) {
        setSeen(value);
        setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  const open = loaded && !!signature && signature !== seen && !closed && !blocked;
  const visible = open || (torn && !closed);
  const busy = paid && !closed && (!loaded || torn || signature !== seen);
  useEffect(() => { onBusy?.(busy); }, [busy, onBusy]);

  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 600);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  /* trava a rolagem do painel e põe o foco no canhoto */
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => {
      root.current?.querySelector<HTMLElement>(".tear-ticket__piece--stub")?.focus();
    }, 400);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(id);
    };
  }, [visible]);

  if (!visible || !signature) return null;

  const onTear = () => {
    try {
      localStorage.setItem(storageKey(userId), signature);
    } catch {
      /* modo privado: o ticket pode voltar neste aparelho */
    }
    setSeen(signature);
    setTorn(true);
    /* grava no banco; se falhar, o aparelho já lembra */
    void supabase
      .from("plan_ticket_seen")
      .upsert({ user_id: userId, signature, seen_at: new Date().toISOString() }, { onConflict: "user_id" })
      .then(({ error }) => {
        if (error) console.warn("plan_ticket_seen: não gravou", error.message);
      });
  };

  const planName = PLAN_NAME[plan ?? ""] ?? "Plano pago";
  const validity =
    plan === "lifetime"
      ? "Para sempre"
      : endDate
        ? new Date(endDate).toLocaleDateString("pt-BR")
        : "Ativo";
  const number = (ticketId || userId).replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
  const firstName = name.trim().split(/\s+/)[0] || name;

  const size = narrow
    ? { orientation: "vertical" as const, width: 320, height: 480, stubSize: 140 }
    : { orientation: "horizontal" as const, width: 540, height: 270, stubSize: 170 };

  const body = (
    <div
      className="flex h-full flex-col justify-between p-6"
      style={{ color: PAPER, fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2">
          <LogoMark className="h-6 w-6 brightness-0 invert" />
          <span className="text-sm font-semibold tracking-tight">+Ctrl</span>
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.24em]" style={{ color: MINT }}>
          Passe de acesso
        </span>
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "rgba(244,241,234,.55)" }}>
          Plano
        </p>
        <p className="mt-1 text-[2.6rem] leading-[0.95] tracking-[-0.02em]" style={serif}>
          {planName}
        </p>
        <p className="mt-2 text-sm" style={{ color: "rgba(244,241,234,.7)" }}>
          {firstName}
        </p>
      </div>
      <div className="flex items-end justify-between gap-4 text-[11px] uppercase tracking-[0.18em]">
        <div>
          <p style={{ color: "rgba(244,241,234,.5)" }}>Válido até</p>
          <p className="mt-1 text-sm normal-case tracking-normal">{validity}</p>
        </div>
        <div className="text-right">
          <p style={{ color: "rgba(244,241,234,.5)" }}>Nº</p>
          <p className="mt-1 font-mono text-sm tracking-[0.08em]">{number}</p>
        </div>
      </div>
    </div>
  );

  const stub = (
    <div
      className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center"
      style={{ color: INK, fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <Scissors className="h-6 w-6" strokeWidth={2.2} />
      <p className="text-[13px] font-bold uppercase tracking-[0.2em]">Rasgue aqui</p>
      <p className="text-xs font-medium opacity-70">para ativar</p>
    </div>
  );

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-ticket-title"
      className="fixed inset-0 z-200 flex flex-col items-center justify-center gap-8 overflow-x-hidden overflow-y-auto px-5 py-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ background: "rgba(5,7,6,.86)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}
    >
      <div className="text-center" style={{ color: PAPER }}>
        {torn ? (
          <>
            <span
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
              style={{ background: MINT, color: INK }}
            >
              <Check className="h-6 w-6" strokeWidth={2.6} />
            </span>
            <h2 id="plan-ticket-title" className="text-[clamp(2.2rem,6vw,3.4rem)] leading-none tracking-[-0.02em]" style={serif}>
              Plano ativado
            </h2>
            <p className="mt-3 text-[15px]" style={{ color: "rgba(244,241,234,.7)" }}>
              O {planName} já está liberado na sua conta.
            </p>
          </>
        ) : (
          <>
            <h2 id="plan-ticket-title" className="text-[clamp(2.2rem,6vw,3.4rem)] leading-none tracking-[-0.02em]" style={serif}>
              Seu plano chegou
            </h2>
            <p className="mt-3 text-[15px]" style={{ color: "rgba(244,241,234,.7)" }}>
              Puxe a ponta verde do ticket para rasgar e ativar.
            </p>
          </>
        )}
      </div>

      <div className="flex w-full justify-center" style={{ maxWidth: size.width }}>
        <TearTicket
          {...size}
          stub={stub}
          onTear={onTear}
          radius={18}
          holes={narrow ? 14 : 12}
          holeSize={7}
          notch={8}
          /* no celular sobra pouco espaço para puxar: rasga com menos giro */
          tearAngle={narrow ? 16 : 26}
          resistance={narrow ? 0.25 : 0.4}
          rotate={narrow ? 0 : -3}
          tiltMax={8}
          background="#141816"
          stubBackground={MINT}
          color={PAPER}
          borderColor="rgba(244,241,234,.08)"
          ariaLabel={`Rasgar o ticket para ativar o plano ${planName}`}
        >
          {body}
        </TearTicket>
      </div>

      {torn && (
        <button
          type="button"
          onClick={() => setClosed(true)}
          className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold transition-transform hover:scale-[1.02]"
          style={{ background: MINT, color: INK }}
          autoFocus
        >
          Ir para o painel <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>,
    document.body
  );
}
