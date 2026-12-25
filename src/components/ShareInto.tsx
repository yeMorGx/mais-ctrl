import { Navigate, useSearchParams } from "react-router-dom";
import { couplePath } from "@/components/dashboard/shell/sections";

/** Endereço que o celular abre quando a pessoa compartilha algo com o +Ctrl. Leva para um lugar novo, já preenchido. */
export const ShareInto = () => {
  const [params] = useSearchParams();
  const text = ["title", "text", "url"].map((k) => (params.get(k) ?? "").trim()).reduce((all, part) => (!part || all.includes(part) ? all : `${all}\n${part}`), "").trim().slice(0, 2000);
  return <Navigate replace to={`${couplePath("places")}?${new URLSearchParams({ novo: "lugar", ...(text ? { compartilhado: text } : {}) })}`} />;
};
