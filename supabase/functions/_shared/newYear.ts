// E-mail de Ano Novo de 2027. Só texto e foto; quem envia é a função new-year-email.
import { button, esc, LOGO_URL, SITE } from "./emailKit.ts";

export const SUBJECT = "Feliz ano novo! 🎆";
/** Só sai no dia 1º de janeiro de 2027, no horário de Brasília. */
export const isNewYear = (now: Date) => now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) === "2027-01-01";
const text = (html: string) => `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.65;color:#3F3F3D;">${html}</p>`;

export const newYearEmail = (fullName: string | null) => {
  const name = String(fullName ?? "").trim().split(/\s+/)[0].slice(0, 40);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Feliz ano novo</title>
</head>
<body style="margin:0;padding:0;background:#F2F2EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141414;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">Que 2027 seja leve, no bolso e na vida.</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F2EF;padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:20px;overflow:hidden;">
      <tr><td style="background:#0A0A0A;"><img src="${SITE}/email/ano-novo.jpg" width="560" alt="Fogos de artifício no céu, com pessoas assistindo" style="display:block;width:100%;height:auto;border:0;"></td></tr>
      <tr><td style="padding:32px 32px 12px 32px;">
        <h1 style="margin:0 0 16px 0;font-size:32px;line-height:1.15;font-weight:700;color:#141414;">Feliz ano novo${name ? `, ${esc(name)}` : ""}!</h1>
        ${text("Que 2027 seja leve, no bolso e na vida. Que sobre dinheiro no fim do mês e tempo para quem você ama.")}
        ${text("Obrigado por estar com a gente desde o começo.")}
        ${button("Abrir o +Ctrl", `${SITE}/dashboard`)}
      </td></tr>
      <tr><td style="border-top:1px solid #ECECE8;padding:18px 32px;">
        <img src="${LOGO_URL}" width="28" height="28" alt="+Ctrl" style="display:block;margin:0 0 10px 0;border:0;border-radius:8px;background:#0A0A0A;">
        <p style="margin:0;font-size:12px;line-height:1.6;color:#8A8A86;">Você recebeu este e-mail porque tem uma conta no +Ctrl. Para não receber mais, desligue os e-mails em Configurações.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
};
