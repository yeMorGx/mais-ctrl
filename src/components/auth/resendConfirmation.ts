import { supabase } from "@/integrations/supabase/client";
import { getAuthRedirectUrl } from "@/lib/authRedirect";

/** Sends the sign-up confirmation link again. */
export const resendConfirmation = async (email: string, next = "/dashboard") => {
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: getAuthRedirectUrl(next) } });
  return error;
};

/** Supabase rejects login for accounts whose email is not confirmed, with this code. */
export const isUnconfirmed = (error: unknown) => {
  const e = error as { code?: string; message?: string } | null;
  return e?.code === "email_not_confirmed" || /email not confirmed/i.test(e?.message ?? "");
};
