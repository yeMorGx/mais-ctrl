import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapApp } from "@capacitor/app";
import { isNativeApp } from "@/lib/native";
import { isEn } from "@/i18n/lang";
import { finishAppLogin } from "@/lib/appLogin";
import { Phone, pathIn, pushOff, savePush } from "@/lib/deviceApp";
import { supabase } from "@/integrations/supabase/client";
import { homeOf, lastSpace } from "@/components/dashboard/shell/sections";

/** No app Android: abre direto no painel, no último espaço usado (sem a landing), e faz o botão voltar do celular navegar. */
export const NativeBridge = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isNativeApp() && (pathname === "/" || pathname === "/download")) navigate(homeOf(lastSpace()), { replace: true });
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
      // Volta do Google: a tela de entrar percebe a sessão e segue para o painel.
      void finishAppLogin(url);
      const query = url.match(/^com\.maisctrl\.app:\/\/compartilhar\/?(\?.*)$/)?.[1];
      if (query) navigate(`/compartilhar${query}`);
      // Toque num aviso da barra: com.maisctrl.app://abrir/corridas
      const path = pathIn(url);
      if (path) navigate(path);
    });
    return () => { sub.then((h) => h.remove()); };
  }, [navigate]);

  // Quem já permitiu os avisos continua recebendo: ao entrar na conta e quando o Firebase troca o código do aparelho.
  useEffect(() => {
    if (!isNativeApp()) return;
    void Phone.language({ lang: isEn ? "en" : "pt" }).catch(() => undefined);
    const keep = async () => {
      try { if (!pushOff() && (await Phone.status()).notifications) await savePush(true); } catch { /* tenta na próxima vez que abrir */ }
    };
    // Fora do aviso de sessão: chamar o banco de dentro dele trava o login.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => { if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) window.setTimeout(keep, 0); });
    const sub = Phone.addListener("token", () => { void supabase.auth.getSession().then(({ data }) => { if (data.session) void keep(); }); });
    return () => { subscription.unsubscribe(); void sub.then((s) => s.remove()); };
  }, []);

  return null;
};
