// /convite/:token → o mesmo index.html do site, mas com título, descrição e imagem do convite,
// para a prévia do WhatsApp (que não roda JavaScript). O navegador abre o app normalmente.
import { brl, loadInvite, perLabel, shareOf } from "./_invite.js";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Função Node (Web API): o limite de tamanho de 1 MB das funções edge não se aplica.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const origin = url.origin;

  const [html, info] = await Promise.all([
    fetch(`${origin}/index.html`).then((r) => r.text()),
    loadInvite(token),
  ]);

  let title = "Convite para dividir uma assinatura no +Ctrl";
  let description = "Toque para ver o convite e aceitar.";
  if (info) {
    title = `${info.inviter_name} te chamou para dividir ${info.name}`;
    description =
      info.split_mode === "custom"
        ? `Assinatura de ${brl(Number(info.total_value))} ${perLabel(info.frequency)}. ${info.inviter_name} define a parte de cada um. Toque para aceitar no +Ctrl.`
        : `Sua parte: ${brl(shareOf(info))} ${perLabel(info.frequency)}. Toque para aceitar no +Ctrl.`;
  }
  const image = `${origin}/api/og-convite?token=${encodeURIComponent(token ?? "")}`;
  const page = `${origin}/convite/${encodeURIComponent(token ?? "")}`;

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
