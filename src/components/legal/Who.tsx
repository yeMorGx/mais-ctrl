import { Link } from "react-router-dom";
import { useLegalInfo } from "@/hooks/useLegalInfo";
import { B } from "./LegalPage";

/** Nome, documento e endereço de quem responde pelo +Ctrl. */
export const Who = () => {
  const l = useLegalInfo();
  if (!l.name) return <>quem mantém o +Ctrl</>;
  return <><B>{l.name}</B>{l.document && <>, {l.document}</>}{l.address && <>, {l.address}</>}</>;
};

/** Contato que funciona também para quem não tem conta. */
export const Contact = () => {
  const { email } = useLegalInfo();
  const support = <Link to="/support" className="underline underline-offset-2">página de suporte</Link>;
  return email ? <><a href={`mailto:${email}`} className="underline underline-offset-2">{email}</a> ou {support}</> : support;
};

export const AiCompany = () => {
  const { ai } = useLegalInfo();
  return ai ? <> {ai},</> : null;
};
