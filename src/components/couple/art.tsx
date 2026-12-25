import type { ReactNode } from "react";
import { IDEAS, type PlaceKind } from "@/lib/coupleLife";

/** As ilustrações do Couple, em 360 por 300. O assunto fica entre 80 e 280 na largura, porque as molduras estreitas cortam os lados. */
export type Tone = { top: string; low: string; sun: string; far: string; near: string; front: string };
const DARK = "#2B0B08", WINE = "#8E2A2A", CORAL = "#FF8E78", CREAM = "#FFF3E6", AMBER = "#FFC46B", CRUST = "#B5623A", BARK = "#7A3B24";
const NIGHT: Tone = { top: "#260A10", low: "#8E3A36", sun: "#FFE9D2", far: "#6B221C", near: "#451411", front: "#260A08" };
/** O casal vê o mesmo lugar sempre na mesma hora do dia. */
export const TONES: Tone[] = [
  { top: "#FF8E78", low: "#FBD9A5", sun: "#FFF3E6", far: "#D9705C", near: "#A8402F", front: "#6B221C" },
  { top: "#FFB59A", low: "#FFE9D2", sun: "#FFFAF4", far: "#E9907A", near: "#C65A48", front: "#7D2C22" },
  { top: "#8E2A2A", low: "#F08E70", sun: "#FFE3C4", far: "#A8402F", near: "#6B221C", front: "#3A110E" },
];

type Art = (s: Tone) => ReactNode;
const times = (n: number, f: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => <g key={i}>{f(i)}</g>);
/** Coração centrado em x, y. `k`: tamanho. */
const heart = (x: number, y: number, k = 1, fill: string = CORAL) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 11C-9 4-13-1-13-6c0-7 9-9 13-3 4-6 13-4 13 3 0 5-4 10-13 17z" fill={fill} />;
const steam = (x: number, y: number, k = 1, color: string = CREAM) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 0c-10-12 10-20 0-36" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" opacity=".75" />;
/** Árvore de copa redonda, com luz de um lado. `y`: o chão. */
const tree = (x: number, y: number, k: number, s: Tone, fill = s.near) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-6 0c3-20 2-40 0-62h12c-2 22-3 42 0 62z" fill={s.front} /><path d="M0-40l20-22M0-30l-18-20" stroke={s.front} strokeWidth="5" strokeLinecap="round" />
    <circle cy="-98" r="40" fill={fill} /><circle cx="-30" cy="-74" r="27" fill={fill} /><circle cx="31" cy="-76" r="28" fill={fill} />
    <g fill={s.far} opacity=".75"><circle cx="12" cy="-110" r="20" /><circle cx="36" cy="-84" r="13" /><circle cx="-22" cy="-84" r="11" /></g>
  </g>
);
const pine = (x: number, y: number, k: number, fill: string) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M-4 0v-12h-24l17-22h-11l15-21h-9L0-86l16 31H7l15 21H11l17 22H4V0z" fill={fill} />;
const couple = (x: number, y: number, k: number, fill: string) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill={fill}>
    <path d="M-38 0c-2-30 6-44 20-44S2-30 0 0z" /><circle cx="-17" cy="-56" r="13" /><path d="M-31-58c0-20 28-20 28 0 0 12 5 20 3 30h-9l-4-26h-14z" />
    <path d="M-2 0c-2-32 6-48 21-48S42-32 40 0z" /><circle cx="15" cy="-61" r="13.500" /><path d="M1-64c2-16 28-16 28 1-8-5-18-6-28-1z" />
  </g>
);
const glass = (x: number, y: number, k: number, tilt = 0) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${k})`}>
    <path d="M-20-92h40c3 26-4 46-17 50v34H-3v-34c-13-4-20-24-17-50z" fill={CREAM} opacity=".5" /><path d="M-19-72h38c0 16-7 27-19 28-12-1-19-12-19-28z" fill={WINE} />
    <path d="M-13-86c-1 9 0 16 2 22" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" fill="none" /><rect x="-17" y="-9" width="34" height="6" rx="3" fill={CREAM} />
  </g>
);
const blossom = (x: number, y: number, k: number, fill: string) => <g transform={`translate(${x} ${y}) scale(${k})`}>{times(5, (i) => <circle cy="-8" r="6.500" fill={fill} transform={`rotate(${i * 72})`} />)}<circle r="4.500" fill={AMBER} /></g>;
const hills = (s: Tone) => <><path d="M0 178c60-34 124-30 186-8s116 8 174-14v144H0z" fill={s.far} opacity=".55" /><path d="M0 206c80-32 170-22 230-6s96 4 130-6v106H0z" fill={s.far} /></>;
const ground = (fill: string, y = 236) => <path d={`M0 ${y}c100-22 260-22 360 0v80H0z`} fill={fill} />;
const table = (s: Tone, y = 226) => <><path d={`M0 ${y}h360v${300 - y}H0z`} fill={s.near} /><path d={`M0 ${y}h360v9H0z`} fill={s.sun} opacity=".25" /></>;
const wood = { fill: BARK };

const ART = {
  picnic: (s) => (
    <>
      {hills(s)}{tree(312, 236, 1.1, s)}{tree(38, 234, 0.95, s)}{ground(s.near, 226)}
      {/* A toalha xadrez, deitada na grama. */}
      <path d="M116 222h136l58 66H50z" fill={CREAM} />
      {times(4, (i) => <path d={`M${116 + i * 38.900} 222h19.400l${(i * 74.300 + 37.100) - (i * 38.900 + 19.400) - 66} 66h-37.100z`} fill={CORAL} opacity=".7" />)}
      <path d="M102.500 238h163.200l10.500 12H92zM81.400 262h205.200l12.400 14H69z" fill={WINE} opacity=".32" />
      <g transform="rotate(-20 214 142)"><rect x="203" y="98" width="24" height="94" rx="12" fill={CRUST} /><path d="M208 116l13 7M208 134l13 7" stroke={AMBER} strokeWidth="4" strokeLinecap="round" /></g>
      <path d="M144 132h16v-26a4 4 0 0 0-4-4h-8a4 4 0 0 0-4 4zM137 190v-38c0-9 7-10 7-20h16c0 10 7 11 7 20v38z" fill={DARK} /><rect x="137" y="158" width="30" height="20" fill={CREAM} />
      <path d="M126 184c0-76 108-76 108 0" fill="none" stroke={BARK} strokeWidth="9" />
      <path d="M118 188h124l-10 54a9 9 0 0 1-9 7h-86a9 9 0 0 1-9-7z" fill={CRUST} /><path d="M122 206h116M125 222h110M144 192l5 54M168 192l2 54M192 192l-2 54M216 192l-5 54" stroke={BARK} strokeWidth="4" opacity=".55" />
      <rect x="110" y="178" width="140" height="17" rx="8.500" {...wood} /><path d="M176 180h60l-13 30-15-9-14 12z" fill={CREAM} /><path d="M188 180h12l-4 26M214 180h12l-9 24" stroke={CORAL} strokeWidth="5" fill="none" />
      <g><circle cx="272" cy="252" r="14" fill={WINE} /><circle cx="267" cy="247" r="4" fill={CORAL} /><path d="M272 239c0-6 3-9 7-10" stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
    </>
  ),
  sunset: (s) => (
    <>
      <circle cx="180" cy="142" r="92" fill={s.sun} opacity=".25" /><circle cx="180" cy="142" r="66" fill={s.sun} />
      <path d="M0 196v-34h26v-20h24v32h18v-46h28v40h20v-22h26v34h30v-18h28v24h20v-44h30v28h22v-38h26v46h20v-22h42v40z" fill={s.far} opacity=".85" />
      <path d="M0 190h360v110H0z" fill={s.near} /><path d="M120 200h120M138 212h84M156 224h48" stroke={s.sun} strokeWidth="5" strokeLinecap="round" opacity=".55" />
      <path d="M0 262c90-6 116-26 180-26s110 18 180 14v50H0z" fill={s.front} />{couple(180, 244, 1.15, s.front)}
      <path d="M70 72c8-8 14-8 18 0 4-8 10-8 18 0M112 96c6-6 10-6 13 0 3-6 7-6 13 0" fill="none" stroke={s.front} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  cook: (s) => (
    <>
      <path d="M0 0h360v232H0z" fill={s.low} opacity=".55" /><path d="M28 74h304v9H28z" {...wood} />
      <g><rect x="54" y="38" width="26" height="36" rx="5" fill={CREAM} /><rect x="54" y="50" width="26" height="12" fill={CORAL} /><rect x="88" y="30" width="22" height="44" rx="5" fill={s.near} /><path d="M262 74c-16-2-20-26-20-26h48s-4 24-20 26z" fill={CREAM} /><rect x="298" y="44" width="20" height="30" rx="4" fill={s.near} /></g>
      {table(s, 240)}{heart(180, 104, 1.7, CREAM)}{steam(144, 142, 0.8)}{steam(216, 142, 0.8)}
      <path d="M92 184H72a11 11 0 0 0 0 22h20M268 184h20a11 11 0 0 1 0 22h-20" fill="none" stroke={DARK} strokeWidth="9" />
      <path d="M90 168h180v54a26 26 0 0 1-26 26H116a26 26 0 0 1-26-26z" fill={WINE} /><path d="M104 184v34a16 16 0 0 0 12 15" stroke={CORAL} strokeWidth="7" strokeLinecap="round" fill="none" />
      <rect x="80" y="158" width="200" height="16" rx="8" fill={DARK} /><path d="M100 158c8-20 40-24 80-24s72 4 80 24z" fill={CORAL} /><circle cx="180" cy="130" r="9" fill={DARK} />
      <g><circle cx="302" cy="256" r="19" fill={CORAL} /><path d="M302 238l-9-7M302 238l9-7M302 238v-10" stroke={DARK} strokeWidth="4" strokeLinecap="round" /><path d="M96 262 40 284c-8 2-10-6-4-11l50-29c10-4 18 12 10 18z" fill="#F2A24A" /><path d="M94 250l16-14M97 254l20-5" stroke={s.front} strokeWidth="5" strokeLinecap="round" /><path d="M62 264l6 8M74 256l6 9" stroke={CRUST} strokeWidth="3" strokeLinecap="round" /></g>
    </>
  ),
  breakfast: (s) => (
    <>
      <rect x="66" y="-10" width="228" height="178" rx="14" fill={s.sun} opacity=".45" /><circle cx="236" cy="66" r="34" fill={s.sun} /><path d="M180-10v178M66 84h228" stroke={CREAM} strokeWidth="8" />
      <rect x="58" y="160" width="244" height="12" rx="6" fill={CREAM} />{table(s, 212)}
      {steam(128, 118, 1.05, s.front)}{steam(158, 110, 1.05, s.front)}
      <ellipse cx="146" cy="254" rx="92" ry="18" fill={DARK} opacity=".25" /><ellipse cx="144" cy="246" rx="88" ry="17" fill={CREAM} /><ellipse cx="144" cy="243" rx="54" ry="9" fill={s.low} />
      <path d="M204 160c34-8 42 46-10 48" fill="none" stroke={CREAM} strokeWidth="12" /><path d="M82 142h126c2 56-22 98-63 98s-65-42-63-98z" fill={CREAM} /><path d="M92 158c2 34 14 58 32 68" stroke={CORAL} strokeWidth="6" strokeLinecap="round" fill="none" opacity=".5" />
      <ellipse cx="145" cy="142" rx="63" ry="14" fill="#fff" /><ellipse cx="145" cy="143" rx="54" ry="10" fill={BARK} /><path d="M145 151c-14-5-20-8-20-11 0-5 14-6 20-1 6-5 20-4 20 1 0 3-6 6-20 11z" fill={CREAM} />
      <g transform="translate(262 236)"><ellipse cy="14" rx="58" ry="9" fill={DARK} opacity=".25" />{[[-42, 6, -62, 12, 9], [42, 6, 62, 12, 9], [-27, -8, -40, 20, 13], [27, -8, 40, 20, 13], [0, -14, 0, 21, 17]].map(([x, y, r, a, b], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx={b} ry={a} fill={i % 2 ? "#C9743F" : "#D98A4E"} /><path d={`M${-b * 0.4} ${-a * 0.6}c-4 8-4 16 0 ${a}`} stroke={AMBER} strokeWidth="4" strokeLinecap="round" fill="none" /></g>)}</g>
    </>
  ),
  museum: (s) => (
    <>
      <circle cx="286" cy="66" r="30" fill={s.sun} /><path d="M20 82c14-16 34-10 38 0 20-6 30 10 22 18H18c-10-4-8-16 2-18z" fill={s.sun} opacity=".7" />{hills(s)}{tree(28, 250, 0.8, s)}{tree(334, 250, 0.8, s)}
      <path d="M0 246h360v54H0z" fill={s.front} />
      <path d="M180 62 296 124H64z" fill={CREAM} /><path d="M180 80 256 118H104z" fill={CORAL} />{heart(180, 103, 0.75, DARK)}
      <rect x="66" y="122" width="228" height="15" rx="2" fill={CREAM} /><path d="M78 137h204v88H78z" fill={WINE} />
      <path d="M160 225v-48a20 20 0 0 1 40 0v48z" fill={DARK} /><path d="M166 225v-46a14 14 0 0 1 28 0v46z" fill={AMBER} />
      {[84, 122, 214, 252].map((x) => <g key={x}><rect x={x} y="140" width="24" height="84" fill={CREAM} /><path d={`M${x + 8} 146v72M${x + 16} 146v72`} stroke={s.low} strokeWidth="3" /><rect x={x - 4} y="136" width="32" height="8" rx="2" fill="#fff" /><rect x={x - 4} y="219" width="32" height="8" rx="2" fill="#fff" /></g>)}
      <path d="M66 226h228v12H66zM52 238h256v13H52zM36 251h288v15H36z" fill={CREAM} /><path d="M66 236h228v3H66zM52 249h256v3H52zM36 263h288v4H36z" fill={s.far} opacity=".6" />
    </>
  ),
  street: (s) => (
    <>
      <path d="M0 58c90 40 270 40 360 0" fill="none" stroke={s.front} strokeWidth="3" />{[34, 82, 132, 180, 228, 278, 326].map((x, i) => <g key={x}><circle cx={x} cy={[78, 88, 94, 97, 94, 88, 78][i]} r="16" fill={AMBER} opacity=".35" /><circle cx={x} cy={[78, 88, 94, 97, 94, 88, 78][i]} r="8" fill={AMBER} /></g>)}
      <path d="M0 246h360v54H0z" fill={s.front} /><path d="M66 144h12v112H66zM282 144h12v112h-12z" {...wood} /><path d="M78 160h204v40H78z" fill={s.front} opacity=".45" />
      {times(6, (i) => <path d={`M${84 + i * 32} 112h32L${57 + (i + 1) * 41} 160a20.500 15 0 0 1-41 0z`} fill={i % 2 ? CREAM : CORAL} />)}
      <path d="M78 104h204v13H78z" fill={WINE} />
      <path d="M52 204h256v60H52z" fill={CRUST} /><path d="M52 204h256v9H52zM52 232h256v5H52zM136 212v52M222 212v52" fill={BARK} stroke={BARK} strokeWidth="4" />
      {[[70, WINE], [92, "#C9574A"], [114, WINE], [81, "#C9574A"], [104, WINE], [156, AMBER], [179, "#F2A24A"], [202, AMBER], [167, "#F2A24A"], [191, AMBER], [244, CREAM], [267, "#FBD9A5"], [290, CREAM], [255, "#FBD9A5"], [279, CREAM]].map(([x, c], i) => <circle key={i} cx={x} cy={i % 5 > 2 ? 182 : 198} r="12.500" fill={c as string} />)}
    </>
  ),
  dinner: () => (
    <>
      <path d="M0 0h360v300H0z" fill="#6B221C" /><rect x="76" y="-20" width="208" height="222" rx="12" fill={NIGHT.near} />{[[104, 40, 3], [140, 24, 2.500], [226, 30, 3], [258, 66, 2.500], [116, 92, 2.500], [250, 112, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={CREAM} />)}<path d="M196 36a24 24 0 1 0 14 40 28 28 0 0 1-14-40z" fill={CREAM} />
      <path d="M0 0h92c4 80-14 140-54 182L0 196zM360 0h-92c-4 80 14 140 54 182l38 14z" fill="#D9705C" /><path d="M30 0c2 70-6 120-20 160M62 0c2 64-8 120-32 162M330 0c-2 70 6 120 20 160M298 0c-2 64 8 120 32 162" stroke={WINE} strokeWidth="6" fill="none" opacity=".5" />
      <circle cx="180" cy="186" r="84" fill={AMBER} opacity=".22" /><circle cx="180" cy="186" r="50" fill={AMBER} opacity=".3" />
      <path d="M0 232c100-16 260-16 360 0v68H0z" fill={WINE} /><path d="M0 232c100-16 260-16 360 0v12c-100-16-260-16-360 0z" fill={CREAM} opacity=".8" />
      <ellipse cx="180" cy="262" rx="52" ry="12" fill={CREAM} /><path d="M146 208h68l-7 48a8 8 0 0 1-8 6h-38a8 8 0 0 1-8-6z" fill={CREAM} opacity=".55" /><path d="M152 232h56l-4 24h-48z" fill={CREAM} /><path d="M180 178c14 20 17 28 17 35a17 17 0 0 1-34 0c0-7 3-15 17-35z" fill={AMBER} /><path d="M180 198c8 11 9 14 9 18a9 9 0 0 1-18 0c0-4 1-7 9-18z" fill="#fff" />
      {glass(106, 270, 1.45, -5)}{glass(254, 270, 1.45, 5)}
    </>
  ),
  stars: () => (
    <>
      <path d="M-20 160C80 60 200 30 380-10v90C240 90 120 130-20 230z" fill={CORAL} opacity=".16" />
      {[[40, 40, 3], [84, 92, 2], [120, 34, 3.500], [152, 78, 2], [196, 26, 3], [226, 92, 3], [262, 128, 2], [318, 110, 3], [334, 44, 2.500], [62, 138, 3], [22, 98, 2], [178, 118, 2.500], [104, 126, 2]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={CREAM} />)}
      <path d="M296 30a32 32 0 1 0 22 54 38 38 0 0 1-22-54z" fill={CREAM} /><path d="M222 40l-66 34" stroke={CREAM} strokeWidth="4" strokeLinecap="round" opacity=".8" /><circle cx="222" cy="40" r="5" fill="#fff" />
      <path d="M0 214c70-34 130-20 190-6s110-16 170-12v104H0z" fill={NIGHT.near} />{pine(40, 246, 1.3, NIGHT.front)}{pine(82, 240, 0.9, NIGHT.front)}{pine(318, 244, 1.35, NIGHT.front)}{pine(278, 236, 0.85, NIGHT.front)}
      <ellipse cx="180" cy="248" rx="140" ry="30" fill={AMBER} opacity=".18" />{ground(NIGHT.front, 256)}
      <path d="M180 146 272 256H88z" fill={CORAL} /><path d="M180 146 210 256h62z" fill={WINE} /><path d="M176 158 206 256h-66z" fill={AMBER} /><g transform="translate(172 256) scale(.55)">{couple(0, 0, 1, BARK)}</g><path d="M180 146l-7-10M180 146l7-10" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  bike: (s) => (
    <>
      <circle cx="258" cy="76" r="38" fill={s.sun} />{hills(s)}{tree(40, 236, 0.95, s)}{ground(s.near, 238)}
      <path d="M0 268c110-16 250-16 360 0" stroke={s.low} strokeWidth="9" fill="none" opacity=".5" />
      <g fill="none" stroke={DARK}><circle cx="112" cy="212" r="42" strokeWidth="8" /><circle cx="250" cy="212" r="42" strokeWidth="8" /><g strokeWidth="2" opacity=".6">{times(8, (i) => <><path transform={`rotate(${i * 22.500} 112 212)`} d="M112 172v80" /><path transform={`rotate(${i * 22.500} 250 212)`} d="M250 172v80" /></>)}</g></g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M112 212 148 148h82L176 214h-64M148 148l28 66M250 212 226 122" stroke={CREAM} strokeWidth="9" /><path d="M148 148l-5-18" stroke={DARK} strokeWidth="7" /><path d="M226 122c14-10 24-6 26 4" stroke={DARK} strokeWidth="8" /></g>
      <path d="M122 124h42c4 0 4 10-4 11h-24c-10 0-18-4-14-11z" fill={WINE} /><circle cx="176" cy="214" r="12" fill={DARK} /><path d="M176 214l12 20h12" stroke={DARK} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M238 136h52l-6 32a5 5 0 0 1-5 4h-30a5 5 0 0 1-5-4z" fill={CRUST} /><path d="M241 150h46" stroke={BARK} strokeWidth="4" />{blossom(248, 126, 1.25, CORAL)}{blossom(268, 118, 1.35, CREAM)}{blossom(286, 129, 1.15, WINE)}
    </>
  ),
  cinema: () => (
    <>
      <path d="M330-6 40 96v150z" fill={CREAM} opacity=".14" /><rect x="60" y="18" width="240" height="126" rx="8" fill={CREAM} opacity=".92" /><rect x="70" y="28" width="220" height="106" rx="4" fill={CORAL} /><circle cx="180" cy="104" r="34" fill={AMBER} /><path d="M70 104c40-20 70-10 110 4s80-10 110-8v34H70z" fill={WINE} />
      <g fill={NIGHT.front}>{times(6, (i) => <path d={`M${-14 + i * 68} 300v-46a26 26 0 0 1 52 0v46z`} />)}</g>
      {[[132, 156, 19], [160, 142, 21], [190, 138, 22], [218, 148, 20], [238, 164, 17], [146, 170, 18], [176, 162, 20], [206, 166, 19], [122, 174, 14], [230, 178, 15]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill={i % 3 ? CREAM : "#FFE2AE"} /><path d={`M${x - r * 0.4} ${y}q${r * 0.4} ${r * 0.5} ${r * 0.8}-2`} stroke={AMBER} strokeWidth="4" strokeLinecap="round" fill="none" /></g>)}
      <path d="M112 176h136l-16 118H128z" fill={CREAM} />{times(4, (i) => <path d={`M${112 + i * 38.900} 176h19.400L${142.900 + i * 29.700} 294h-14.900z`} fill="#C9574A" />)}
      <path d="M106 170h148v13H106z" fill={WINE} /><g transform="rotate(14 286 232)"><path d="M250 210h72v12a9 9 0 0 0 0 18v12h-72v-12a9 9 0 0 0 0-18z" fill={AMBER} /><path d="M300 214v34" stroke={BARK} strokeWidth="3" strokeDasharray="4 5" />{heart(276, 230, 0.85, WINE)}</g>
    </>
  ),
  city: (s) => (
    <>
      <path d="M16 96c14-16 34-10 38 0 20-6 30 10 22 18H14c-10-4-8-16 2-18zM292 62c12-14 30-8 34 0 18-4 24 10 18 16h-54c-8-4-6-14 2-16z" fill={s.sun} opacity=".75" />
      <path d="M0 210v-50h30v-26h34v40h26v-60h34v44h34v-30h44v36h26v-54h36v40h30v-26h34v36h32v50z" fill={s.far} />
      <path d="M0 300v-76h40v-22h38v30h40v-46h36v34h52v-24h40v38h34v-52h38v40h42v78z" fill={s.near} /><g fill={AMBER}>{[[50, 214], [62, 214], [128, 200], [140, 200], [128, 216], [214, 214], [230, 214], [290, 194], [304, 194], [290, 210], [304, 210], [20, 238], [334, 236]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="7" height="9" rx="1" />)}</g>{ground(s.front, 268)}
      <path d="M150 158l16 34M210 158l-16 34" stroke={DARK} strokeWidth="3" /><path d="M180 20c50 0 76 34 76 68 0 38-34 58-46 76h-60c-12-18-46-38-46-76 0-34 26-68 76-68z" fill={CORAL} /><path d="M180 20c22 0 36 34 36 68 0 38-14 58-20 76h-32c-6-18-20-38-20-76 0-34 14-68 36-68z" fill={CREAM} /><path d="M180 20c8 0 12 34 12 68 0 38-4 58-6 76h-12c-2-18-6-38-6-76 0-34 4-68 12-68z" fill={WINE} />
      <path d="M126 48c-10 12-12 28-8 42" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" fill="none" /><rect x="150" y="160" width="60" height="7" rx="3.500" fill={DARK} /><path d="M160 192h40l-4 26a5 5 0 0 1-5 4h-22a5 5 0 0 1-5-4z" fill={CRUST} /><path d="M162 203h36" stroke={BARK} strokeWidth="4" />
    </>
  ),
  park: (s) => (
    <>
      <circle cx="250" cy="82" r="40" fill={s.sun} />{hills(s)}{tree(310, 232, 0.8, s, s.near)}{ground(s.near, 228)}
      <path d="M208 224c-40 14-60 22-40 36s-30 30-90 40h210c10-22-22-32-44-44s-20-22 2-32z" fill={s.low} opacity=".75" />
      {tree(84, 250, 1.75, s, s.front)}
      <g transform="translate(0 6)"><path d="M262 238V130" stroke={DARK} strokeWidth="7" strokeLinecap="round" /><circle cx="262" cy="112" r="34" fill={AMBER} opacity=".35" /><circle cx="262" cy="112" r="17" fill={AMBER} /><path d="M246 96h32l-6-11h-20zM250 130h24" stroke={DARK} strokeWidth="5" strokeLinecap="round" fill={DARK} /></g>
      <g stroke={DARK} strokeWidth="7" strokeLinecap="round"><path d="M140 262v-46M228 262v-46" /></g><g fill={CREAM}><rect x="128" y="196" width="112" height="11" rx="5" /><rect x="128" y="212" width="112" height="11" rx="5" /><rect x="122" y="232" width="124" height="12" rx="6" /></g>{heart(184, 178, 1.25, CORAL)}
      <path d="M150 58c8-8 14-8 18 0 4-8 10-8 18 0" fill="none" stroke={s.front} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  noodles: (s) => (
    <>
      <circle cx="180" cy="122" r="96" fill={s.sun} opacity=".5" />{table(s, 236)}{steam(138, 104, 1.1, s.front)}{steam(178, 92, 1.1, s.front)}
      <g stroke={DARK} strokeWidth="8" strokeLinecap="round"><path d="M206 154 296 44M220 160 318 60" /></g>
      <ellipse cx="180" cy="160" rx="106" ry="26" fill={WINE} /><ellipse cx="180" cy="162" rx="96" ry="20" fill="#D98A4E" />
      <g fill="none" stroke={AMBER} strokeWidth="6" strokeLinecap="round"><path d="M96 162c20-18 38 14 58-2s34 14 52 0 36 12 56-2" /><path d="M108 172c20-14 34 10 54-2s36 10 54-2 24 6 36 0" /><path d="M200 158c6-14 10-20 16-26M210 162c6-14 12-22 20-30" /></g>
      <ellipse cx="132" cy="154" rx="27" ry="16" fill="#fff" /><ellipse cx="132" cy="153" rx="13" ry="8.500" fill="#F2A24A" /><path d="M160 146h34v-30a5 5 0 0 0-5-5h-24a5 5 0 0 0-5 5z" fill={DARK} opacity=".85" /><circle cx="240" cy="160" r="12" fill={CREAM} /><path d="M234 160a6 6 0 1 1 6 6" stroke={CORAL} strokeWidth="3.500" fill="none" strokeLinecap="round" />
      <path d="M74 160c4 58 44 92 74 96h64c30-4 70-38 74-96-20 32-192 32-212 0z" fill={CORAL} /><path d="M80 186c40 22 160 22 200 0" stroke={CREAM} strokeWidth="7" fill="none" /><path d="M94 210c40 20 132 20 172 0" stroke={WINE} strokeWidth="5" fill="none" opacity=".7" /><rect x="142" y="252" width="76" height="13" rx="4" fill={WINE} />
    </>
  ),
  road: (s) => (
    <>
      <circle cx="180" cy="116" r="46" fill={s.sun} /><path d="m0 190 74-76 50 46 32-30 60 60zM150 196l70-64 34 30 44-50 62 72v20z" fill={s.far} /><path d="M0 186h360v114H0z" fill={s.near} />
      <path d="M168 186h24l128 114H40z" fill={s.front} /><path d="M180 192v10M180 212v14" stroke={AMBER} strokeWidth="4" strokeLinecap="round" />{pine(54, 232, 0.9, s.front)}{pine(312, 232, 0.9, s.front)}{pine(22, 262, 1.2, s.front)}{pine(344, 262, 1.2, s.front)}
      <ellipse cx="180" cy="280" rx="94" ry="11" fill={DARK} opacity=".45" /><rect x="112" y="246" width="26" height="36" rx="8" fill={DARK} /><rect x="222" y="246" width="26" height="36" rx="8" fill={DARK} />
      <rect x="136" y="118" width="50" height="32" rx="6" {...wood} /><path d="M148 118v32M174 118v32" stroke={AMBER} strokeWidth="4" /><rect x="190" y="126" width="38" height="24" rx="6" fill={WINE} /><rect x="144" y="100" width="70" height="17" rx="8.500" fill={AMBER} /><path d="M160 100v17M198 100v17" stroke={CORAL} strokeWidth="4" /><rect x="126" y="150" width="108" height="6" rx="3" fill={DARK} />
      <path d="M116 212c4-38 14-56 34-56h60c20 0 30 18 34 56z" fill={CORAL} /><path d="M132 204c2-24 8-36 22-36h52c14 0 20 12 22 36z" fill="#FFE3D3" /><path d="M142 200c2-16 6-24 16-24h12l-10 24z" fill="#fff" opacity=".8" />
      <rect x="98" y="206" width="164" height="54" rx="20" fill={CORAL} /><circle cx="122" cy="230" r="11" fill={WINE} /><circle cx="238" cy="230" r="11" fill={WINE} /><circle cx="122" cy="230" r="5" fill={AMBER} /><circle cx="238" cy="230" r="5" fill={AMBER} /><rect x="156" y="222" width="48" height="20" rx="4" fill={CREAM} />{heart(180, 231, 0.6, WINE)}<rect x="92" y="252" width="176" height="11" rx="5.500" fill={CREAM} />
    </>
  ),
  mountain: (s) => (
    <>
      <circle cx="262" cy="72" r="34" fill={s.sun} /><path d="M20 74c14-16 34-10 38 0 20-6 30 10 22 18H18c-10-4-8-16 2-18z" fill={s.sun} opacity=".7" />
      <path d="m-10 206 90-94 64 60 40-34 64 68zM190 206l84-76 96 76z" fill={s.far} /><path d="M66 206 170 62l112 144z" fill={s.near} /><path d="M170 62 282 206h-86l-10-44 14-30-26-26z" fill={s.front} opacity=".55" /><path d="M170 62l40 52-14 12-14-12-14 16-16-14-16 10z" fill={CREAM} /><path d="m80 112 22 22-10 6-11-8-12 8-8-8zM274 130l24 20-12 6-12-8-12 8-8-8z" fill={CREAM} />
      <path d="M0 204h360v96H0z" fill={s.low} /><path d="M66 206h216l-84 66-28 14z" fill={s.near} opacity=".45" /><path d="M96 224h70M206 232h84M120 248h60M40 240h36" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
      {pine(38, 228, 1.1, s.front)}{pine(74, 220, 0.75, s.front)}{pine(326, 230, 1.15, s.front)}{pine(292, 220, 0.75, s.front)}<path d="M0 226c30-8 60-10 96-4-20 12-60 16-96 16zM360 228c-34-10-66-10-100-4 24 12 62 16 100 16z" fill={s.front} />
      <path d="M144 262h84c-4 16-14 22-26 22h-32c-12 0-22-6-26-22z" fill={WINE} /><path d="M144 262h84" stroke={CREAM} strokeWidth="5" strokeLinecap="round" /><g transform="translate(184 264) scale(.52)">{couple(0, 0, 1, DARK)}</g>
    </>
  ),
  games: (s) => (
    <>
      <path d="M180-20v46" stroke={DARK} strokeWidth="5" /><path d="M132 60a48 40 0 0 1 96 0z" fill={DARK} /><path d="M132 60h96l82 140H50z" fill={AMBER} opacity=".3" /><circle cx="180" cy="62" r="13" fill={AMBER} />{table(s, 190)}<ellipse cx="180" cy="240" rx="150" ry="34" fill={AMBER} opacity=".22" />
      {[[-26, 118, 178, CREAM], [-4, 158, 164, "#fff"], [18, 200, 172, CREAM]].map(([r, x, y, c], i) => <g key={i} transform={`rotate(${r} ${x} ${y})`}><rect x={Number(x) - 38} y={Number(y) - 54} width="76" height="108" rx="10" fill={c as string} stroke={DARK} strokeOpacity=".2" strokeWidth="2" />{i === 0 ? <><rect x={Number(x) - 30} y={Number(y) - 46} width="60" height="92" rx="6" fill={CORAL} />{heart(Number(x), Number(y), 1.1, CREAM)}</> : <>{heart(Number(x), Number(y), i === 2 ? 1.9 : 1.6, i === 2 ? "#C9574A" : DARK)}{heart(Number(x) - 25, Number(y) - 40, 0.55, i === 2 ? "#C9574A" : DARK)}{heart(Number(x) + 25, Number(y) + 40, 0.55, i === 2 ? "#C9574A" : DARK)}</>}</g>)}
      <g transform="rotate(-10 264 238)"><rect x="236" y="210" width="56" height="56" rx="12" fill={WINE} /><g fill={CREAM}><circle cx="250" cy="224" r="5" /><circle cx="278" cy="224" r="5" /><circle cx="264" cy="238" r="5" /><circle cx="250" cy="252" r="5" /><circle cx="278" cy="252" r="5" /></g></g><g transform="rotate(16 104 256)"><rect x="82" y="234" width="44" height="44" rx="10" fill={CREAM} /><g fill={DARK}><circle cx="94" cy="246" r="4.500" /><circle cx="114" cy="266" r="4.500" /><circle cx="104" cy="256" r="4.500" /></g></g>
    </>
  ),
  music: () => (
    <>
      <g opacity=".3"><path d="M50-10-20 220h110z" fill={CORAL} /><path d="M310-10l70 230H270z" fill={CORAL} /><path d="M180-20 90 230h180z" fill={AMBER} /></g><circle cx="180" cy="110" r="84" fill={AMBER} opacity=".22" />
      <g fill={NIGHT.front}><rect x="-6" y="-6" width="372" height="18" /><path d="M38 8h26l5 20H33zM167 8h26l5 20h-36zM296 8h26l5 20h-36z" /></g><g fill={CREAM}><ellipse cx="51" cy="28" rx="17" ry="5" /><ellipse cx="180" cy="28" rx="17" ry="5" /><ellipse cx="309" cy="28" rx="17" ry="5" /></g>
      <g transform="rotate(32 180 130)"><path d="M156 138h48l-13 92a8 8 0 0 1-8 7h-6a8 8 0 0 1-8-7z" fill={DARK} /><path d="M160 142l4 34" stroke={CORAL} strokeWidth="4" strokeLinecap="round" transform="translate(9 4)" /><rect x="148" y="126" width="64" height="16" rx="7" fill={CORAL} /><circle cx="180" cy="94" r="40" fill={CREAM} /><path d="M142 82c24 12 52 12 76 0M141 100c26 12 52 12 78 0M160 60c-10 22-10 46 0 68M180 54v80M200 60c10 22 10 46 0 68" stroke={BARK} strokeWidth="3.500" fill="none" opacity=".5" /></g>
      <g fill={CREAM}><path d="M84 84v44a13 10 0 1 1-7-9V74l40-8v44a13 10 0 1 1-7-9V79z" /><path d="M276 118v34a11 8.500 0 1 1-6-7.500v-40l22 9v8z" /></g>
      <g fill={NIGHT.front}>{[20, 74, 126, 232, 286, 338].map((x, i) => <g key={x}><circle cx={x} cy={i % 2 ? 252 : 244} r="19" /><path d={`M${x - 32} 306c0-34 14-44 32-44s32 10 32 44z`} /></g>)}<path d="M96 270 90 200c0-8 12-8 13 0l9 66zM256 266l8-62c1-8 13-7 13 1l-7 65zM42 260l4-56c0-8 12-8 12 0l2 58zM306 262l2-56c0-8 12-8 12 0l4 56z" /></g>
    </>
  ),
  dessert: (s) => (
    <>
      <circle cx="180" cy="126" r="104" fill={s.sun} opacity=".45" />{table(s, 240)}<g transform="rotate(24 246 92)"><rect x="236" y="34" width="20" height="104" rx="5" fill={CRUST} /><path d="M236 54h20M236 72h20M236 90h20M246 36v98" stroke={AMBER} strokeWidth="3" /></g>
      <circle cx="136" cy="126" r="40" fill={CREAM} /><circle cx="224" cy="126" r="40" fill={CRUST} /><circle cx="180" cy="98" r="44" fill={CORAL} /><path d="M112 118c4-12 12-20 22-22M160 74c6-8 14-12 22-12" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".7" />
      <path d="M140 84c10-34 70-34 80 0 6 22-8 20-10 10-3 26-18 22-20 6-4 22-20 18-22 0-4 16-32 14-28-16z" fill={BARK} /><circle cx="180" cy="48" r="16" fill={WINE} /><circle cx="175" cy="43" r="4.500" fill={CORAL} /><path d="M180 34c2-14 10-20 20-20" stroke={DARK} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M88 142h184c2 46-32 78-80 82v26h28a8 8 0 0 1 0 16h-80a8 8 0 0 1 0-16h28v-26c-48-4-82-36-80-82z" fill={CREAM} opacity=".92" /><path d="M96 160c40 14 128 14 168 0-3 14-9 25-18 34-38 12-94 12-132 0-9-9-15-20-18-34z" fill={CORAL} opacity=".55" /><path d="M106 156c4 22 14 36 30 46" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" /><rect x="80" y="134" width="200" height="14" rx="7" fill={CREAM} />
    </>
  ),
  waterfall: (s) => (
    <>
      <circle cx="104" cy="62" r="32" fill={s.sun} />{pine(20, 116, 1, s.front)}{pine(58, 112, 0.8, s.front)}{pine(338, 100, 1.1, s.front)}{pine(296, 96, 0.9, s.front)}{pine(262, 94, 0.65, s.front)}
      <path d="M0 108c50-14 100-12 152-8v162H0zM360 90c-46-12-90-8-134 8v164h134z" fill={s.near} /><path d="M0 108c50-14 100-12 152-8l-6 20c-50-6-98-6-146 8zM360 90c-46-12-90-8-134 8l8 20c40-12 82-16 126-6z" fill={s.far} />
      <path d="M36 148l22 54-14 44M320 134l-22 56 14 50" stroke={s.front} strokeWidth="6" fill="none" opacity=".45" strokeLinecap="round" />
      {/* Desce em dois degraus, abrindo para os lados. */}
      <path d="M150 98c24-6 52-6 78 0l8 70H140z" fill={s.sun} /><path d="M140 164c40-10 90-8 132 4l28 82H72l34-70c10-8 22-12 34-16z" fill={s.sun} />
      <path d="M170 106l-6 48M196 104v50M216 110l6 42M130 184l-18 50M160 176l-12 62M192 174v64M226 178l12 58M256 184l20 48" stroke={s.low} strokeWidth="8" strokeLinecap="round" /><path d="M183 112v30M146 190l-12 40M210 182l6 40" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <path d="M92 178c8-20 48-22 54-4 2 10-58 14-54 4zM224 176c6-20 50-18 58 4 2 10-60 8-58-4z" fill={s.front} />
      <path d="M0 242h360v58H0z" fill={s.low} /><path d="M52 248c20-14 60-16 90-12s80 2 110-2 50 4 62 14c-60 12-200 12-262 0z" fill="#fff" opacity=".9" /><path d="M96 274h76M196 284h84M54 290h44" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      <path d="M8 268c6-28 56-32 70 0 4 10-74 12-70 0zM282 272c6-34 66-36 78 0 4 12-82 12-78 0z" fill={s.front} />
    </>
  ),
  pizza: (s) => (
    <>
      <path d="M0 0h360v300H0z" fill={s.far} /><path d="M0 72h360M0 152h360M0 232h360" stroke={s.near} strokeWidth="4" opacity=".6" />
      <circle cx="180" cy="158" r="132" fill={BARK} /><circle cx="180" cy="150" r="130" fill={CRUST} /><circle cx="180" cy="150" r="112" fill="#D98A4E" /><circle cx="180" cy="150" r="100" fill={AMBER} />
      {[[128, 104, 18], [190, 86, 17], [118, 168, 19], [168, 214, 18], [232, 206, 17], [172, 148, 18]].map(([x, y, r]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={r} fill={WINE} /><circle cx={x - 5} cy={y - 5} r={r / 3} fill={CORAL} opacity=".8" /></g>)}
      <g fill={CREAM}><circle cx="150" cy="126" r="9" /><circle cx="142" cy="196" r="10" /><circle cx="204" cy="184" r="9" /><circle cx="96" cy="136" r="7" /></g><g stroke={CRUST} strokeWidth="4" opacity=".7"><path d="M180 150 80 150M180 150 110 220M180 150v100M180 150 110 80M180 150V50M180 150l70 70" /></g>
      <path d="M180 150 272 58a130 130 0 0 1 38 92z" fill={s.far} /><g transform="translate(18 -10)"><path d="M180 150 272 58a130 130 0 0 1 38 92z" fill={CRUST} /><path d="M180 150 254 76a104 104 0 0 1 30 74z" fill={AMBER} /><circle cx="252" cy="118" r="16" fill={WINE} /><circle cx="247" cy="113" r="5" fill={CORAL} /><circle cx="222" cy="136" r="7" fill={CREAM} /></g>
    </>
  ),
  beach: (s) => (
    <>
      <circle cx="96" cy="92" r="38" fill={s.sun} /><path d="M0 146h360v90H0z" fill={s.near} /><path d="M30 160h120M60 174h74M220 164h110M250 180h60" stroke={s.sun} strokeWidth="5" strokeLinecap="round" opacity=".6" />
      <path d="M0 206c60-14 90 12 150 0s110-14 210 2v92H0z" fill="#fff" opacity=".8" /><path d="M0 218c60-14 90 12 150 0s110-14 210 2v80H0z" fill="#FBD9A5" />
      <path d="M200 268 176 92" stroke={CREAM} strokeWidth="8" strokeLinecap="round" /><g transform="rotate(-8 178 96)"><path d="M70 122a108 86 0 0 1 216 0z" fill={CORAL} /><path d="M112 122c2-44 26-80 66-86 40 6 64 42 66 86z" fill={CREAM} /><path d="M154 122c0-44 8-80 24-86 16 6 24 42 24 86z" fill={WINE} /><path d="M70 122a21 13 0 0 1 42 0 21 13 0 0 1 42 0 24 13 0 0 1 48 0 21 13 0 0 1 42 0 21 13 0 0 1 42 0" fill={DARK} opacity=".18" /><circle cx="178" cy="34" r="6" fill={DARK} /></g>
      <path d="M94 256l116-8 26 22-122 12z" fill={WINE} /><path d="M112 262l110-9M108 270l122-10" stroke={CREAM} strokeWidth="4" opacity=".8" /><g><circle cx="270" cy="252" r="22" fill={CREAM} /><path d="M270 230c-10 12-10 32 0 44 10-12 10-32 0-44zM249 246c12 6 30 6 42 0" fill={CORAL} stroke={CORAL} strokeWidth="3" /></g>
      <g transform="translate(76 262) scale(.9)">{times(5, (i) => <ellipse cy="-11" rx="5" ry="12" fill={CORAL} transform={`rotate(${i * 72})`} />)}</g>
    </>
  ),
} satisfies Record<string, Art>;
type ArtKey = keyof typeof ART;

/** As ideias prontas têm cada uma a sua cena. */
const BY_IDEA: Record<string, ArtKey> = {
  picnic: "picnic", sunset: "sunset", cook: "cook", breakfast: "breakfast", museum: "museum", street: "street", blind: "dinner", firstdate: "park", stars: "stars", bike: "bike", cinema: "cinema", tourist: "city",
  newkitchen: "noodles", roadtrip: "road", gamenight: "games", music: "music", dessert: "dessert", hike: "waterfall",
};
/** Um lugar sem foto ganha a cena que combina com o nome dele. */
const BY_NAME: [ArtKey, PlaceKind[], RegExp][] = [
  ["picnic", ["eat", "visit", "trip"], /piquenique|picnic/],   ["pizza", ["eat"], /pizz/], ["noodles", ["eat"], /japon|japan|sushi|temak|ramen|lamen|chines|corean|korean|tailand|thai|oriental|yakisoba/], ["dessert", ["eat"], /sorvet|gelat|\bacai|doceria|confeit|sobremesa|ice cream|dessert/],
  ["breakfast", ["eat"], /\bcafe|cafeteria|padaria|brunch|coffee|bakery|breakfast/], ["street", ["eat", "visit"], /\bfeira|mercad|market|\bfair\b/], ["cinema", ["visit"], /\bcine|movie/], ["music", ["visit", "eat"], /\bshow|festival|concert|musica|karaok/],
  ["museum", ["visit"], /museu|galeria|gallery|teatro|theat|exposic|pinacoteca|palacio|centro cultural|biblioteca|castelo/], ["beach", ["visit", "trip"], /praia|beach|\bilha|island|litoral|\bmar\b/], ["waterfall", ["visit", "trip"], /cachoeira|waterfall|trilha|\btrail|\bhik/],
  ["sunset", ["visit", "trip"], /mirante|por do sol|sunset|lookout|viewpoint/], ["stars", ["visit", "trip"], /camping|acamp|estrela|\bstars/], ["bike", ["visit"], /bicicleta|ciclovia|\bbike/], ["park", ["visit"], /parque|jardim|\bpraca|bosque|\bpark|garden|\bhorto/], ["city", ["visit", "trip"], /centro|bairro|downtown|city|cidade/],
];
const BY_KIND: Record<PlaceKind, ArtKey> = { eat: "dinner", visit: "park", trip: "mountain" };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const artOf = (kind: PlaceKind, seed: string, name?: string | null): ArtKey => {
  // Encontro marcado a partir de uma ideia guarda só o título dela.
  const idea = BY_IDEA[seed] ?? BY_IDEA[IDEAS.find((i) => i.title === name)?.key ?? ""];
  if (idea) return idea;
  const n = plain(name ?? "");
  return BY_NAME.find(([, kinds, re]) => kinds.includes(kind) && re.test(n))?.[0] ?? BY_KIND[kind];
};
const DARK_ROOM = new Set<ArtKey>(["stars", "cinema", "music"]);
export const drawArt = (key: ArtKey, seed: string) => {
  const tone = DARK_ROOM.has(key) ? NIGHT : TONES[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  return { tone, art: ART[key](tone) };
};
export const ART_KEYS = Object.keys(ART) as ArtKey[];

/* ---------- Datas ---------- */
const PINE = "#1F5A45", PINE_LIGHT = "#2F7A5E", SNOW = "#FFF7F0";
export type DateArtKey = "xmas" | "lovers" | "together" | "birthday" | "own";
const DATE_TONE: Record<DateArtKey, [string, string]> = { xmas: ["#4A1414", "#C9574A"], lovers: ["#FFB59A", "#FF8E78"], together: ["#8E2A2A", "#FF8E78"], birthday: ["#FFB59A", "#FFE3D3"], own: ["#FF8E78", "#FBD9A5"] };
const DATES: Record<DateArtKey, ReactNode> = {
  xmas: (
    <>
      <circle cx="150" cy="140" r="120" fill={AMBER} opacity=".22" />{[[34, 48, 5], [70, 108, 4], [46, 176, 5], [262, 60, 5], [236, 118, 4], [270, 168, 5], [104, 30, 4], [206, 28, 4]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={SNOW} opacity=".9" />)}
      <path d="M0 252c70-26 230-26 300 0v60H0z" fill={SNOW} /><rect x="136" y="232" width="28" height="36" rx="4" fill={BARK} />
      <path d="M150 128c28 40 54 72 86 102 5 5 2 12-6 12H70c-8 0-11-7-6-12 32-30 58-62 86-102z" fill={PINE} /><path d="M150 88c22 34 44 60 70 84 5 5 2 11-5 11H85c-7 0-10-6-5-11 26-24 48-50 70-84z" fill={PINE_LIGHT} /><path d="M150 46c16 30 32 52 52 70 5 5 2 11-4 11h-96c-6 0-9-6-4-11 20-18 36-40 52-70z" fill="#3B8F70" />
      <g fill="none" stroke={AMBER} strokeWidth="5" strokeLinecap="round"><path d="M112 118c26 14 52 12 74-8" /><path d="M94 172c34 18 78 16 112-10" /><path d="M78 228c44 14 102 12 142-14" /></g>
      {[[132, 104, CORAL], [170, 146, CORAL], [116, 156, CREAM], [146, 206, CORAL], [104, 212, AMBER], [192, 204, CREAM], [156, 90, CREAM]].map(([x, y, c]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="10" fill={c as string} /><circle cx={Number(x) - 3} cy={Number(y) - 3} r="3" fill="#fff" opacity=".8" /></g>)}
      <path d="M150 14l9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3z" fill={AMBER} />
      <g><rect x="196" y="230" width="54" height="44" rx="5" fill={CORAL} /><path d="M218 230h10v44h-10z" fill={CREAM} /><path d="M223 230c-20-20-28-2 0 0 28-2 20-20 0 0z" fill={CREAM} stroke={CREAM} strokeWidth="5" strokeLinejoin="round" /><rect x="58" y="240" width="42" height="34" rx="5" fill={WINE} /><path d="M58 253h42v8H58z" fill={AMBER} /></g>
    </>
  ),
  lovers: (
    <>
      {heart(64, 62, 1.3, CREAM)}{heart(238, 48, 1, WINE)}{heart(258, 98, 0.7, CREAM)}{heart(40, 116, 0.7, WINE)}
      <path d="M58 142 150 74l92 68v106a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z" fill={WINE} /><rect x="78" y="82" width="144" height="130" rx="8" fill="#fff" />{heart(150, 128, 2.9, "#E0533F")}
      <path d="M58 146l92 66 92-66v102a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z" fill={CREAM} /><path d="M62 256l72-56M238 256l-72-56" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  together: (
    <>
      <circle cx="150" cy="150" r="110" fill={AMBER} opacity=".25" />{heart(118, 146, 5.200, CREAM)}{heart(184, 162, 5.200, DARK)}{heart(184, 162, 4.400, "#FF9F8B")}<path d="M66 116c2-14 10-22 22-22" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" />
      {[[56, 48], [244, 62], [250, 238], [58, 238]].map(([x, y]) => <path key={x + y} d={`M${x} ${y - 13}l4 9 9 4-9 4-4 9-4-9-9-4 9-4z`} fill={CREAM} />)}
    </>
  ),
  birthday: (
    <>
      {[[40, 50, CORAL], [258, 54, WINE], [66, 100, AMBER], [240, 112, CORAL], [30, 150, WINE], [272, 160, AMBER]].map(([x, y, c], i) => <rect key={i} x={x} y={y} width="13" height="7" rx="2" fill={c as string} transform={`rotate(${i * 50} ${x} ${y})`} />)}
      <ellipse cx="150" cy="256" rx="116" ry="14" fill={WINE} /><rect x="52" y="170" width="196" height="84" rx="14" fill={CORAL} /><path d="M52 190v-6a14 14 0 0 1 14-14h168a14 14 0 0 1 14 14v6c0 18-24 18-24 2 0 22-26 22-26 0 0 16-24 16-24 0 0 24-26 24-26 0 0 16-24 16-24 0 0 22-26 22-26 0 0 16-46 18-46-2z" fill={CREAM} />
      <rect x="86" y="112" width="128" height="62" rx="12" fill={WINE} /><path d="M86 130v-6a12 12 0 0 1 12-12h104a12 12 0 0 1 12 12v6c0 15-20 15-20 2 0 18-22 18-22 0 0 13-22 13-22 0 0 18-22 18-22 0 0 13-42 13-42-2z" fill="#FFD9CC" />
      {[118, 150, 182].map((x, i) => <g key={x}><rect x={x - 5} y="76" width="10" height="38" rx="3" fill={i === 1 ? CORAL : CREAM} stroke={WINE} strokeOpacity=".25" /><circle cx={x} cy="60" r="17" fill={AMBER} opacity=".35" /><path d={`M${x} 42c9 13 9 17 9 21a9 9 0 0 1-18 0c0-4 0-8 9-21z`} fill="#F2A24A" /><path d={`M${x} 55c4 6 4 7 4 9a4 4 0 0 1-8 0c0-2 0-3 4-9z`} fill="#fff" /></g>)}{heart(150, 226, 1.4, DARK)}
    </>
  ),
  own: (
    <>
      <rect x="60" y="66" width="180" height="186" rx="22" fill={DARK} opacity=".18" transform="translate(0 9)" /><rect x="60" y="66" width="180" height="186" rx="22" fill={CREAM} /><path d="M60 114V88a22 22 0 0 1 22-22h136a22 22 0 0 1 22 22v26z" fill={WINE} /><g stroke={DARK} strokeWidth="11" strokeLinecap="round"><path d="M104 50v34M196 50v34" /></g>
      <path d="M150 128l16 33 36 5-26 26 6 36-32-17-32 17 6-36-26-26 36-5z" fill={CORAL} stroke={CORAL} strokeWidth="8" strokeLinejoin="round" />
    </>
  ),
};
export const DateArt = ({ art, className }: { art: DateArtKey; className?: string }) => (
  <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
    <rect width="300" height="300" fill={DATE_TONE[art][0]} /><circle cx="150" cy="300" r="260" fill={DATE_TONE[art][1]} opacity=".55" />{DATES[art]}
  </svg>
);
