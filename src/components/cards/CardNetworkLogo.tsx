import type { CardNetwork } from "@/lib/userCards";

/**
 * Logo da bandeira. Mastercard sai sempre nas cores oficiais; as outras têm a versão branca oficial
 * para o cartão escuro. Origem dos desenhos em public/brands/CREDITS.txt.
 */
const MASK: Record<"visa" | "amex" | "hipercard", { src: string; ratio: number; color: string; h: number }> = {
  visa: { src: "/brands/cards/visa.svg", ratio: 660 / 214, color: "#1434CB", h: 0.72 },
  amex: { src: "/brands/cards/amex.svg", ratio: 780 / 274, color: "#016FD0", h: 0.78 },
  hipercard: { src: "/brands/cards/hipercard.svg", ratio: 567 / 136, color: "#B3131B", h: 0.52 },
};

export const CardNetworkLogo = ({ network, ink = "light", height = "1em", label }: {
  network: CardNetwork; ink?: "light" | "dark"; height?: string; label?: string;
}) => {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  if (network === "mastercard") {
    return (
      <svg viewBox="109 76 562 348" style={{ height, width: "auto" }} {...a11y}>
        <path d="M465.738 113.525H313.812V386.475H465.738V113.525Z" fill="#FF5A00" />
        <path d="M323.926 250C323.926 194.545 349.996 145.326 390 113.525C360.559 90.3769 323.42 76.3867 282.91 76.3867C186.945 76.3867 109.297 154.035 109.297 250C109.297 345.965 186.945 423.614 282.91 423.614C323.42 423.614 360.559 409.623 390 386.475C349.94 355.123 323.926 305.455 323.926 250Z" fill="#EB001B" />
        <path d="M670.711 250C670.711 345.965 593.062 423.614 497.098 423.614C456.588 423.614 419.449 409.623 390.008 386.475C430.518 354.618 456.082 305.455 456.082 250C456.082 194.545 430.012 145.326 390.008 113.525C419.393 90.3769 456.532 76.3867 497.041 76.3867C593.062 76.3867 670.711 154.541 670.711 250Z" fill="#F79E1B" />
      </svg>
    );
  }
  if (network === "elo") {
    return (
      <svg viewBox="71 124 638 252" style={{ height, width: "auto" }} {...a11y}>
        <path d="m166.5 184.95c6.8-2.3 14.1-3.5 21.7-3.5 33.2 0 60.9 23.6 67.2 54.9l47-9.6c-10.8-53.2-57.8-93.3-114.2-93.3-12.9 0-25.3 2.1-36.9 6l15.2 45.5z" fill="#FFF100" />
        <path d="m111 337.35l31.8-36c-14.2-12.6-23.1-30.9-23.1-51.4 0-20.4 8.9-38.8 23.1-51.3l-31.8-35.9c-24.1 21.4-39.3 52.5-39.3 87.3 0 34.7 15.2 65.899 39.3 87.3z" fill="#00A3DF" />
        <path d="m255.4 263.75c-6.4 31.3-34 54.8-67.2 54.8-7.6 0-14.9-1.2-21.8-3.5l-15.2 45.5c11.6 3.899 24.1 6 37 6 56.4 0 103.4-40 114.2-93.2l-47-9.6z" fill="#EE4023" />
        <path d="m459 295.95c-7.799 7.601-18.299 12.2-29.9 12-8-0.1-15.398-2.5-21.6-6.5l-15.6 24.801c10.699 6.699 23.199 10.699 36.801 10.899 19.699 0.3 37.698-7.5 50.8-20.2l-20.501-21zm-28.199-101.1c-39.201-0.6-71.6 30.8-72.201 70-0.2 14.7 4 28.5 11.5 39.9l128.8-55.101c-7.199-30.899-34.798-54.199-68.098-54.799m-42.701 75.599c-0.2-1.6-0.3-3.3-0.3-5 0.4-23.1 19.401-41.6 42.5-41.2 12.6 0.2 23.799 5.9 31.299 14.9l-73.499 31.3zm151.3-107.6v137.3l23.801 9.9-11.301 27.1-23.6-9.8c-5.299-2.3-8.9-5.8-11.6-9.8-2.6-4-4.6-9.601-4.6-17v-137.7h27.3zm85.901 63.5c4.201-1.4 8.6-2.1 13.301-2.1 20.299 0 37.1 14.4 41 33.5l28.699-5.9c-6.6-32.5-35.299-56.9-69.699-56.9-7.9 0-15.5 1.3-22.5 3.6l9.199 27.8zm-33.901 92.9l19.4-21.9c-8.699-7.7-14.1-18.9-14.1-31.4s5.5-23.7 14.1-31.3l-19.4-21.9c-14.699 13-24 32.1-24 53.3s9.301 40.2 24 53.2zm88.202-44.801c-3.9 19.101-20.801 33.5-41 33.5-4.6 0-9.1-0.8-13.301-2.199l-9.299 27.8c7.1 2.399 14.699 3.7 22.6 3.7 34.4 0 63.1-24.4 69.699-56.9l-28.699-5.901z" fill={ink === "light" ? "#fff" : "#000"} />
      </svg>
    );
  }
  const m = MASK[network];
  const mask = `url(${m.src}) center / contain no-repeat`;
  return (
    <span {...a11y} style={{
      display: "inline-block", height: `calc(${height} * ${m.h})`, aspectRatio: String(m.ratio),
      background: ink === "light" ? "#fff" : m.color, mask, WebkitMask: mask,
    }} />
  );
};
