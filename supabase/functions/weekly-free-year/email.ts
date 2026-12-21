// E-mail do 1 ano grátis: o mesmo visual do modal do painel (FreeYearModal).
// O topo é uma foto do modal, feita por scripts/landing-shots.mjs; texto e botão são de verdade.
export type EmailLang = "en" | "pt";

const T = {
  en: {
    subject: "Subscribe to Premium now and get 1 year free when the app launches",
    preheader: "Subscribe before the app launches on Google Play and the App Store.",
    alt: "1 year of +Premium free", hi: "Hi",
    body: "Subscribe to Premium before the app launches on Google Play and the App Store, and you get <strong style=\"color:#FFFFFF;\">1 year free</strong> when it launches.",
    cta: "See Premium plans",
    footer: "You get this reminder once a week. To stop it, turn off email notifications in Settings inside MaisCtrl.",
  },
  pt: {
    subject: "Assine o Premium agora e ganhe 1 ano grátis no lançamento do app",
    preheader: "Assine antes do app chegar ao Google Play e à App Store.",
    alt: "1 ano de +Premium grátis", hi: "Olá",
    body: "Assine o Premium antes do app chegar ao Google Play e à App Store e ganhe <strong style=\"color:#FFFFFF;\">1 ano grátis</strong> no lançamento.",
    cta: "Ver planos Premium",
    footer: "Você recebe este lembrete uma vez por semana. Para parar, desligue os e-mails em Configurações, dentro do MaisCtrl.",
  },
} as const;

export const subject = (lang: EmailLang) => T[lang].subject;

/** `name` já escapado. */
export const freeYearEmail = (site: string, name: string, lang: EmailLang) => {
  const t = T[lang];
  const link = `${site}/pricing?lang=${lang}`;
  return `<!DOCTYPE html>
<html lang="${lang === "pt" ? "pt-BR" : "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${t.alt}</title>
</head>
<body style="margin:0;padding:0;background:#F2F2EF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${t.preheader}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F2EF;padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#000000" style="max-width:560px;background:#000000;border-radius:28px;overflow:hidden;">
      <tr><td style="font-size:0;line-height:0;">
        <a href="${link}"><img src="${site}/email/free-year-${lang}.png" width="560" alt="${t.alt}" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:28px 28px 0 0;color:#FFFFFF;font-size:28px;line-height:1.3;"></a>
      </td></tr>
      <tr><td style="padding:32px 32px 36px 32px;">
        <p style="margin:0 0 10px 0;font-size:20px;line-height:1.3;font-weight:700;color:#FFFFFF;">${t.hi}, ${name}</p>
        <p style="margin:0 0 26px 0;font-size:16px;line-height:1.6;color:#C9D1CD;">${t.body}</p>
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#1FD18A" style="background:#1FD18A;border-radius:999px;">
          <a href="${link}" style="display:inline-block;padding:15px 30px;font-size:15px;font-weight:700;text-decoration:none;color:#0B100E;">${t.cta}</a>
        </td></tr></table>
      </td></tr>
    </table>
    <p style="max-width:496px;margin:20px auto 0 auto;font-size:12px;line-height:1.6;color:#6B6B68;">${t.footer}</p>
  </td></tr>
</table>
</body>
</html>`;
};
