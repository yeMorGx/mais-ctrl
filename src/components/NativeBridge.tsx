import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapApp } from "@capacitor/app";
import { isNativeApp } from "@/lib/native";
import { couplePath, lastSpace } from "@/components/dashboard/shell/sections";

/** No app Android: abre direto no painel, no último espaço usado (sem a landing), e faz o botão voltar do celular navegar. */
export const NativeBridge = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isNativeApp() && (pathname === "/" || pathname === "/download")) navigate(lastSpace() === "couple" ? couplePath("month") : "/dashboard", { replace: true });
  }, [pathname, navigate]);

  useEffect(() => {
    if (!isNativeApp()) return;
    const sub = CapApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack && !["/dashboard", "/auth"].includes(window.location.pathname)) window.history.back();
      else CapApp.minimizeApp();
    });
    return () => { sub.then((h) => h.remove()); };
  }, []);

  // Algo compartilhado com o app chega como com.maisctrl.app://compartilhar?text=…
  useEffect(() => {
    if (!isNativeApp()) return;
    const sub = CapApp.addListener("appUrlOpen", ({ url }) => {
      const query = url.match(/^com\.maisctrl\.app:\/\/compartilhar\/?(\?.*)$/)?.[1];
      if (query) navigate(`/compartilhar${query}`);
    });
    return () => { sub.then((h) => h.remove()); };
  }, [navigate]);

  return null;
};
