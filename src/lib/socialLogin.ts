export type Provider = "google" | "apple";

/** Provedores ligados no painel do Supabase. Assim nenhum botão aparece antes de funcionar. */
export const enabledProviders = (settings: unknown): Provider[] => {
  const external = (settings as { external?: Record<string, unknown> } | null)?.external;
  return (["google", "apple"] as const).filter((p) => external?.[p] === true);
};
