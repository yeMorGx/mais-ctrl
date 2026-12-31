// Login com Google no app Android: abre o navegador do celular e volta por com.maisctrl.app://auth.
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { APP_RETURN, returnedCode, type Provider } from "@/lib/socialLogin";

const KEY = "maisctrl-app-login";

// Cliente à parte, com PKCE: o endereço de volta só leva um código, que sem a chave guardada aqui não vale nada.
// O resto do site continua como está, para os links de e-mail seguirem funcionando em outro aparelho.
const pkce = () => createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { flowType: "pkce", storageKey: KEY, autoRefreshToken: false, detectSessionInUrl: false },
});

export const startAppLogin = async (provider: Provider) => {
  const { data, error } = await pkce().auth.signInWithOAuth({ provider, options: { redirectTo: APP_RETURN, skipBrowserRedirect: true } });
  if (error || !data.url) return false;
  window.open(data.url, "_blank");
  return true;
};

/** Devolve true quando o endereço era a volta do login e a pessoa entrou. */
export const finishAppLogin = async (url: string) => {
  const code = returnedCode(url);
  if (!code) return false;
  const { data, error } = await pkce().auth.exchangeCodeForSession(code);
  if (error || !data.session) return false;
  const { error: refused } = await supabase.auth.setSession(data.session);
  localStorage.removeItem(KEY);
  return !refused;
};
