import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Copy, Eye, EyeOff, Heart, Home, Link2, RotateCw } from "lucide-react";
import { setTickerHidden } from "@/lib/tickerPref";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCouple } from "@/hooks/useCouple";
import { addToCouple, readCtx, type CoupleOffer } from "@/lib/coupleOffer";
import { COUPLE_SECTIONS, couplePath, pathTo, placeOf } from "@/components/dashboard/shell/sections";

/**
 * Menu do botão direito da plataforma, no lugar do menu do navegador.
 * Em campos de texto continua o do navegador (colar, corretor ortográfico).
 */
const APP_ROUTES = ["/admin", ...(import.meta.env.DEV ? ["/__ui"] : [])];
const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");

type Item = { key: string; label: string; icon: typeof Copy; run: () => void; hint?: string; love?: boolean };

export function AppContextMenu() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const place = placeOf(pathname);
  const inApp = !!place || APP_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const [pos, setPos] = useState<{ x: number; y: number; selection: string; ticker: "top" | "invest" | null; offer: CoupleOffer | null } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { data: couple } = useCouple(place?.space === "solo");
  const paired = couple?.status === "active" && !!couple.partner_id;

  useEffect(() => {
    if (!inApp) return;
    const open = (target: EventTarget | null, x: number, y: number) => {
      // Faixa de cotações: o menu ganha a opção de ocultar do topo (ou voltar a mostrar).
      const zone = (target as HTMLElement | null)?.closest?.("[data-ctx]")?.getAttribute("data-ctx");
      setPos({ x, y, offer: target instanceof Element ? readCtx(target) : null, selection: window.getSelection()?.toString().trim() ?? "",
        ticker: zone === "ticker-top" ? "top" : zone === "ticker-invest" ? "invest" : null });
    };
    const onMenu = (e: MouseEvent) => {
      if (isEditable(e.target) || e.shiftKey) return; // Shift + botão direito abre o do navegador
      e.preventDefault();
      open(e.target, e.clientX, e.clientY);
    };
    // O iPhone não avisa quando a pessoa segura o dedo: conta o tempo aqui, só nas linhas que têm o que oferecer.
    let timer = 0, held = false, from = { x: 0, y: 0 };
    const stop = () => window.clearTimeout(timer);
    const onStart = (e: TouchEvent) => {
      stop(); held = false;
      const t = e.touches[0];
      if (e.touches.length > 1 || isEditable(e.target) || !(e.target instanceof Element) || !e.target.closest("[data-couple]")) return;
      from = { x: t.clientX, y: t.clientY };
      timer = window.setTimeout(() => { held = true; open(e.target, from.x, from.y); }, 550);
    };
    const onMove = (e: TouchEvent) => { const t = e.touches[0]; if (Math.hypot(t.clientX - from.x, t.clientY - from.y) > 10) stop(); };
    // Soltar o dedo não pode valer como toque no que está embaixo.
    const onEnd = (e: TouchEvent) => { stop(); if (held && e.cancelable) e.preventDefault(); held = false; };
    document.addEventListener("contextmenu", onMenu);
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: false });
    document.addEventListener("touchcancel", stop);
    return () => {
      stop();
      document.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", stop);
    };
  }, [inApp]);

  useEffect(() => {
    if (!pos) return;
    const close = (e: Event) => {
      if (e instanceof MouseEvent && menuRef.current?.contains(e.target as Node)) return;
      setPos(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPos(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    menuRef.current?.querySelector("button")?.focus();
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  if (!inApp || !pos) return null;

  const copy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(msg);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const { offer } = pos;
  const items: Item[] = [
    ...(offer && paired ? [{ key: "couple", label: "Adicionar no Couple", icon: Heart, love: true, hint: COUPLE_SECTIONS[offer.to].label, run: () => addToCouple(offer) }] : []),
    ...(pos.ticker === "top" ? [{ key: "ticker-hide", label: "Ocultar cotações do topo", icon: EyeOff, run: () => {
      setTickerHidden(true);
      toast.success("Cotações ocultas do topo", { description: "Elas continuam no +Invest." });
    } }] : []),
    ...(pos.ticker === "invest" ? [{ key: "ticker-show", label: "Mostrar cotações no topo", icon: Eye, run: () => setTickerHidden(false) }] : []),
    ...(pos.selection ? [{ key: "copy", label: "Copiar", icon: Copy, hint: "Ctrl+C", run: () => copy(pos.selection, "Texto copiado") }] : []),
    { key: "back", label: "Voltar", icon: ArrowLeft, hint: "Alt+←", run: () => window.history.back() },
    { key: "forward", label: "Avançar", icon: ArrowRight, hint: "Alt+→", run: () => window.history.forward() },
    { key: "reload", label: "Recarregar", icon: RotateCw, hint: "F5", run: () => window.location.reload() },
    place?.space === "couple"
      ? { key: "home", label: "Nosso mês", icon: Home, run: () => navigate(couplePath("month")) }
      : { key: "home", label: "Visão geral", icon: Home, run: () => navigate(pathTo("overview")) },
    { key: "link", label: "Copiar link desta tela", icon: Link2, run: () => copy(window.location.href, "Link copiado") },
  ];

  const W = offer && paired ? 268 : 232;
  const H = items.length * 38 + (offer && paired ? 22 : 12);
  const x = Math.min(pos.x, window.innerWidth - W - 8);
  const y = Math.min(pos.y, window.innerHeight - H - 8);

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Menu"
      className="fixed z-[100001] rounded-2xl bg-[var(--overlay)] p-1.5 text-[var(--overlay-foreground)] shadow-[0_18px_50px_-12px_rgba(0,0,0,.75)] animate-in fade-in zoom-in-95 duration-100"
      style={{ left: x, top: y, width: W }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const btns = Array.from(menuRef.current?.querySelectorAll("button") ?? []);
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        btns[(i + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length]?.focus();
      }}
    >
      {items.map(({ key, label, icon: Icon, hint, run, love }) => (
        <button
          key={key}
          role="menuitem"
          type="button"
          onClick={() => { setPos(null); run(); }}
          className={cn("flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm outline-none transition-colors",
            love ? "mb-1.5 h-10 bg-[#FF8E78] font-semibold text-[#2B0B08] hover:bg-[#FFA491] focus-visible:bg-[#FFA491]" : "hover:bg-[var(--default)] focus-visible:bg-[var(--default)]")}
        >
          <Icon className={cn("h-4 w-4", love ? "fill-current" : "text-[var(--muted)]")} />
          <span className="flex-1">{label}</span>
          {hint && <span className={cn("text-xs", love ? "font-medium" : "text-[var(--muted)]")}>{hint}</span>}
        </button>
      ))}
    </div>
  );
}
