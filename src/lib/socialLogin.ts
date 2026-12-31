export type Provider = "google" | "apple";

/** Provedores ligados no painel do Supabase. Assim nenhum botão aparece antes de funcionar. */
export const enabledProviders = (settings: unknown): Provider[] => {
  const external = (settings as { external?: Record<string, unknown> } | null)?.external;
  return (["google", "apple"] as const).filter((p) => external?.[p] === true);
};

/** Endereço para onde o navegador devolve a pessoa no app Android. Precisa estar nos Redirect URLs do Supabase. */
export const APP_RETURN = "com.maisctrl.app://auth";

export const returnedCode = (url: string) => {
  const query = url.match(/^com\.maisctrl\.app:\/\/auth\/?\?([^#]*)/)?.[1];
  return query ? new URLSearchParams(query).get("code") : null;
};

/** O Google recebe o nonce embaralhado; o Supabase confere com o original. */
export const sha256Hex = async (text: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, "0")).join("");

// Identificador público do cliente web do Google (vai no navegador de qualquer jeito). O segredo fica só no Supabase.
const GOOGLE_CLIENT_ID = "1067591217568-0j24plsqarbjfs71bs43dn91ma2tbn0q.apps.googleusercontent.com";

/**
 * Pelo site a pessoa vai direto ao Google e volta para o nosso endereço: assim a tela dele mostra o
 * nosso domínio, e não o do Supabase. O Google devolve a identidade depois do #.
 */
export const googleUrl = (o: { redirectUri: string; state: string; hashedNonce: string }) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID, redirect_uri: o.redirectUri, response_type: "id_token", scope: "openid email profile",
    state: o.state, nonce: o.hashedNonce, prompt: "select_account",
  })}`;

export type GooglePending = { state: string; nonce: string; redirect: string };

/** A identidade, só se a volta for do pedido que este navegador fez. */
export const googleReturn = (hash: string, pending: GooglePending | null) => {
  const data = new URLSearchParams(hash.replace(/^#/, ""));
  return pending && data.get("state") === pending.state ? data.get("id_token") : null;
};
