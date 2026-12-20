import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "framer-motion";
import { Apple, ArrowRight, ChevronDown, Download as DownloadIcon, Globe, Smartphone } from "lucide-react";
import { CORAL, DEEP, INK, MINT, Nav, PAPER, sans, serif, useSmoothScroll } from "@/components/story/chapters";
import { FooterBig } from "@/components/story/FooterBig";
import { NoticeStack } from "@/components/download/AppScreens";
import { DownloadStory } from "@/components/download/DownloadStory";
import Silk from "@/components/reactbits/Silk";
import { publicOrigin } from "@/lib/native";

const APK_URL = "/downloads/maisctrl.apk";
const APK_SIZE = "5.2 MB";

type Platform = "android" | "ios" | "desktop";
const detect = (): Platform => {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  return "desktop";
};

const muted = "rgba(244,241,234,.6)";
const line = "rgba(244,241,234,.1)";

const ApkButton = ({ full = false }: { full?: boolean }) => (
  <a href={APK_URL} download="maisctrl.apk"
    className={`inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-[15px] font-semibold transition-transform active:scale-[.98] ${full ? "w-full" : ""}`}
    style={{ background: MINT, color: INK }}>
    <DownloadIcon className="h-[18px] w-[18px]" /> Download for Android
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
        {src && <img src={src} alt="QR code to open this page on your phone" className="h-full w-full" />}
      </div>
      <div>
        <p className="font-semibold">On a computer?</p>
        <p className="mt-1 max-w-[220px] text-sm" style={{ color: muted }}>Point your phone camera at the code and download it there.</p>
      </div>
    </div>
  );
};

const STEPS = [
  { t: "Download the file", d: "Tap Download. Android may warn that the file comes from outside the Play Store. Tap Download anyway." },
  { t: "Allow the install", d: "Open the file. If you see \"Install unknown apps\", allow it for the browser you used, then go back." },
  { t: "Install and sign in", d: "Tap Install and open MaisCtrl. It shows up with your other apps." },
];

const IOS_STEPS = [
  { t: "Open in Safari", d: "On your iPhone, go to mais-ctrl.vercel.app in Safari." },
  { t: "Tap Share", d: "It's the square with an arrow pointing up. On some iPhones it is inside the \"…\" menu." },
  { t: "Add to Home Screen", d: "Tap \"Add to Home Screen\", then Add. MaisCtrl shows up with your other apps." },
];

const FAQ = [
  { q: "Why isn't it on the Play Store?", a: "The app is still in testing and is only distributed from this page for now. When it is on the Play Store, this page will send you there." },
  { q: "Is there an iPhone version?", a: "Yes, without the App Store: open the site in Safari, tap Share, then \"Add to Home Screen\"." },
  { q: "How do I update?", a: "On Android, download it again from this page and install over the top. If you installed it before 12/19/2026, uninstall the old app first. On iPhone it always opens the latest version." },
  { q: "How much does it cost?", a: "It's free for up to 5 subscriptions. Premium is $9.99 a month or $59.99 a year." },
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
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useSmoothScroll();

  useEffect(() => { document.title = platform === "ios" ? "MaisCtrl on iPhone" : "Download MaisCtrl for Android"; }, [platform]);
  // on phones, the download bar only appears after the top button scrolls out of view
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
      {/* phone: background behind the menu so text does not scroll under it */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-40 h-[72px] md:hidden" style={{ background: "rgba(11,16,14,.88)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${line}` }} />

      {/* top: text + the app on a device */}
      <section className="relative overflow-hidden px-5 pb-16 pt-28 md:px-10 md:pb-28 md:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 opacity-70"><Silk color="#0C3B2C" sheenColor={MINT} speed={0.5} scale={1.1} rotation={-0.35} /></div>
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 70% 60% at 30% 40%, ${INK}f0, ${INK}80 60%, transparent), linear-gradient(180deg, transparent 60%, ${INK})` }} />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: "rgba(244,241,234,.16)", color: "rgba(244,241,234,.75)" }}>
              <Smartphone className="h-3.5 w-3.5" style={{ color: MINT }} /> {platform === "ios" ? "App for iPhone" : "App for Android"}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
              className="mt-6 text-[clamp(2.7rem,6.4vw,5.6rem)] leading-[0.95] tracking-[-0.03em]" style={serif}>
              Your whole month,
              <span className="block" style={{ color: MINT, fontStyle: "italic" }}>in your pocket.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
              className="mt-6 max-w-lg text-base leading-relaxed md:text-lg" style={{ color: "rgba(244,241,234,.7)" }}>
              Subscriptions, cards and installments on your phone, with an alert before each charge. It's the same account as the website. Free for up to 5 subscriptions.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-9">
              {platform === "ios" ? (
                <div className="max-w-md rounded-3xl border p-5" style={{ borderColor: line, background: "rgba(244,241,234,.03)" }}>
                  <p className="flex items-center gap-2 font-semibold"><Apple className="h-5 w-5" /> Install on iPhone without the App Store</p>
                  <p className="mt-1.5 text-sm" style={{ color: muted }}>In Safari, tap Share, then \"Add to Home Screen\".</p>
                  <Link to="/comecar" className="mt-4 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold" style={{ background: MINT, color: INK }}>
                    Use in browser <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <ApkButton />
                    <Link to="/comecar" className="inline-flex items-center justify-center gap-2 rounded-full border px-6 py-4 text-[15px]" style={{ borderColor: "rgba(244,241,234,.2)" }}>
                      <Globe className="h-4 w-4" /> Use in browser
                    </Link>
                  </div>
                  {platform === "desktop" && <div className="mt-4 hidden md:block"><Qr /></div>}
                </div>
              )}
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1, ease: [0.22, 1, 0.36, 1] }}>
            <NoticeStack />
          </motion.div>
        </div>
      </section>

      <DownloadStory desktop={desktop} />

      {/* how to install */}
      <section className="px-5 py-16 md:px-10 md:py-24" style={{ background: PAPER, color: INK }}>
          <div className="mx-auto max-w-6xl">
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: CORAL }}>Install</p>
            <h2 className="mt-3 text-[clamp(2.2rem,4.6vw,3.8rem)] leading-none tracking-[-0.02em]" style={serif}>Three steps, under a minute.</h2>
            <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
              {(platform === "ios" ? IOS_STEPS : STEPS).map((s, k) => (
                <li key={s.t} className="border-t pt-6" style={{ borderColor: "rgba(11,16,14,.15)" }}>
                  <span className="text-5xl" style={{ ...serif, color: DEEP }}>0{k + 1}</span>
                  <p className="mt-4 text-lg font-semibold">{s.t}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: "rgba(11,16,14,.65)" }}>{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

      {/* questions */}
      <section className="px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs uppercase tracking-[0.2em]" style={{ color: MINT }}>Questions</p>
          <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] leading-none" style={serif}>Before you download</h2>
          <div className="mt-6 border-t" style={{ borderColor: line }}>
            {FAQ.map((f) => <Accordion key={f.q} {...f} />)}
          </div>
        </div>
      </section>

      {/* closing */}
      {platform !== "ios" && (
        <section className="px-5 pb-24 md:px-10">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-4xl px-6 py-16 text-center md:py-24" style={{ background: DEEP }}>
            <h2 className="mx-auto max-w-3xl text-[clamp(2.2rem,5vw,4.4rem)] leading-none tracking-[-0.02em]" style={serif}>
              Your next charge <i style={{ color: MINT }}>won't</i> catch you by surprise.
            </h2>
            <div className="mt-10 flex justify-center"><ApkButton /></div>
          </div>
        </section>
      )}

      <FooterBig />

      {/* phone: button always within reach */}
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
