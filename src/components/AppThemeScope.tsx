import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Rotas da plataforma (depois do login) que usam a paleta 60-30-10 em preto.
// As telas externas (landing, auth, onboarding, download, termos) ficam com o visual próprio.
const APP_ROUTES = ["/dashboard", "/admin"];

export function AppThemeScope() {
  const { pathname } = useLocation();
  const inApp = APP_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));

  useEffect(() => {
    if (!inApp) return;
    const html = document.documentElement;
    const hadDark = html.classList.contains("dark");
    html.classList.add("app-theme", "dark");
    // next-themes pode trocar a classe ao mudar o tema do sistema; mantém escuro no painel.
    const obs = new MutationObserver(() => {
      if (!html.classList.contains("dark")) html.classList.add("dark");
    });
    obs.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => {
      obs.disconnect();
      html.classList.remove("app-theme");
      if (!hadDark) html.classList.remove("dark");
    };
  }, [inApp]);

  return null;
}
