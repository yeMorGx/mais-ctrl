import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "framer-motion";
import { Apple, ArrowRight, ChevronDown, Download as DownloadIcon, FileDown, Globe, RefreshCw, Smartphone } from "lucide-react";
import { CORAL, DEEP, INK, MINT, Nav, PAPER, sans, serif } from "@/components/story/chapters";
import { FooterBig } from "@/components/story/FooterBig";
import { PhoneStories, STORIES } from "@/components/download/PhoneStories";
import Silk from "@/components/reactbits/Silk";
import { androidRelease } from "@/content/androidRelease";
import { publicOrigin } from "@/lib/native";

const APK_URL = "/downloads/maisctrl.apk";
const APK_SIZE = "8,1 MB";

type Platform = "android" | "ios" | "desktop";
const detect = (): Platform => {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  return "desktop";
};

const muted = "rgba(244,241,234,.6)";
const line = "rgba(244,241,234,.1)";

const releaseDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" })
  .format(new Date(`${androidRelease.releasedAt}T12:00:00`));

/** Texto das novidades vem com **negrito** e `código` em markdown simples. */
const rich = (t: string) =>
  t.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, k) =>
    p.startsWith("**") ? <b key={k} style={{ color: PAPER }}>{p.slice(2, -2)}</b>
      : p.startsWith("`") ? <span key={k} className="rounded px-1 text-[0.92em]" style={{ background: "rgba(244,241,234,.08)" }}>{p.slice(1, -1)}</span>
        : p);

const ApkButton = ({ full = false }: { full?: boolean }) => (
  <a href={APK_URL} download="maisctrl.apk"
    className={`inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[15px] font-semibold transition-transform active:scale-[.98] ${full ? "w-full" : ""}`}
    style={{ background: MINT, color: INK }}>
    <DownloadIcon className="h-[18px] w-[18px]" /> Baixar para Android
    <span className="font-normal opacity-60">· {APK_SIZE}</span>
  </a>
);

const Qr = () => {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    QRCode.toDataURL(`${publicOrigin()}/download`, { margin: 1, width: 360, color: { dark: "#0B100E", light: "#F4F1EA" } })
      .then(setSrc).catch(() => setSrc(undefined));
  }, []);
  return (
    <div className="flex items-center gap-5 rounded-3xl border p-4 pr-6" style={{ borderColor: line, background: "rgba(244,241,234,.03)" }}>
      <div className="h-[116px] w-[116px] shrink-0 overflow-hidden rounded-2xl" style={{ background: PAPER }}>
        {src && <img src={src} alt="QR code para abrir esta página no celular" className="h-full w-full" />}
      </div>
      <div>
        <p className="font-semibold">Está no computador?</p>
        <p className="mt-1 max-w-[220px] text-sm" style={{ color: muted }}>Aponte a câmera do celular pro código e baixe por lá.</p>
      </div>
    </div>
  );
};

const STEPS = [
  { t: "Baixe o arquivo", d: "Toque em Baixar. O Android pode avisar que o arquivo vem de fora da Play Store. Toque em Baixar mesmo assim." },
  { t: "Permita a instalação", d: "Abra o arquivo. Se aparecer “Instalar apps desconhecidos”, permita para o navegador que você usou e volte." },
  { t: "Instale e entre", d: "Toque em Instalar e abra o MaisCtrl. Ele aparece junto com os seus outros apps." },
];

const FAQ = [
  { q: "Por que não está na Play Store?", a: "O app ainda está em teste e por enquanto é distribuído só por aqui. Quando entrar na Play Store, esta página vai levar pra lá." },
  { q: "Tem pra iPhone?", a: "Ainda não. No iPhone, use o MaisCtrl pelo navegador." },
  { q: "Como atualizo?", a: "O próprio app avisa quando sai uma versão nova e mostra o botão pra baixar." },
  { q: "Quanto custa?", a: "É grátis pra até 5 assinaturas. O Premium custa R$ 29,90 por mês ou R$ 179,90 por ano." },
];

const Accordion = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b" style={{ borderColor: line }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-medium">
        {q}
        <ChevronDown className="h-5 w-5 shrink-0 transition-transform" style={{ transform: open ? "rotate(180deg)" : "none", color: muted }} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-5 text-[15px] leading-relaxed" style={{ color: muted }}>
            {a}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

const Download = () => {
  const platform = useMemo(detect, []);
  const [story, setStory] = useState(0);
  const [allChanges, setAllChanges] = useState(false);
  const changes = allChanges ? androidRelease.changes : androidRelease.changes.slice(0, 5);

  useEffect(() => { document.title = "Baixar o MaisCtrl para Android"; }, []);
  // no celular, a barra de baixar só aparece depois que o botão do topo sai da tela
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const on = () => setBar(window.scrollY > 520);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: INK, color: PAPER, ...sans }}>
      <Nav />

      {/* topo: texto + apresentação no aparelho */}
      <section className="relative overflow-hidden px-5 pb-16 pt-28 md:px-10 md:pb-28 md:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 opacity-70"><Silk color="#0C3B2C" sheenColor={MINT} speed={0.5} scale={1.1} rotation={-0.35} /></div>
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 70% 60% at 30% 40%, ${INK}f0, ${INK}80 60%, transparent), linear-gradient(180deg, transparent 60%, ${INK})` }} />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: "rgba(244,241,234,.16)", color: "rgba(244,241,234,.75)" }}>
              <Smartphone className="h-3.5 w-3.5" style={{ color: MINT }} /> Android · versão {androidRelease.version}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
              className="mt-6 text-[clamp(2.7rem,6.4vw,5.6rem)] leading-[0.95] tracking-[-0.03em]" style={serif}>
              O MaisCtrl no
              <span className="block" style={{ color: MINT, fontStyle: "italic" }}>seu celular.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
              className="mt-6 max-w-lg text-base leading-relaxed md:text-lg" style={{ color: "rgba(244,241,234,.7)" }}>
              Assinaturas, cartões, parcelas e metas no celular. Grátis pra até 5 assinaturas.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-9">
              {platform === "ios" ? (
                <div className="max-w-md rounded-3xl border p-5" style={{ borderColor: line, background: "rgba(244,241,234,.03)" }}>
                  <p className="flex items-center gap-2 font-semibold"><Apple className="h-5 w-5" /> Ainda não tem app pra iPhone</p>
                  <p className="mt-1.5 text-sm" style={{ color: muted }}>Use pelo navegador. Se quiser, adicione o site à tela de início pelo botão de compartilhar.</p>
                  <Link to="/comecar" className="mt-4 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold" style={{ background: MINT, color: INK }}>
                    Usar no navegador <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <ApkButton />
                    <Link to="/comecar" className="inline-flex items-center justify-center gap-2 rounded-full border px-6 py-4 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
                      <Globe className="h-4 w-4" /> Usar no navegador
                    </Link>
                  </div>
                  <p className="text-xs" style={{ color: "rgba(244,241,234,.45)" }}>Versão {androidRelease.version} · {releaseDate}</p>
                  {platform === "desktop" && <div className="mt-4 hidden md:block"><Qr /></div>}
                </div>
              )}
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1, ease: [0.22, 1, 0.36, 1] }}>
            <PhoneStories onIndex={setStory} />
            <div className="mx-auto mt-6 h-12 max-w-[300px] text-center lg:max-w-[340px]">
              <AnimatePresence mode="wait">
                <motion.p key={story} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="text-sm" style={{ color: muted }}>
                  {STORIES[story].t}
                </motion.p>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* o que tem no celular */}
      <section className="px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
          {[
            { i: <FileDown className="h-5 w-5" />, t: "Importa o extrato", d: "Traga o extrato do banco ou do cartão em OFX, confira a prévia e confirme. Lançamento repetido fica de fora." },
            { i: <Smartphone className="h-5 w-5" />, t: "Feito pra tela pequena", d: "Menu embaixo, cartões lado a lado e cadastro de assinatura em três passos." },
            { i: <RefreshCw className="h-5 w-5" />, t: "Avisa das atualizações", d: "Quando sai versão nova, o app mostra o que mudou e baixa a atualização direto." },
          ].map((f) => (
            <div key={f.t} className="rounded-3xl border p-6" style={{ borderColor: line, background: "rgba(244,241,234,.03)" }}>
              <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: "rgba(31,209,138,.12)", color: MINT }}>{f.i}</span>
              <p className="mt-5 text-lg font-semibold">{f.t}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: muted }}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* como instalar */}
      {platform !== "ios" && (
        <section className="px-5 py-16 md:px-10 md:py-24" style={{ background: PAPER, color: INK }}>
          <div className="mx-auto max-w-6xl">
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: CORAL }}>Instalação</p>
            <h2 className="mt-3 text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1] tracking-[-0.02em]" style={serif}>Três passos, menos de um minuto.</h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
              {STEPS.map((s, k) => (
                <li key={s.t} className="border-t pt-6" style={{ borderColor: "rgba(11,16,14,.15)" }}>
                  <span className="text-5xl" style={{ ...serif, color: DEEP }}>0{k + 1}</span>
                  <p className="mt-4 text-lg font-semibold">{s.t}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: "rgba(11,16,14,.65)" }}>{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* novidades + perguntas */}
      <section className="px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: MINT }}>Novidades</p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1]" style={serif}>Versão {androidRelease.version}</h2>
            <p className="mt-2 text-sm" style={{ color: muted }}>Lançada em {releaseDate}</p>
            <ul className="mt-8 space-y-4">
              {changes.map((c, k) => (
                <li key={k} className="flex gap-3 text-[15px] leading-relaxed" style={{ color: "rgba(244,241,234,.75)" }}>
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c.type === "fix" ? CORAL : c.type === "feature" ? MINT : "rgba(244,241,234,.4)" }} />
                  <span>{rich(c.text)}</span>
                </li>
              ))}
            </ul>
            {androidRelease.changes.length > 5 && (
              <button type="button" onClick={() => setAllChanges(!allChanges)} className="mt-6 text-sm font-medium underline underline-offset-4" style={{ color: MINT }}>
                {allChanges ? "Mostrar menos" : `Ver todas as ${androidRelease.changes.length} mudanças`}
              </button>
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: MINT }}>Dúvidas</p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-[1]" style={serif}>Antes de baixar</h2>
            <div className="mt-6 border-t" style={{ borderColor: line }}>
              {FAQ.map((f) => <Accordion key={f.q} {...f} />)}
            </div>
          </div>
        </div>
      </section>

      <FooterBig />

      {/* celular: botão sempre à mão */}
      {platform === "android" && <div className="h-24 md:hidden" style={{ background: INK }} />}
      <AnimatePresence>
        {platform === "android" && bar && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ type: "spring", damping: 26, stiffness: 260 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t p-4 md:hidden" style={{ background: "rgba(11,16,14,.92)", borderColor: line, backdropFilter: "blur(12px)" }}>
            <ApkButton full />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Download;
