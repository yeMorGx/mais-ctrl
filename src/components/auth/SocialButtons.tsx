import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { startAppLogin } from "@/lib/appLogin";
import { getAuthRedirectUrl } from "@/lib/authRedirect";
import { isNativeApp } from "@/lib/native";
import { enabledProviders, googleReturn, googleUrl, sha256Hex, type GooglePending, type Provider } from "@/lib/socialLogin";

const PENDING = "maisctrl_google";
const readPending = () => { try { return JSON.parse(sessionStorage.getItem(PENDING) || "null") as GooglePending | null; } catch { return null; } };

const loadProviders = async () => {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings?apikey=${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`);
  return enabledProviders(res.ok ? await res.json() : null);
};

/**
 * "Continuar com Google / Apple". No site a pessoa vai direto ao Google; no app Android abre o navegador
 * do celular, porque o Google recusa login dentro do navegador embutido.
 */
export const SocialButtons = ({ redirect, onStart, signup }: { redirect: string; onStart?: () => void; /** No cadastro os dois botões sempre aparecem; o que ainda não funciona avisa. */ signup?: boolean }) => {
  const [providers, setProviders] = useState<Provider[]>(signup ? ["google"] : []);
  const [soon, setSoon] = useState(false);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();

  // Volta do Google: entra com a identidade que veio no endereço.
  useEffect(() => {
    const pending = readPending();
    const token = googleReturn(window.location.hash, pending);
    if (!token || !pending) return;
    sessionStorage.removeItem(PENDING);
    // Tira o código do endereço e devolve o destino que a pessoa tinha (ex.: um convite).
    navigate(`/auth?redirect=${encodeURIComponent(pending.redirect)}`, { replace: true });
    void supabase.auth.signInWithIdToken({ provider: "google", token, nonce: pending.nonce }).then(({ error }) => { if (error) setFailed(true); });
  }, [navigate]);

  useEffect(() => {
    let alive = true;
    loadProviders().then((p) => { if (alive) setProviders(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!signup && !providers.length) return null;

  const enter = async (provider: Provider) => {
    setFailed(false);
    onStart?.();
    if (isNativeApp()) {
      if (!(await startAppLogin(provider))) setFailed(true);
      return;
    }
    if (provider === "google") {
      const pending: GooglePending = { state: crypto.randomUUID(), nonce: crypto.randomUUID(), redirect };
      sessionStorage.setItem(PENDING, JSON.stringify(pending));
      window.location.assign(googleUrl({ redirectUri: getAuthRedirectUrl("/auth"), state: pending.state, hashedNonce: await sha256Hex(pending.nonce) }));
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: getAuthRedirectUrl(redirect) } });
    if (error) setFailed(true);
  };

  return (
    <div className="space-y-3">
      {(signup || providers.includes("apple")) && (
        <button type="button" onClick={() => (providers.includes("apple") ? void enter("apple") : setSoon(true))} className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-6 py-3.5 font-semibold text-black transition-opacity hover:opacity-90">
          <AppleMark /> Continuar com Apple
        </button>
      )}
      {providers.includes("google") && (
        <button type="button" onClick={() => void enter("google")} className="flex w-full items-center justify-center gap-2.5 rounded-full border px-6 py-3.5 font-semibold transition-colors hover:bg-white/5" style={{ borderColor: "rgba(244,241,234,.2)" }}>
          <GoogleMark /> Continuar com Google
        </button>
      )}
      <Dialog open={soon} onOpenChange={setSoon}>
        <DialogContent className="max-w-sm rounded-3xl border-white/10 bg-[#151B18] text-center text-[#F4F1EA]">
          <DialogTitle className="text-center text-xl">Apple chega em breve</DialogTitle>
          <DialogDescription className="text-center text-[15px] text-white/65">Ainda não dá para entrar com a Apple. Por enquanto, continue com o Google ou com o seu e-mail.</DialogDescription>
          <button type="button" onClick={() => setSoon(false)} className="mt-2 h-12 w-full rounded-full bg-[#1FD18A] font-semibold text-[#0B100E] transition hover:brightness-110">Entendi</button>
        </DialogContent>
      </Dialog>
      {failed && <p role="alert" className="text-sm text-[#FFB4A3]">Não deu para entrar agora. Tente de novo ou use e-mail e senha.</p>}
      <div className="flex items-center gap-3 py-1 text-xs" style={{ color: "rgba(244,241,234,.4)" }}>
        <span className="h-px flex-1" style={{ background: "rgba(244,241,234,.14)" }} />
        ou
        <span className="h-px flex-1" style={{ background: "rgba(244,241,234,.14)" }} />
      </div>
    </div>
  );
};

const AppleMark = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="currentColor">
    <path d="M16.37 12.78c.02 2.6 2.28 3.46 2.3 3.47-.02.06-.36 1.24-1.19 2.45-.72 1.05-1.46 2.1-2.64 2.12-1.15.02-1.53-.69-2.85-.69s-1.73.67-2.83.71c-1.14.04-2-1.13-2.73-2.18-1.48-2.15-2.62-6.07-1.09-8.72a4.23 4.23 0 0 1 3.57-2.17c1.12-.02 2.17.75 2.85.75s1.96-.93 3.3-.79c.56.02 2.14.23 3.16 1.71-.08.05-1.89 1.1-1.85 3.34M14.2 6.4c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22" />
  </svg>
);
const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.31-4.74 3.31-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
  </svg>
);
