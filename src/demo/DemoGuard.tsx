import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { inDemoPath, isDemo } from "./install";

/**
 * O demo é ligado (ou não) quando a página carrega. Entrar ou sair dele por um link interno
 * precisa recarregar: senão /demo abriria o painel real, e o site real ficaria com a conta falsa.
 */
export const DemoGuard = () => {
  const location = useLocation();
  useLayoutEffect(() => {
    if (inDemoPath() !== isDemo) window.location.reload();
  }, [location]);
  return null;
};
