import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTheme } from "next-themes";
import { placeOf } from "@/components/dashboard/shell/sections";

// Rotas da plataforma (depois do login) que usam a paleta 60-30-10 em preto.
// As telas externas (landing, auth, onboarding, download, termos) ficam com o visual próprio.
const APP_ROUTES = ["/admin", "/affiliate", "/recap"];

export function AppThemeScope() {
  const { pathname } = useLocation();
  const { resolvedTheme } = useTheme();
  const inApp = !!placeOf(pathname) || APP_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));

  useEffect(() => {
    const html = document.documentElement;
    if (!inApp) {
      html.classList.remove("app-theme");
      // Devolve ao tema que o next-themes resolveu (sistema/escolha do usuário).
      if (resolvedTheme) html.classList.toggle("dark", resolvedTheme === "dark");
      return;
    }
    html.classList.add("app-theme", "dark");
    // next-themes pode trocar a classe ao mudar o tema do sistema; mantém escuro no painel.
    const obs = new MutationObserver(() => {
      if (!html.classList.contains("dark")) html.classList.add("dark");
    });
    obs.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, [inApp, resolvedTheme]);

  return null;
}
