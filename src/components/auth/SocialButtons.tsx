import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/authRedirect";
import { isNativeApp } from "@/lib/native";
import { enabledProviders, type Provider } from "@/lib/socialLogin";

const loadProviders = async () => {
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings?apikey=${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`);
  return enabledProviders(res.ok ? await res.json() : null);
};

/**
 * "Continuar com Google / Apple". No app Android fica escondido: o Google recusa login dentro do
 * navegador embutido, e a volta para o app ainda não está montada.
 */
export const SocialButtons = ({ redirect, onStart }: { redirect: string; onStart?: () => void }) => {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (isNativeApp()) return;
    let alive = true;
    loadProviders().then((p) => { if (alive) setProviders(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!providers.length) return null;

  const enter = async (provider: Provider) => {
    setFailed(false);
    onStart?.();
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: getAuthRedirectUrl(redirect) } });
    if (error) setFailed(true);
  };

  return (
    <div className="space-y-3">
      {providers.includes("apple") && (
        <button type="button" onClick={() => void enter("apple")} className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-6 py-3.5 font-semibold text-black transition-opacity hover:opacity-90">
          <AppleMark /> Continuar com Apple
        </button>
      )}
      {providers.includes("google") && (
        <button type="button" onClick={() => void enter("google")} className="flex w-full items-center justify-center gap-2.5 rounded-full border px-6 py-3.5 font-semibold transition-colors hover:bg-white/5" style={{ borderColor: "rgba(244,241,234,.2)" }}>
          <GoogleMark /> Continuar com Google
        </button>
      )}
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
