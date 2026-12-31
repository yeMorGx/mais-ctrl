import { pathTo } from "@/components/dashboard/shell/sections";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, Check, Loader2, Link2Off } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toLocalDate } from "@/lib/dates";
import { LogoMark } from "@/components/Logo";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import Silk from "@/components/reactbits/Silk";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import ShinyText from "@/components/reactbits/ShinyText";
import { equalShareCents } from "@/lib/shareSplit";
import CountUp from "@/components/reactbits/CountUp";
import { DEEP, INK, MINT, PAPER, sans, serif } from "@/components/story/chapters";

type InviteInfo = {
  status: string;
  subscription_id: string;
  name: string;
  total_value: number;
  frequency: string;
  renewal_date: string | null;
  split_mode?: string;
  inviter_name: string;
  partners_count: number;
  is_partner: boolean;
  is_owner: boolean;
};

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const FREQ: Record<string, { label: string; per: string }> = {
  monthly: { label: "Mensal", per: "/mês" },
  yearly: { label: "Anual", per: "/ano" },
};
const muted = "rgba(244,241,234,.55)";

export default function Invite() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { token: tokenParam } = useParams();
  const token = tokenParam ?? searchParams.get("token");

  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "invalid">("loading");
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const load = useCallback(async () => {
    if (!token) {
      setState("invalid");
      return;
    }
    const { data, error } = await supabase.rpc("get_share_invite", { p_token: token });
    if (error || !data) {
      setState("invalid");
      return;
    }
    setInfo(data as unknown as InviteInfo);
    setState("ready");
  }, [token]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, user?.id, load]);

  const goLogin = () =>
    navigate("/auth?redirect=" + encodeURIComponent(tokenParam ? `/convite/${tokenParam}` : "/invite?" + searchParams.toString()));

  const accept = async () => {
    if (!user) return goLogin();
    if (!token) return;
    setAccepting(true);
    const { data, error } = await supabase.rpc("accept_share_invite", { p_token: token });
    setAccepting(false);
    if (error) {
      toast.error(error.message || "Não foi possível aceitar o convite");
      return;
    }
    const result = (data as { result?: string } | null)?.result;
    if (result === "already") {
      toast.info("Você já participa desta assinatura");
      navigate(pathTo("share"));
      return;
    }
    setAccepted(true);
    setTimeout(() => navigate(pathTo("share")), 2200);
  };

  const people = info ? info.partners_count + (info.is_partner || accepted ? 0 : 1) : 0;
  const custom = info?.split_mode === "custom";
  const share = info && people > 0 ? equalShareCents(Math.round(Number(info.total_value) * 100), people) / 100 : 0;
  const freq = info ? FREQ[info.frequency] ?? { label: info.frequency, per: "" } : null;
  const renewal = info?.renewal_date ? toLocalDate(info.renewal_date) : null;

  return (
    <div className="relative min-h-svh overflow-hidden" style={{ background: INK, color: PAPER, ...sans }}>
      {/* fundo */}
      <div className="pointer-events-none absolute inset-0 opacity-80">
        <Silk color={DEEP} sheenColor={MINT} speed={0.4} scale={1.2} rotation={-0.4} />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(110% 80% at 50% 50%, rgba(11,16,14,.15), rgba(11,16,14,.8) 80%)" }}
      />

      <div className="relative flex min-h-svh flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <span className="text-lg font-semibold tracking-tight">+Ctrl</span>
          </Link>
          <span className="rounded-full px-3 py-1 text-xs font-medium" style={{ background: "rgba(31,209,138,.12)", color: MINT }}>
            +Share
          </span>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px]"
          >
            <SpotlightCard
              spotlightColor={MINT}
              intensity={0.12}
              spotlightSize={320}
              borderGlow={0.7}
              className="p-0!"
              style={{ ["--spotlight-card-surface" as string]: "rgba(17,17,17,.82)", backdropFilter: "blur(18px)" }}
            >
              {state === "loading" && <LoadingBody />}
              {state === "invalid" && <InvalidBody />}
              {state === "ready" && info && freq && (
                <div className="relative z-2 px-7 pb-7 pt-8 sm:px-9">
                  <div className="text-center">
                    <ShinyText
                      text="Convite para dividir"
                      color="rgba(244,241,234,.5)"
                      shineColor={MINT}
                      speed={2.6}
                      delay={1.2}
                      className="text-[11px] font-semibold uppercase tracking-[.22em]"
                    />
                  </div>

                  <SplitRing slices={Math.max(people, 1)} done={accepted}>
                    <SubscriptionLogo name={info.name} size={64} />
                  </SplitRing>

                  <h1 className="text-center text-[2rem] leading-[1.05] tracking-[-0.01em] sm:text-[2.3rem]" style={serif}>
                    {accepted ? (
                      <>Pronto, agora você divide <em style={{ color: MINT }}>{info.name}</em></>
                    ) : (
                      <>
                        {info.inviter_name} quer dividir <em style={{ color: MINT }}>{info.name}</em> com você
                      </>
                    )}
                  </h1>

                  <div className="mt-7 rounded-2xl px-5 py-5 text-center" style={{ background: "rgba(244,241,234,.04)" }}>
                    <p className="text-xs font-medium uppercase tracking-[.16em]" style={{ color: muted }}>Sua parte</p>
                    {custom ? (
                      <p className="mt-2 text-[15px]">{info.inviter_name} define quanto cada um paga.</p>
                    ) : (
                      <p className="mt-1.5 flex items-baseline justify-center gap-1">
                        <CountUp to={share} duration={1.4} delay={0.35} format={brl} className="text-[2.6rem] font-semibold tabular-nums tracking-tight" />
                        <span className="text-sm" style={{ color: muted }}>{freq.per}</span>
                      </p>
                    )}
                  </div>

                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <Stat label="Total" value={brl(Number(info.total_value))} />
                    <Stat label="Pessoas" value={String(people)} />
                    <Stat label="Próxima" value={renewal && !isNaN(renewal.getTime()) ? format(renewal, "dd MMM", { locale: ptBR }) : "—"} />
                  </dl>

                  <div className="mt-7">
                    <Actions
                      info={info}
                      logged={!!user}
                      accepting={accepting}
                      accepted={accepted}
                      onAccept={accept}
                      onLogin={goLogin}
                      onOpen={() => navigate(pathTo("share"))}
                    />
                  </div>

                  <p className="mt-5 text-center text-xs" style={{ color: "rgba(244,241,234,.4)" }}>
                    {custom ? "A divisão é personalizada pelo dono da assinatura." : "O valor é dividido igualmente entre todos os participantes."}
                  </p>
                </div>
              )}
            </SpotlightCard>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

/* ---------- partes ---------- */

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl px-2 py-3" style={{ background: "rgba(244,241,234,.04)" }}>
    <dt className="text-[11px]" style={{ color: muted }}>{label}</dt>
    <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{value}</dd>
  </div>
);

/** Anel dividido em fatias iguais; a fatia do convidado aparece em verde. */
const SplitRing = ({ slices, done, children }: { slices: number; done: boolean; children: ReactNode }) => {
  const size = 148;
  const r = 64;
  const c = 2 * Math.PI * r;
  const gap = slices > 1 ? 6 : 0;
  const seg = c / slices - gap;
  return (
    <div className="relative mx-auto my-7 grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        {Array.from({ length: slices }).map((_, i) => {
          const mine = i === slices - 1;
          return (
            <motion.circle
              key={`${slices}-${i}`}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              strokeWidth={mine ? 7 : 5}
              strokeLinecap="round"
              stroke={mine || done ? MINT : "rgba(244,241,234,.3)"}
              strokeDasharray={`${seg} ${c}`}
              initial={{ strokeDashoffset: -(c / slices) * i + seg, opacity: 0 }}
              animate={{ strokeDashoffset: -(c / slices) * i, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
      </svg>
      <motion.div
        className="grid h-[92px] w-[92px] place-items-center rounded-full"
        style={{ background: "rgba(244,241,234,.05)" }}
        animate={done ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        {done ? (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-14 w-14 place-items-center rounded-full" style={{ background: MINT, color: INK }}>
            <Check className="h-7 w-7" strokeWidth={3} />
          </motion.span>
        ) : (
          children
        )}
      </motion.div>
    </div>
  );
};

const btn =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition hover:brightness-110 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60";

const Actions = ({
  info, logged, accepting, accepted, onAccept, onLogin, onOpen,
}: {
  info: InviteInfo; logged: boolean; accepting: boolean; accepted: boolean;
  onAccept: () => void; onLogin: () => void; onOpen: () => void;
}) => {
  const primary = { background: MINT, color: INK };
  if (accepted)
    return <button className={btn} style={primary} onClick={onOpen}>Abrir +Share <ArrowRight className="h-4 w-4" /></button>;
  if (info.is_owner || info.is_partner)
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm" style={{ color: muted }}>
          {info.is_owner ? "Esta assinatura é sua." : "Você já participa desta assinatura."}
        </p>
        <button className={btn} style={primary} onClick={onOpen}>Abrir +Share <ArrowRight className="h-4 w-4" /></button>
      </div>
    );
  if (info.status !== "pending")
    return <p className="text-center text-sm" style={{ color: muted }}>Este convite já foi usado. Peça um link novo para {info.inviter_name}.</p>;
  if (!logged)
    return (
      <div className="space-y-3">
        <button className={btn} style={primary} onClick={onLogin}>Entrar para aceitar <ArrowRight className="h-4 w-4" /></button>
        <p className="text-center text-xs" style={{ color: muted }}>Não tem conta? Você cria uma na próxima tela, sem custo.</p>
      </div>
    );
  return (
    <button className={btn} style={primary} onClick={onAccept} disabled={accepting}>
      {accepting ? <><Loader2 className="h-4 w-4 animate-spin" /> Aceitando...</> : <>Aceitar e dividir <ArrowRight className="h-4 w-4" /></>}
    </button>
  );
};

const LoadingBody = () => (
  <div className="relative z-2 grid place-items-center px-9 py-24">
    <Loader2 className="h-7 w-7 animate-spin" style={{ color: MINT }} />
  </div>
);

const InvalidBody = () => (
  <div className="relative z-2 px-9 py-14 text-center">
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full" style={{ background: "rgba(244,241,234,.06)" }}>
      <Link2Off className="h-6 w-6" style={{ color: muted }} />
    </span>
    <h1 className="mt-6 text-[2rem] leading-[1.05]" style={serif}>Convite não encontrado</h1>
    <p className="mt-3 text-sm" style={{ color: muted }}>O link pode estar incompleto ou ter sido apagado por quem enviou.</p>
    <Link to="/" className={`${btn} mt-8`} style={{ background: "rgba(244,241,234,.08)", color: PAPER }}>Ir para o site</Link>
  </div>
);
