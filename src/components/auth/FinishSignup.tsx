import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { clearPasswordStep, missingPassword, passwordStep } from "@/lib/signup";

/** Quem criou a conta pelo Google volta por endereços diferentes no site e no app: de qualquer um, vai escolher a senha. */
export const FinishSignup = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user || pathname === "/comecar" || !passwordStep()) return;
    if (missingPassword(user)) navigate("/comecar", { replace: true });
    else clearPasswordStep();
  }, [user, pathname, navigate]);
  return null;
};
