import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { placeOf } from "@/components/dashboard/shell/sections";
import { useAuth } from "@/hooks/useAuth";
import { needsSignup, signupPath } from "@/lib/signup";

/** Conta nova pelo Google ou pela Apple não abre o painel antes do cadastro, venha de "Entrar" ou de "Começar grátis". */
export const FinishSignup = () => {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user || !needsSignup(user)) return;
    const to = signupPath(pathname, search, !pathname.startsWith("/demo") && !!placeOf(pathname));
    if (to) navigate(to, { replace: true });
  }, [user, pathname, search, navigate]);
  return null;
};
