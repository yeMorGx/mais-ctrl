// /premium/:code → o mesmo index.html do site, mas com título, descrição e imagem do presente,
// para a prévia do WhatsApp (que não roda JavaScript). O navegador abre o app normalmente.
import { cleanCode, daysLabel, loadPremiumLink } from "./_premium.js";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = cleanCode(url.searchParams.get("code")) ?? "";
  const origin = url.origin;

  const [html, info] = await Promise.all([
    fetch(`${origin}/index.html`).then((r) => r.text()),
    loadPremiumLink(code),
  ]);

  let title = "Presente no +Ctrl";
  let description = "Toque para abrir o link.";
  if (info?.status === "valid" && info.days) {
    title = `Você ganhou ${daysLabel(info.days)} de +Premium`;
    description = "Assinaturas ilimitadas, relatórios, +Share e +Invest. Toque para ativar no +Ctrl.";
  }
  const image = `${origin}/api/og-premium?code=${encodeURIComponent(code)}`;
  const page = `${origin}/premium/${encodeURIComponent(code)}`;

  const meta = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta property="og:site_name" content="+Ctrl">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${esc(page)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(image)}">`,
    `<meta name="robots" content="noindex">`,
  ].join("\n    ");

  const out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+(name|property)="(description|og:[a-z:_]+|twitter:[a-z:_]+)"[^>]*>/gi, "")
    .replace(/<head>/i, `<head>\n    ${meta}`);

  return new Response(out, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=120",
    },
  });
}
