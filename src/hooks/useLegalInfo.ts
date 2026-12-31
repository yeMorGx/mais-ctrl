import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Quem responde pelo +Ctrl. Preenchido em Admin > Configurações do Site > Dados legais, nunca no código (o repositório é público). */
export type LegalInfo = { name: string; document: string; address: string; email: string; ai: string };
export const LEGAL_KEY = "legal_info";
export const EMPTY_LEGAL: LegalInfo = { name: "", document: "", address: "", email: "", ai: "" };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const readLegal = (rows: { key: string; value: unknown }[]): LegalInfo => {
  const of = (k: string) => (rows.find((r) => r.key === k)?.value ?? {}) as Record<string, unknown>;
  const l = of(LEGAL_KEY);
  return { name: text(l.name), document: text(l.document), address: text(l.address), ai: text(l.ai), email: text(l.email) || text(of("support_email").value) };
};

export const useLegalInfo = () => useQuery({
  queryKey: ["legal-info"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("site_settings").select("key, value").in("key", [LEGAL_KEY, "support_email"]);
    if (error) throw error;
    return readLegal(data);
  },
}).data ?? EMPTY_LEGAL;
