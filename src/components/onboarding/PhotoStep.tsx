import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Camera, Loader2, UserRound } from "lucide-react";
import { INK, MINT, PAPER, serif } from "@/components/story/chapters";
import { clearSignupPhoto, saveSignupPhoto, shrinkPhoto } from "@/lib/signupPhoto";

const COLORS = [MINT, PAPER, "#F2C063", "#FF5B3A"];
/** Só celular e tablet abrem a câmera direto; no computador o botão abriria a mesma janela de arquivos. */
const hasCamera = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** Última tela antes da conta: a foto do perfil, sem obrigação. Igual à do app. */
export const PhotoStep = ({ name, photo, onChange, onNext }: { name: string; photo: string | null; onChange: (url: string | null) => void; onNext: () => void }) => {
  const still = useReducedMotion();
  const pick = useRef<HTMLInputElement>(null), selfie = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [camera] = useState(hasCamera);

  const use = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setError(false); setBusy(true);
    try {
      const url = await shrinkPhoto(file);
      if (!saveSignupPhoto(url)) throw new Error("quota");
      onChange(url);
    } catch { setError(true); }
    setBusy(false);
    // Escolher o mesmo arquivo de novo também precisa valer.
    input.value = "";
  };
  const choose = () => pick.current?.click();
  const main = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-8 text-[15px] font-semibold transition hover:brightness-110 active:scale-[.98] disabled:opacity-50";

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col items-center justify-center text-center">
      <h1 className="text-[2.2rem] leading-[1.02] tracking-[-0.02em] sm:text-[3rem]" style={serif}>{photo ? `Eita, ${name}, que beleza!` : `Deixa eu ver essa beleza, ${name}.`}</h1>
      <p className="mt-3 text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>
        {photo ? "O painel já tem rosto. Agora só falta a conta." : "Coloque uma foto sua. Prometo não contar para ninguém quanto você gasta no iFood."}
      </p>

      <input ref={pick} type="file" accept="image/*" className="hidden" aria-label="Escolher uma foto do aparelho" onChange={(e) => void use(e.currentTarget)} />
      <input ref={selfie} type="file" accept="image/*" capture="user" className="hidden" aria-label="Tirar uma selfie" onChange={(e) => void use(e.currentTarget)} />

      <div className="relative my-9">
        {photo && !still && <Confetti key={photo.slice(-40)} />}
        <motion.button type="button" disabled={busy} onClick={choose} aria-label={photo ? "Sua foto. Toque para trocar" : "Escolher uma foto"}
          animate={still ? undefined : { y: [0, -7, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }} whileTap={{ scale: 0.97 }}
          className="relative grid h-56 w-56 place-items-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-white/70">
          <motion.svg viewBox="0 0 224 224" className="absolute inset-0" aria-hidden animate={still ? undefined : { rotate: 360 }} transition={{ duration: 24, repeat: Infinity, ease: "linear" }}>
            <circle cx="112" cy="112" r="109" fill="none" stroke={MINT} strokeWidth={photo ? 5 : 3} strokeLinecap="round" strokeDasharray={photo ? undefined : "2 13"} />
          </motion.svg>
          {photo ? (
            <motion.img key={photo.slice(-40)} src={photo} alt="" initial={still ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 190, damping: 14 }} className="h-[200px] w-[200px] rounded-full object-cover" />
          ) : (
            <span className="grid h-[200px] w-[200px] place-items-center rounded-full" style={{ background: "rgba(255,255,255,.07)", color: "rgba(244,241,234,.4)" }}><UserRound className="h-[92px] w-[92px]" strokeWidth={1.3} /></span>
          )}
          <span className="absolute bottom-2.5 right-2.5 grid h-[50px] w-[50px] place-items-center rounded-full border-4" style={{ background: MINT, color: INK, borderColor: INK }}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-[22px] w-[22px]" />}
          </span>
        </motion.button>
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-[#FFB4A3]">Não deu para usar essa foto. Tente outra.</p>}
      <div className="flex w-full flex-col gap-2.5">
        {photo ? (
          <>
            <button type="button" onClick={onNext} className={main} style={{ background: MINT, color: INK }}>Ficou ótima, continuar</button>
            <div className="flex justify-center gap-7 text-sm">
              <button type="button" disabled={busy} onClick={choose} className="min-h-11 font-medium hover:underline" style={{ color: MINT }}>Trocar a foto</button>
              <button type="button" onClick={() => { clearSignupPhoto(); onChange(null); }} className="min-h-11 hover:underline" style={{ color: "rgba(244,241,234,.6)" }}>Tirar</button>
            </div>
          </>
        ) : (
          <>
            {camera && <button type="button" disabled={busy} onClick={() => selfie.current?.click()} className={main} style={{ background: MINT, color: INK }}>Tirar uma selfie</button>}
            <button type="button" disabled={busy} onClick={choose} className={main} style={camera ? { background: "rgba(255,255,255,.08)", color: PAPER } : { background: MINT, color: INK }}>Escolher das minhas fotos</button>
            <button type="button" onClick={onNext} className="min-h-11 text-sm font-medium hover:underline" style={{ color: "rgba(244,241,234,.6)" }}>Hoje não, acordei agora</button>
          </>
        )}
      </div>
      <p className="mt-4 text-xs" style={{ color: "rgba(244,241,234,.5)" }}>Ela aparece no seu perfil e para quem divide contas com você.</p>
    </div>
  );
};

/** Papel picado que sai de trás da foto. */
const Confetti = () => (
  <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
    {Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * 2 * Math.PI, far = 128 + (i % 4) * 17, tall = i % 3 > 0;
      return (
        <motion.span key={i} className="absolute" style={{ width: tall ? 8 : 11, height: tall ? 14 : 11, borderRadius: tall ? 3 : 6, background: COLORS[i % 4] }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(angle) * far, y: Math.sin(angle) * far + 46, opacity: 0, rotate: i % 2 ? 300 : -300 }}
          transition={{ duration: 1.1, delay: 0.12, ease: "easeOut", opacity: { duration: 0.5, delay: 0.72 } }} />
      );
    })}
  </div>
);
