import { supabase } from "@/integrations/supabase/client";
import type { LinkStatus, RedeemStatus } from "./premiumLink";

// As funções do banco ainda não estão nos tipos gerados.
type Rpc = (name: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
const rpc: Rpc = (name, args) => (supabase as unknown as { rpc: Rpc }).rpc(name, args);

export type PremiumLinkInfo = { status: LinkStatus; days?: number; sender_name?: string | null; sender_avatar?: string | null };

export const getPremiumLink = async (code: string): Promise<PremiumLinkInfo> => {
  const { data, error } = await rpc("get_premium_link", { p_code: code });
  if (error || !data) return { status: "invalid" };
  return data as PremiumLinkInfo;
};

export const redeemPremiumLink = async (code: string): Promise<{ status: RedeemStatus; days?: number; ends_at?: string }> => {
  const { data, error } = await rpc("redeem_premium_link", { p_code: code });
  if (error) throw new Error(error.message);
  return data as { status: RedeemStatus; days?: number; ends_at?: string };
};

export const createPremiumLink = async (label: string, days: number, expiresAt: string | null): Promise<string> => {
  const { data, error } = await rpc("create_premium_link", { p_label: label, p_days: days, p_expires_at: expiresAt });
  if (error) throw new Error(error.message);
  return (data as { code: string }).code;
};

export const premiumLinkUrl = (code: string, origin = window.location.origin) => `${origin}/premium/${code}`;
