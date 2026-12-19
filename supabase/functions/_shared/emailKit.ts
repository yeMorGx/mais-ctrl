// Modelo único dos e-mails do MaisCtrl enviados pelas funções (Resend).
// Visual: fundo claro, cartão branco, topo preto com o ícone do logo, botão verde.
// Os e-mails de login (confirmar cadastro, senha, etc.) usam os arquivos de supabase/templates.

/** Endereço do site que abre de verdade (links e imagem do logo). Pode ser trocado por PUBLIC_SITE_URL. */
export const SITE = (Deno.env.get("PUBLIC_SITE_URL") || "https://mais-ctrl.vercel.app").replace(/\/$/, "");
export const LOGO_URL = `${SITE}/email/logo-mark.png`;
export const FROM = "MaisCtrl <noreply@maisctrl.com>";

export const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

const C = {
  bg: "#F2F2EF", card: "#FFFFFF", ink: "#141414", body: "#3F3F3D", muted: "#6B6B68", faint: "#8A8A86", line: "#ECECE8",
  mint: "#1FD18A", mintInk: "#0B100E", mintText: "#0E9F68",
};

/** Cor de destaque de cada tipo de caixa. */
const TONES = {
  info: { bg: "#F1F1EE", bar: "#9A9A96", title: C.ink, text: C.body },
  success: { bg: "#E8F8F0", bar: C.mint, title: "#0A7A50", text: "#0F5C3E" },
  warning: { bg: "#FFF5DD", bar: "#E8A317", title: "#8A5A00", text: "#6B4A00" },
  danger: { bg: "#FDECEA", bar: "#E5484D", title: "#B42318", text: "#8A1C14" },
} as const;
export type Tone = keyof typeof TONES;

export const greeting = (name: string) =>
  `<h2 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:700;color:${C.ink};">Olá, ${esc(name)}</h2>`;

/** Parágrafo. `html` já deve estar escapado quando vier de dados do usuário. */
export const p = (html: string, opts: { muted?: boolean } = {}) =>
  `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.65;color:${opts.muted ? C.muted : C.body};">${html}</p>`;

export const button = (text: string, url: string, tone: "mint" | "dark" = "mint") =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px 0;"><tr><td style="background:${tone === "mint" ? C.mint : C.ink};border-radius:999px;">
    <a href="${esc(url)}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;text-decoration:none;color:${tone === "mint" ? C.mintInk : "#FFFFFF"};">${text}</a>
  </td></tr></table>`;

export const box = (tone: Tone, title: string, content: string) => {
  const t = TONES[tone];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;"><tr>
    <td width="4" style="background:${t.bar};border-radius:4px 0 0 4px;font-size:0;line-height:0;">&nbsp;</td>
    <td style="background:${t.bg};border-radius:0 12px 12px 0;padding:16px 18px;">
      <p style="margin:0 0 6px 0;font-size:15px;font-weight:700;color:${t.title};">${title}</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:${t.text};">${content}</p>
    </td></tr></table>`;
};

export const list = (items: string[]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px 0;">${items.map((i) =>
    `<tr><td valign="top" style="padding:0 10px 8px 0;font-size:15px;line-height:1.5;color:${C.mintText};font-weight:700;">&#10003;</td><td style="padding:0 0 8px 0;font-size:14px;line-height:1.5;color:${C.body};">${i}</td></tr>`).join("")}</table>`;

/** Pares "rótulo → valor" (valores, datas, dados da conta). */
export const facts = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 18px 0;border-top:1px solid ${C.line};">${rows.map(([k, v]) =>
    `<tr><td style="padding:11px 0;border-bottom:1px solid ${C.line};font-size:13px;color:${C.muted};">${k}</td><td align="right" style="padding:11px 0;border-bottom:1px solid ${C.line};font-size:14px;font-weight:600;color:${C.ink};">${v}</td></tr>`).join("")}</table>`;

/** Código grande (verificação). */
export const code = (value: string) =>
  `<div style="margin:18px 0;padding:18px;border-radius:14px;background:#F1F1EE;text-align:center;font-size:34px;letter-spacing:10px;font-weight:700;color:${C.ink};font-family:'SF Mono',Menlo,Consolas,monospace;">${esc(value)}</div>`;

/**
 * Converte as cores do tema escuro antigo (textos brancos/cinza claros, roxo) que ainda estejam
 * dentro de um conteúdo para as cores do tema claro. Ajuda a migrar textos longos sem reescrever tudo.
 */
export const lighten = (html: string) => {
  const map: [RegExp, string][] = [
    [/color:\s*#ffffff/gi, `color: ${C.ink}`],
    [/color:\s*#(D1D5DB|E5E7EB|FDE68A|FCA5A5|6EE7B7)/gi, `color: ${C.body}`],
    [/color:\s*#(9CA3AF|6B7280)/gi, `color: ${C.muted}`],
    [/color:\s*#(8B5CF6|A78BFA|7C3AED)/gi, `color: ${C.mintText}`],
    [/color:\s*#10B981/gi, `color: ${C.mintText}`],
    [/color:\s*#(F87171|EF4444)/gi, "color: #B42318"],
    [/color:\s*#FBBF24/gi, "color: #8A5A00"],
  ];
  return map.reduce((s, [re, to]) => s.replace(re, to), html);
};

export const shell = (opts: { title: string; preheader: string; content: string; footer?: string }) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${C.ink};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.card};border-radius:20px;overflow:hidden;">
      <tr><td align="center" style="background:#0A0A0A;padding:28px 32px;">
        <img src="${LOGO_URL}" width="44" height="44" alt="MaisCtrl" style="display:block;margin:0 auto;border:0;">
      </td></tr>
      <tr><td style="padding:32px 32px 12px 32px;">${lighten(opts.content)}</td></tr>
      <tr><td style="border-top:1px solid ${C.line};padding:18px 32px;">
        <p style="margin:0;font-size:12px;line-height:1.6;color:${C.faint};">${opts.footer ?? "Você recebeu este e-mail porque tem uma conta no MaisCtrl."}</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
