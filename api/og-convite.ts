// Imagem 1200x630 da prévia do convite do +Share (WhatsApp, Telegram, iMessage).
import { ImageResponse } from "@vercel/og";
import { brl, loadInvite, logoUrl, perLabel, shareOf } from "./_invite.js";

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

// Função Node (Web API): o @vercel/og passa de 1 MB, acima do limite das funções edge.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const info = await loadInvite(url.searchParams.get("token"));
  const origin = url.origin;

  const name = info?.name ?? "uma assinatura";
  const inviter = info?.inviter_name ?? "Alguém";
  const logo = info ? logoUrl(info.name, origin) : null;
  const custom = info?.split_mode === "custom";
  const people = info ? Number(info.partners_count) + 1 : 0;

  const tree = h(
    "div",
    {
      width: 1056, height: 502, flexDirection: "column", justifyContent: "space-between",
      padding: "64px 72px", color: PAPER,
      backgroundColor: INK,
      backgroundImage: `radial-gradient(900px 520px at 85% 110%, ${DEEP}, ${INK} 70%)`,
      fontFamily: "sans-serif",
    },
    // topo: marca + selo
    h("div", { alignItems: "center", justifyContent: "space-between" },
      h("div", { alignItems: "center", gap: 16 },
        img(`${origin}/assets/app-icon.svg`, 48, 12),
        h("div", { fontSize: 32, fontWeight: 700, letterSpacing: -0.5 }, "MaisCtrl"),
      ),
      h("div", { fontSize: 24, fontWeight: 600, color: MINT, backgroundColor: "rgba(31,209,138,.12)", padding: "10px 22px", borderRadius: 999 }, "+Share"),
    ),
    // meio: logo + convite
    h("div", { alignItems: "center", gap: 44 },
      logo
        ? img(logo, 168, 40)
        : h("div", { width: 168, height: 168, borderRadius: 40, backgroundColor: "rgba(244,241,234,.08)", alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 700, color: MINT }, name[0]?.toUpperCase() ?? "+"),
      h("div", { flexDirection: "column", gap: 10, maxWidth: 820 },
        h("div", { fontSize: 30, color: "rgba(244,241,234,.6)" }, `${inviter} te chamou para dividir`),
        h("div", { fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05, color: PAPER }, name),
      ),
    ),
    // base: valor
    h("div", { alignItems: "flex-end", justifyContent: "space-between" },
      info && !custom
        ? h("div", { flexDirection: "column", gap: 4 },
            h("div", { fontSize: 26, color: "rgba(244,241,234,.55)" }, "Sua parte"),
            h("div", { alignItems: "baseline", gap: 14 },
              h("div", { fontSize: 64, fontWeight: 700, color: MINT }, brl(shareOf(info))),
              h("div", { fontSize: 28, color: "rgba(244,241,234,.55)" }, perLabel(info.frequency)),
            ),
          )
        : h("div", { fontSize: 34, color: "rgba(244,241,234,.75)" }, custom ? `${inviter} define a parte de cada um` : "Toque para ver o convite"),
      info ? h("div", { fontSize: 26, color: "rgba(244,241,234,.55)" }, `Total ${brl(Number(info.total_value))} · ${people} pessoas`) : null,
    ),
  );

  return new ImageResponse(tree as any, {
    width: 1200,
    height: 630,
    headers: { "cache-control": "public, max-age=0, s-maxage=300" },
  });
}
