import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapApp } from "@capacitor/app";
import { isNativeApp } from "@/lib/native";

/** No app Android: abre direto no painel (sem a landing) e faz o botão voltar do celular navegar. */
export const NativeBridge = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isNativeApp() && (pathname === "/" || pathname === "/download")) navigate("/dashboard", { replace: true });
  }, [pathname, navigate]);

  useEffect(() => {
    if (!isNativeApp()) return;
    const sub = CapApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack && !["/dashboard", "/auth"].includes(window.location.pathname)) window.history.back();
      else CapApp.minimizeApp();
    });
    return () => { sub.then((h) => h.remove()); };
  }, []);

  return null;
};
