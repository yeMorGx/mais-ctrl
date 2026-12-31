import { motion } from "framer-motion";
import { LogoMark } from "@/components/Logo";
import { INK, MINT, serif } from "@/components/story/chapters";
import { firstName } from "@/lib/signup";

/** Primeira pergunta: o nome, que aparece no resto da conversa. */
export const NameStep = ({ value, onChange, onNext }: { value: string; onChange: (v: string) => void; onNext: () => void }) => (
  <form className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onNext(); }}>
    <h1 className="text-[2.2rem] leading-[1.02] tracking-[-0.02em] sm:text-[3rem]" style={serif}>Antes de tudo, como você se chama?</h1>
    <p className="mt-3 text-[15px]" style={{ color: "rgba(244,241,234,.6)" }}>Pode ser só o primeiro nome.</p>
    <input aria-label="Seu nome" name="name" autoComplete="name" autoCapitalize="words" autoFocus maxLength={60} placeholder="Seu nome" value={value} onChange={(e) => onChange(e.target.value)}
      className="mt-10 w-full rounded-none border-0 border-b-2 bg-transparent pb-2 text-[2.6rem] leading-tight outline-hidden transition-colors placeholder:text-white/25 sm:text-[3.4rem]"
      style={{ ...serif, borderColor: value.trim() ? MINT : "rgba(255,255,255,.18)", caretColor: MINT }} />
    <button type="submit" disabled={!value.trim()} className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-full px-8 text-[15px] font-semibold transition hover:brightness-110 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35 sm:w-auto sm:self-start" style={{ background: MINT, color: INK }}>Pode me chamar assim</button>
  </form>
);

export const Nice = ({ name }: { name: string }) => (
  <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6">
    <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 13, delay: 0.15 }}><LogoMark className="h-16 w-16" /></motion.span>
    <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="break-words text-[3.2rem] leading-none tracking-[-0.02em] sm:text-[5rem]" style={serif}>{`Prazer, ${firstName(name)}!`}</motion.h1>
    <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.5 }} className="max-w-lg text-lg" style={{ color: "rgba(244,241,234,.65)" }}>Eu sou o +Ctrl. São 8 perguntas rápidas, e o seu painel vai se montando enquanto a gente conversa.</motion.p>
  </div>
);
