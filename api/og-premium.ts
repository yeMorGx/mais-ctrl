// Imagem 1200x630 da prévia do link de +Premium (WhatsApp, Telegram, iMessage).
import { ImageResponse } from "@vercel/og";
import { daysLabel, loadPremiumLink } from "./_premium.js";

const INK = "#0B100E";
const PAPER = "#F4F1EA";
const MINT = "#1FD18A";
const DEEP = "#0C3B2C";

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string | null | false)[]): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.filter(Boolean) },
});
const img = (src: string, size: number, radius: number): Node => ({
  type: "img",
  props: { src, width: size, height: size, style: { borderRadius: radius, objectFit: "cover" } },
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const info = await loadPremiumLink(url.searchParams.get("code"));
  const origin = url.origin;
  const valid = info?.status === "valid" && !!info.days;

  const tree = h(
    "div",
    {
      width: 1056, height: 502, flexDirection: "column", justifyContent: "space-between",
      padding: "64px 72px", color: PAPER,
      backgroundColor: INK,
      backgroundImage: `radial-gradient(900px 520px at 85% 110%, ${DEEP}, ${INK} 70%)`,
      fontFamily: "sans-serif",
    },
    h("div", { alignItems: "center", justifyContent: "space-between" },
      h("div", { alignItems: "center", gap: 16 },
        img(`${origin}/assets/app-icon.svg`, 48, 12),
        h("div", { fontSize: 32, fontWeight: 700, letterSpacing: -0.5 }, "MaisCtrl"),
      ),
      h("div", { fontSize: 24, fontWeight: 600, color: MINT, backgroundColor: "rgba(31,209,138,.12)", padding: "10px 22px", borderRadius: 999 }, "+Premium"),
    ),
    h("div", { flexDirection: "column", gap: 14 },
      h("div", { fontSize: 32, color: "rgba(244,241,234,.6)" }, valid ? "Você ganhou" : "Presente no +Ctrl"),
      h("div", { fontSize: 108, fontWeight: 700, letterSpacing: -3, lineHeight: 1, color: MINT }, valid ? daysLabel(info!.days!) : "+Premium"),
      h("div", { fontSize: 46, fontWeight: 600, letterSpacing: -1, color: PAPER }, valid ? "de +Premium, grátis" : "Toque para abrir o link"),
    ),
    h("div", { fontSize: 26, color: "rgba(244,241,234,.55)" },
      "Assinaturas ilimitadas · Relatórios · +Share · +Invest"),
  );

  return new ImageResponse(tree as any, {
    width: 1200,
    height: 630,
    headers: { "cache-control": "public, max-age=0, s-maxage=300" },
  });
}
