import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import { isNativeApp, publicOrigin } from "@/lib/native";
import { Phone } from "@/lib/deviceApp";

const AGAIN = 3 * 60 * 60_000;
type Step = "idle" | "allow" | "loading" | "installing" | "failed";

/** Saiu versão nova do app: um toque baixa e abre a instalação. Se falhar, o site baixa. */
export const UpdateBar = () => {
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("idle");
  const [percent, setPercent] = useState(0);
  const looked = useRef(0), now = useRef(step);
  now.current = step;

  const start = useCallback(async () => {
    setPercent(0);
    try { const { needs } = await Phone.update(); setStep(needs ? "allow" : "loading"); } catch { setStep("failed"); }
  }, []);

  useEffect(() => {
    if (!isNativeApp()) return;
    const look = async () => {
      if (Date.now() - looked.current < AGAIN) return;
      looked.current = Date.now();
      try { const v = await Phone.latest(); setReady(v.code > v.current); } catch { looked.current = 0; }
    };
    void look();
    const back = () => {
      if (document.visibilityState !== "visible") return;
      void look();
      // Voltou da tela em que permite instalar: segue de onde parou.
      if (now.current === "allow") void start();
    };
    document.addEventListener("visibilitychange", back);
    const sub = Phone.addListener("update", (e) => {
      if (e.failed) setStep(e.failed === "cancelada" ? "idle" : "failed");
      else { setPercent(e.percent ?? 0); setStep(e.percent === 100 ? "installing" : "loading"); }
    });
    return () => { document.removeEventListener("visibilitychange", back); void sub.then((s) => s.remove()); };
  }, [start]);

  if (!ready) return null;
  const busy = step === "loading" || step === "installing";
  const site = () => window.open(`${publicOrigin()}/download`, "_blank");
  return (
    <section aria-label="Nova versão disponível" className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[460px] overflow-hidden rounded-[20px] bg-[#1FD18A] text-[#04170E] shadow-[0_18px_50px_-12px_rgb(0_0_0/.8)]">
      <div className="flex items-center gap-3 py-3 pl-4 pr-3">
        <ArrowDownToLine className="h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-[15px] font-semibold leading-tight">{step === "failed" ? "Não deu para atualizar por aqui" : "Nova versão disponível"}</p>
          <p className="mt-0.5 text-[13px] leading-snug">{step === "loading" ? `Baixando, ${percent}%` : step === "installing" ? "Confirme a instalação na tela do Android." : step === "allow" ? "Permita que o MaisCtrl instale o próprio app e volte aqui." : step === "failed" ? "Baixe pelo site e abra o arquivo." : "Seus dados continuam como estão."}</p>
        </div>
        {!busy && <button type="button" onClick={step === "failed" ? site : start} className="h-11 shrink-0 rounded-full bg-[#04170E] px-5 text-[14.5px] font-semibold text-white">{step === "failed" ? "Abrir o site" : step === "allow" ? "Permitir" : "Atualizar"}</button>}
      </div>
      {step === "loading" && <div className="h-1 bg-[#04170E]/20"><div className="h-full bg-[#04170E] transition-[width]" style={{ width: `${percent}%` }} /></div>}
    </section>
  );
};
