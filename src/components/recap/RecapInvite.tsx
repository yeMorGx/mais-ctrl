import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useRecap } from "@/hooks/useRecap";
import { recapInvite, RECAP_MIN_MONTHS, RECAP_YEAR } from "@/lib/recap";
import { isDemo } from "@/demo/install";
import { GREEN, INK, Mark } from "./parts";

/** Aviso na Visão geral. Só existe entre RECAP_OPENS e RECAP_ENDS, para quem tem meses suficientes. */
export const RecapInvite = () => {
  const on = recapInvite(new Date()) && !isDemo;
  const { data } = useRecap(on);
  if (!on || !data || data.months.length < RECAP_MIN_MONTHS) return null;
  return (
    <Link to="/recap" className="group relative mb-3 flex items-center gap-5 overflow-hidden rounded-[20px] px-6 py-5" style={{ background: GREEN, color: INK }}>
      <Mark color="#17B577" className="absolute -right-10 top-1/2 h-64 w-64 -translate-y-1/2 transition-transform duration-700 group-hover:rotate-90" />
      <span className="relative text-[2.6rem] font-extrabold leading-none tracking-[-0.05em]" style={{ fontFamily: "Outfit" }}>{RECAP_YEAR}</span>
      <span className="relative min-w-0 flex-1 text-[15px] font-semibold leading-snug">Seu recap do ano está pronto: quanto gastou, quanto sobrou e quanto investiu.</span>
      <ArrowRight className="relative h-6 w-6 shrink-0" />
    </Link>
  );
};
