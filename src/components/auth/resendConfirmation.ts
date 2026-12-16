import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/authRedirect";

/** Manda de novo o link de confirmação do cadastro. */
export const resendConfirmation = async (email: string, next = "/dashboard") => {
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: getAuthRedirectUrl(next) } });
  return error;
};

/** O Supabase recusa login de conta sem e-mail confirmado com este código. */
export const isUnconfirmed = (error: unknown) => {
  const e = error as { code?: string; message?: string } | null;
  return e?.code === "email_not_confirmed" || /email not confirmed/i.test(e?.message ?? "");
};
