import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Cookie, X } from "lucide-react";
import { placeOf } from "@/components/dashboard/shell/sections";
import { isDemo } from "@/demo/install";
import { NO_COOKIES, onOpenCookies, readCookies, saveCookies, type CookieChoice } from "@/lib/cookies";
import { measure } from "@/lib/measure";
import { isNativeApp } from "@/lib/native";
import { captureRef } from "@/lib/refCode";
import { cn } from "@/lib/utils";

const KINDS: { key: keyof CookieChoice | null; name: string; text: string }[] = [
  { key: null, name: "Necessários", text: "Login, idioma, preferências e segurança. Sem eles o site não funciona." },
  { key: "measure", name: "Medição de uso", text: "Quais telas são usadas e de onde vêm as visitas, para melhorar o +Ctrl. Sem o seu nome nem os seus valores." },
  { key: "referral", name: "Indicação", text: "Lembra por 30 dias quem indicou você, para essa pessoa receber a comissão." },
];

const Toggle = ({ on, name, onChange }: { on: boolean; name: string; onChange?: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={name} disabled={!onChange} onClick={() => onChange?.(!on)}
    className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1FD18A]", on ? "bg-[#1FD18A]" : "bg-white/20", !onChange && "opacity-50")}>
    <span className={cn("absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform", on && "translate-x-5")} />
  </button>
);

/** Aviso de cookies. Recusar é tão fácil quanto aceitar, e nada opcional liga antes da escolha. */
export const CookieBanner = () => {
  const { pathname } = useLocation();
  const off = isDemo || isNativeApp();
  const [open, setOpen] = useState(() => !off && !readCookies());
  const [details, setDetails] = useState(false);
  const [draft, setDraft] = useState<CookieChoice>(NO_COOKIES);
  const box = useRef<HTMLElement>(null);

  useEffect(() => { if (!off) captureRef(); }, [off]);
  useEffect(() => { measure("view", pathname); }, [pathname]);
  useEffect(() => onOpenCookies(() => {
    if (off) return;
    setDraft(readCookies() ?? NO_COOKIES);
    setDetails(true); setOpen(true);
    setTimeout(() => box.current?.focus(), 0);
  }), [off]);

  if (!open) return null;
  const choose = (c: CookieChoice) => { saveCookies(c); setOpen(false); setDetails(false); measure("view", pathname); };
  const main = "h-11 flex-1 whitespace-nowrap rounded-full bg-[#F4F1EA] px-4 text-[14px] font-semibold text-[#0B100E] transition hover:bg-white";
  // No celular, o painel tem a barra de telas embaixo: o aviso fica acima dela.
  const overBar = placeOf(pathname) !== null;

  return (
    <section ref={box} tabIndex={-1} aria-label="Cookies"
      className={cn("fixed inset-x-3 z-[80] mx-auto max-h-[calc(100dvh-24px)] max-w-[460px] overflow-y-auto rounded-[24px] border border-white/10 bg-[#0B100E] p-5 text-left text-[#F4F1EA] shadow-2xl outline-hidden sm:bottom-5 sm:left-5 sm:right-auto sm:mx-0", overBar ? "bottom-[calc(84px+env(safe-area-inset-bottom))]" : "bottom-3")}
      style={{ fontFamily: "'Geist', 'Figtree', ui-sans-serif, system-ui, sans-serif" }}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#1FD18A]/15 text-[#1FD18A]"><Cookie className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold leading-tight">{details ? "Escolha o que pode" : "Você decide sobre os cookies"}</h2>
          {!details && <p className="mt-1.5 text-[14px] leading-snug text-white/70">Usamos o necessário para o site funcionar. Se você deixar, também medimos o uso para melhorar as telas e lembramos quem indicou você. Nada vira anúncio.</p>}
        </div>
        {readCookies() && <button type="button" aria-label="Fechar" onClick={() => { setOpen(false); setDetails(false); }} className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:text-white"><X className="h-5 w-5" /></button>}
      </div>

      {details && (
        <ul className="mt-4 space-y-4">
          {KINDS.map((k) => (
            <li key={k.name} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[15px] font-medium">{k.name}{!k.key && <span className="ml-2 text-[13px] font-normal text-white/50">Sempre ligados</span>}</p>
                <p className="mt-0.5 text-[13.5px] leading-snug text-white/65">{k.text}</p>
              </div>
              <Toggle name={k.name} on={k.key ? draft[k.key] : true} onChange={k.key ? (v) => setDraft((d) => ({ ...d, [k.key!]: v })) : undefined} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex gap-2">
        <button type="button" className={main} onClick={() => choose(NO_COOKIES)}>Só os necessários</button>
        <button type="button" className={main} onClick={() => choose({ measure: true, referral: true })}>Aceitar todos</button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[14px]">
        {details
          ? <button type="button" onClick={() => choose(draft)} className="h-11 font-semibold text-[#1FD18A] hover:underline">Salvar minha escolha</button>
          : <button type="button" onClick={() => setDetails(true)} className="h-11 font-semibold text-[#1FD18A] hover:underline">Escolher</button>}
        <Link to="/cookies" className="grid h-11 place-items-center text-white/60 underline underline-offset-2 hover:text-white">Política de Cookies</Link>
      </div>
    </section>
  );
};
