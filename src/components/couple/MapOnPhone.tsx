import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { serif } from "@/components/story/chapters";
import type { Person } from "@/hooks/useCoupleMoney";
import { publicOrigin } from "@/lib/native";
import { CORAL } from "./CoupleLove";
import { Face } from "./parts";

/** As ruas do mapa desenhado, dentro e fora do celular. */
const Streets = ({ className, tone }: { className?: string; tone: string }) => (
  <svg aria-hidden viewBox="0 0 400 520" preserveAspectRatio="xMidYMid slice" className={className} fill="none" stroke={tone} strokeLinecap="round">
    <path d="M-20 90 C90 120 150 60 260 96 S380 150 430 120" strokeWidth="10" />
    <path d="M-20 300 C70 270 130 330 220 300 S350 240 430 270" strokeWidth="14" />
    <path d="M-20 440 C100 410 200 470 430 420" strokeWidth="8" />
    <path d="M90 -20 C70 120 130 220 96 330 S120 470 100 540" strokeWidth="10" />
    <path d="M286 -20 C310 110 250 210 292 310 S270 450 300 540" strokeWidth="12" />
    <path d="M190 -20 C200 80 176 160 196 240 M0 190 L400 206 M0 370 L400 356 M40 0 L30 520 M350 0 L364 520 M150 260 L160 520" strokeWidth="4" />
  </svg>
);

const Mock = ({ me, other }: { me: Person | null; other: Person | null }) => {
  const still = useReducedMotion();
  const walk = (x: number[], y: number[]) => (still ? {} : { animate: { x, y }, transition: { duration: 9, repeat: Infinity, repeatType: "mirror" as const, ease: "easeInOut" as const } });
  return (
    <div aria-hidden className="relative h-[430px] w-[212px] shrink-0 rounded-[38px] border-[7px] border-[#3A231D] bg-[#241512]">
      <div className="absolute inset-0 overflow-hidden rounded-[31px]">
        <Streets className="absolute inset-0 h-full w-full" tone="#46291F" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#1C1210] to-transparent" />
        <span className="absolute left-1/2 top-2.5 h-[18px] w-[62px] -translate-x-1/2 rounded-full bg-[#120A08]" />
        <p className="absolute left-4 top-11 text-[1.35rem] leading-none text-[#FFE9E2]" style={serif}>Nosso mapa</p>
        <span className="absolute left-4 top-[74px] inline-flex items-center gap-1.5 rounded-full bg-[#2B0B08] px-2.5 py-1 text-[11px] font-medium text-[#FFE9E2]"><span className="h-1.5 w-1.5 rounded-full bg-[#FF8E78] motion-safe:animate-pulse" />Ao vivo</span>
        <svg viewBox="0 0 198 416" className="absolute inset-0 h-full w-full" fill="none"><path d="M58 292 C70 236 128 240 142 172" stroke={CORAL} strokeWidth="3" strokeDasharray="1 8" strokeLinecap="round" /></svg>
        <motion.span className="absolute left-[34px] top-[268px] rounded-full border-[3px] border-[#FFD9CC]" {...walk([0, 10], [0, -14])}><Face person={me} size={44} className="!bg-[#2B0B08]" /></motion.span>
        <motion.span className="absolute left-[116px] top-[146px] rounded-full border-[3px] border-[#FFD9CC]" {...walk([0, -14], [0, 16])}><Face person={other} size={44} className="!bg-[#2B0B08]" /></motion.span>
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-[18px] px-3.5 py-3 text-[#2B0B08]" style={{ background: CORAL }}>
          <Heart className="h-4 w-4 shrink-0" fill="currentColor" />
          <span className="text-[12.5px] font-semibold leading-tight">Vocês dois, com o app fechado</span>
        </div>
      </div>
    </div>
  );
};

/** No computador, sem celular conectado: no lugar do mapa, o convite para baixar o app. Conectou, o mapa aparece sozinho. */
export const MapOnPhone = ({ me, other }: { me: Person | null; other: Person | null }) => {
  const [qr, setQr] = useState<string>();
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(`${publicOrigin()}/download`, { margin: 2, width: 320, color: { dark: "#2B0B08", light: "#FBF0E1" } }).then((src) => { if (live) setQr(src); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  return (
    <section aria-label="Nosso mapa" className="relative isolate flex min-h-[470px] items-center overflow-hidden rounded-[24px] bg-[#1C1210] text-[#FFE9E2] sm:h-[520px]">
      <Streets className="absolute inset-0 -z-10 h-full w-full opacity-60" tone="#2A1A16" />
      <div className="flex w-full flex-col items-center gap-10 p-6 sm:flex-row sm:justify-center sm:gap-12 sm:p-10 lg:gap-20">
        <Mock me={me} other={other} />
        <div className="max-w-[400px]">
          <h2 className="text-[2.3rem] leading-[1.02] lg:text-[2.9rem]" style={serif}>O mapa começa no celular</h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-[#FFE9E2]/80">Baixe o app e entre com esta mesma conta. Depois disso, o mapa aparece aqui também.</p>
          <div className="mt-7 flex items-center gap-5">
            {qr && <img src={qr} alt="QR code para baixar o app no celular" className="hidden h-[116px] w-[116px] rounded-xl sm:block" />}
            <div>
              <p className="hidden max-w-[210px] text-[14.5px] leading-snug sm:block">Aponte a câmera do celular para o código.</p>
              <Link to="/download" className="inline-flex h-11 items-center rounded-full px-6 text-[14.5px] font-semibold text-[#2B0B08] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE9E2] sm:mt-3" style={{ background: CORAL }}>Baixar o app</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
