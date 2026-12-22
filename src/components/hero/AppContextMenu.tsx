import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Copy, Eye, EyeOff, Home, Link2, RotateCw } from "lucide-react";
import { setTickerHidden } from "@/lib/tickerPref";
import { toast } from "sonner";
import { couplePath, pathTo, placeOf } from "@/components/dashboard/shell/sections";

/**
 * Menu do botão direito da plataforma, no lugar do menu do navegador.
 * Em campos de texto continua o do navegador (colar, corretor ortográfico).
 */
const APP_ROUTES = ["/admin", ...(import.meta.env.DEV ? ["/__ui"] : [])];
const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");

type Item = { key: string; label: string; icon: typeof Copy; run: () => void; hint?: string };

export function AppContextMenu() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const place = placeOf(pathname);
  const inApp = !!place || APP_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const [pos, setPos] = useState<{ x: number; y: number; selection: string; ticker: "top" | "invest" | null } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!inApp) return;
    const onMenu = (e: MouseEvent) => {
      if (isEditable(e.target) || e.shiftKey) return; // Shift + botão direito abre o do navegador
      e.preventDefault();
      // Faixa de cotações: o menu ganha a opção de ocultar do topo (ou voltar a mostrar).
      const zone = (e.target as HTMLElement | null)?.closest?.("[data-ctx]")?.getAttribute("data-ctx");
      setPos({ x: e.clientX, y: e.clientY, selection: window.getSelection()?.toString().trim() ?? "",
        ticker: zone === "ticker-top" ? "top" : zone === "ticker-invest" ? "invest" : null });
    };
    document.addEventListener("contextmenu", onMenu);
    return () => document.removeEventListener("contextmenu", onMenu);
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

  const items: Item[] = [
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

  const W = 232;
  const H = items.length * 38 + 12;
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
      {items.map(({ key, label, icon: Icon, hint, run }) => (
        <button
          key={key}
          role="menuitem"
          type="button"
          onClick={() => { setPos(null); run(); }}
          className="flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm outline-none transition-colors hover:bg-[var(--default)] focus-visible:bg-[var(--default)]"
        >
          <Icon className="h-4 w-4 text-[var(--muted)]" />
          <span className="flex-1">{label}</span>
          {hint && <span className="text-xs text-[var(--muted)]">{hint}</span>}
        </button>
      ))}
    </div>
  );
}
