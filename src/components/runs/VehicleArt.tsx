import { useId, type ReactNode } from "react";
import { PAINTS, shapeOf, type Shape } from "@/lib/vehicles";
import type { Vehicle } from "@/lib/runs";
import { cn } from "@/lib/utils";

const mix = (hex: string, to: number, part: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - part) + to * part).toString(16).padStart(2, "0")).join("")}`;
/** Preenchimentos de um desenho: pintura, sombra da pintura, plástico, metal, vidro e farol. */
type Fill = { p: string; s: string; dark: string; mid: string; metal: string; glass: string; lamp: string; line: string };
const RED = "#ff4b40", AMBER = "#ffa62b", STEEL = "#c3ccc8", TYRE = "#262c2a";

const line = (d: string, color: string, width: number, more: { dash?: string; opacity?: number } = {}) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap={more.dash ? "butt" : "round"} strokeLinejoin="round" strokeDasharray={more.dash} opacity={more.opacity} />;
const shine = (d: string, width = 2.6, opacity = 0.5) => line(d, "#fff", width, { opacity });
const turn = (n: number, x: number, y: number, draw: (a: number) => ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(i * 360) / n} ${x} ${y})`}>{draw(i)}</g>);

/** Roda: o pneu, o aro e o disco giram juntos. `wire`: aro de raios finos. */
const Wheel = ({ f, x, y, r, wire = false, disc = 0.42, tyre = 0.24 }: { f: Fill; x: number; y: number; r: number; wire?: boolean; disc?: number; tyre?: number }) => {
  const rim = r * (1 - tyre);
  return (
    <g className="ride-wheel">
      <circle cx={x} cy={y} r={r} fill={TYRE} />
      <circle cx={x} cy={y} r={r - 1.6} fill="none" stroke="#49524f" strokeWidth="2.4" strokeDasharray={`${(r * 0.17).toFixed(2)} ${(r * 0.115).toFixed(2)}`} />
      <circle cx={x} cy={y} r={rim} fill="#101412" stroke={f.metal} strokeWidth={r * 0.075} />
      {wire ? turn(18, x, y, (i) => <path d={`M${x} ${y}L${x + (i % 2 ? 3 : -3)} ${y - rim}`} stroke={STEEL} strokeWidth="1" />)
        : turn(5, x, y, () => <path d={`M${x - r * 0.1} ${y - r * 0.12}L${x - r * 0.05} ${y - rim * 0.62}L${x - r * 0.19} ${y - rim}M${x + r * 0.1} ${y - r * 0.12}L${x + r * 0.05} ${y - rim * 0.62}L${x + r * 0.19} ${y - rim}`} fill="none" stroke={f.metal} strokeWidth={r * 0.095} strokeLinejoin="round" />)}
      {disc > 0 && <><circle cx={x} cy={y} r={r * disc} fill="none" stroke="#8e9894" strokeWidth={r * 0.13} /><circle cx={x} cy={y} r={r * disc} fill="none" stroke="#4b5451" strokeWidth={r * 0.05} strokeDasharray="2 4.4" /></>}
      <circle cx={x} cy={y} r={r * 0.15} fill={f.metal} stroke="#4b5451" strokeWidth="1.4" />
    </g>
  );
};
const Spring = ({ d }: { d: string }) => <>{line(d, "#39423f", 5)}{line(d, RED, 9, { dash: "3 2.6" })}</>;
const Mirror = ({ from, to }: { from: [number, number]; to: [number, number] }) => <>{line(`M${from}L${to}`, "#2b3230", 3)}<path d={`M${to[0] - 13} ${to[1] - 1}c1-8 17-10 22-4c2 5-3 9-10 9c-7 0-12 0-12-5z`} fill="#39423f" stroke="#5a6561" strokeWidth="1" /></>;

/** Tudo de lado, andando para a direita, em 320 × 192. O chão fica em y = 182. */
const ART: Record<Shape, (f: Fill) => { wheels: ReactNode; body: ReactNode }> = {
  scooter: (f) => ({
    wheels: <><Wheel f={f} x={66} y={146} r={36} /><Wheel f={f} x={252} y={146} r={36} /></>,
    body: <>
      <path d="M24 88L6 114L13 119L38 100Z" fill={f.dark} /><path d="M4 113L15 121L12 126L1 118Z" fill={STEEL} />
      {line("M64 146L140 140", "#2b3230", 13)}
      <path d="M92 118C112 112 138 116 152 128L156 150C132 158 104 156 92 150C84 144 84 122 92 118Z" fill={f.mid} /><circle cx="120" cy="136" r="12" fill={f.metal} /><circle cx="120" cy="136" r="6.5" fill="#4b5451" />
      <path d="M26 128L108 146C116 149 115 162 106 162L36 153C20 150 16 130 26 128Z" fill={f.dark} /><path d="M34 133L92 145.500C97 148 96 156 91 156L42 150C31 148 28 134 34 133Z" fill={f.metal} />{line("M46 140L84 148", "#6f7a76", 2)}
      <path d="M150 88C166 106 184 112 208 100L216 138L174 138C170 116 162 102 150 88Z" fill={f.dark} />
      <path d="M14 80C32 70 62 74 92 78L152 87C164 96 172 108 180 126L186 140C186 147 182 149 174 149L144 149C134 130 120 114 96 106C66 98 32 100 14 80Z" fill={f.p} />
      <path d="M44 93C84 91 122 98 142 116C152 125 158 137 162 149L144 149C134 130 120 114 96 106C78 100 58 99 44 93Z" fill={f.s} />
      {line("M100 92C124 96 150 108 164 130", f.line, 1.500)}{shine("M30 80C64 77 110 83 150 91C158 98 164 106 169 116")}
      <path d="M142 148L222 148L213 161L156 161C148 160 143 154 142 148Z" fill={f.s} /><path d="M170 136L222 136L219 149L166 149Z" fill={f.dark} />{line("M178 141H214M176 145H212", "#6f7a76", 1.500)}
      {line("M20 74C26 62 42 58 56 63", f.metal, 5)}
      <path d="M42 77C46 61 74 58 100 65C106 67 110 71 118 71C138 69 154 74 163 83C168 90 161 96 151 93C116 86 76 84 42 77Z" fill={f.dark} />{line("M54 70C72 64 92 66 104 72M118 77C134 75 148 79 156 86", "#6f7a76", 1.300, { dash: "3 2" })}
      {line("M238 104L252 146", f.metal, 8)}{line("M247 130L252 146", "#39423f", 10)}<path d="M236 140L246 134L250 148L240 153Z" fill="#7d1f1b" />
      <path d="M216 138C216 112 238 98 262 101C282 104 294 118 296 136C284 119 270 113 254 114C238 115 228 124 224 140Z" fill={f.p} />{shine("M224 120C234 108 250 104 266 107", 2.200)}
      <path d="M196 62C202 46 220 42 233 51C246 62 256 82 268 94C278 101 290 104 297 117C282 107 262 108 248 119C236 130 230 150 216 162L202 162C212 142 214 114 206 92C201 80 197 72 196 62Z" fill={f.p} />
      <path d="M196 62C197 72 201 80 206 92C214 114 212 142 202 162L210 162C222 138 224 108 214 84C209 72 208 58 213 47C204 49 199 54 196 62Z" fill={f.dark} />
      <path d="M224 108C228 98 238 94 250 97C240 103 232 114 226 130C226 122 224 116 224 108Z" fill={f.s} />{line("M228 60C236 78 240 92 252 97", f.line, 1.500)}{shine("M221 52C232 58 236 74 246 88")}
      <path d="M238 58C250 70 260 86 271 97C258 98 246 92 241 80C238 73 237 65 238 58Z" fill={f.lamp} />{line("M243 72C248 83 256 90 264 94", "#fff", 2.400)}<path d="M233 86L243 91L239 95L232 92Z" fill={AMBER} />
      {line("M208 52L184 45", "#2b3230", 8)}{line("M206 46L190 40", STEEL, 2)}<Mirror from={[204, 47]} to={[195, 21]} />
      <path d="M208 50C204 34 198 20 188 9C210 12 230 30 236 55C226 46 216 46 208 50Z" fill={f.glass} />{shine("M202 18C212 24 221 34 226 45", 2, 0.7)}
      <path d="M12 79L34 74L36 84L20 88Z" fill={RED} />{line("M17 81L32 78", "#ffb3ab", 2)}
    </>,
  }),
  cub: (f) => ({
    wheels: <><Wheel f={f} x={68} y={146} r={36} /><Wheel f={f} x={254} y={141} r={41} /></>,
    body: <>
      <path d="M26 98L8 122L15 127L42 108Z" fill={f.dark} /><path d="M6 121L17 129L14 134L3 126Z" fill={STEEL} />
      {line("M68 146L150 140", "#2b3230", 11)}<Spring d="M92 106L78 138" />
      <path d="M124 122L186 120L190 140C184 152 140 154 126 146Z" fill={f.mid} />{line("M166 124H188M165 129H189M166 134H189", f.metal, 2.200)}<circle cx="142" cy="137" r="12" fill={f.metal} /><circle cx="142" cy="137" r="6.500" fill="#4b5451" />
      {line("M186 130C198 142 188 156 168 157L120 157", f.metal, 5)}<path d="M34 146L122 151L122 163L42 162C28 160 26 146 34 146Z" fill={f.metal} />{line("M48 152L110 156", "#6f7a76", 2)}
      <path d="M16 90C34 78 70 82 104 84L146 88C160 98 172 112 182 128C160 128 140 124 126 132C112 114 84 104 52 106C34 106 22 100 16 90Z" fill={f.p} />
      <path d="M52 101C88 96 124 106 148 126C140 127 132 128 126 132C112 114 84 104 52 106C48 106 48 102 52 101Z" fill={f.s} />{shine("M34 89C72 84 116 88 146 95C154 101 161 108 167 116")}
      {line("M22 82C28 70 42 68 56 71", f.metal, 5)}
      <path d="M40 84C44 68 78 66 104 73C118 77 138 74 148 83C152 91 144 95 134 93C102 90 70 90 40 84Z" fill={f.dark} />{line("M54 77C72 72 92 74 108 80", "#6f7a76", 1.300, { dash: "3 2" })}
      {line("M226 78L254 141", f.metal, 8)}{line("M244 118L254 141", "#39423f", 10)}<path d="M238 136L247 129L252 143L243 149Z" fill="#7d1f1b" />
      <path d="M212 132C214 102 240 88 268 94C286 99 298 112 301 130C288 112 272 105 256 106C240 107 226 118 220 136Z" fill={f.p} />{shine("M222 112C234 98 252 95 270 101", 2.200)}
      <path d="M194 66C200 52 222 50 232 62L244 96C232 104 222 122 216 146L196 156C184 146 186 130 194 118C202 102 200 82 194 66Z" fill={f.p} />
      <path d="M194 66C200 82 202 102 194 118C186 130 184 146 196 156L203 152C204 122 214 96 208 55C201 57 196 61 194 66Z" fill={f.dark} />{line("M222 70C232 92 224 112 214 138", f.line, 1.500)}{shine("M220 60C228 72 234 86 236 96")}
      <path d="M190 48C200 30 232 32 243 52C238 66 208 68 194 64Z" fill={f.p} />{shine("M202 43C212 37 224 39 232 45", 2.200)}
      <path d="M228 38C238 42 245 50 244 59C236 62 228 56 226 48Z" fill={f.lamp} /><path d="M222 66L234 68L232 74L222 73Z" fill={AMBER} />
      {line("M202 46L178 39", "#2b3230", 8)}<Mirror from={[199, 43]} to={[192, 17]} />
      <path d="M14 89L34 83L36 93L22 97Z" fill={RED} />{line("M19 90L32 87", "#ffb3ab", 2)}
    </>,
  }),
  street: (f) => ({
    wheels: <><Wheel f={f} x={62} y={140} r={42} /><Wheel f={f} x={254} y={140} r={42} /></>,
    body: <>
      <path d="M22 76L2 104L9 109L38 88Z" fill={f.dark} /><path d="M0 103L11 111L8 116L-3 108Z" fill={STEEL} />
      {line("M62 140L148 134", "#39423f", 11)}{line("M66 132L142 126M66 148L142 142", "#6f7a76", 2.200, { dash: "3 2" })}<Spring d="M112 88L86 130" />
      {line("M206 60L136 84L148 142M210 72L198 128L152 150", "#39423f", 7)}
      <path d="M150 98L192 92L200 120L156 126Z" fill={f.mid} />{line("M150 101L194 95M151 106L196 100M152 111L197 105M153 116L199 110M154 121L200 115", f.metal, 2.200)}
      <path d="M136 122L192 120C204 126 202 146 188 150L146 150C132 146 130 128 136 122Z" fill={f.mid} /><circle cx="160" cy="136" r="13" fill={f.metal} /><circle cx="160" cy="136" r="7" fill="#4b5451" /><circle cx="185" cy="137" r="6" fill={f.metal} />
      {line("M198 108C216 122 206 156 176 157L118 157", f.metal, 6)}<path d="M26 142L118 149C126 150 126 165 118 165L36 164C18 162 16 142 26 142Z" fill={f.metal} /><path d="M44 146L100 150L100 157L48 155Z" fill="#6f7a76" />{shine("M36 146L108 152", 1.800, 0.6)}
      {line("M150 152L166 154", "#2b3230", 6)}
      <path d="M108 90L146 96L142 122L120 114Z" fill={f.s} />{shine("M114 94L138 99", 1.800)}
      <path d="M12 72C44 72 84 78 120 80L136 100C104 104 62 98 38 86Z" fill={f.p} /><path d="M38 86C62 98 104 104 136 100L129 91C98 94 64 90 38 86Z" fill={f.s} />{shine("M34 77C62 79 92 83 118 86", 2.200)}
      {line("M14 67C24 55 42 56 54 62", f.metal, 5)}
      <path d="M32 72C54 56 92 66 118 66C134 68 134 83 120 83C90 82 58 80 32 72Z" fill={f.dark} />{line("M50 68C72 63 94 71 116 72", "#6f7a76", 1.300, { dash: "3 2" })}
      <path d="M114 76C120 50 152 40 184 44C202 48 210 62 210 76C198 92 170 100 138 98C122 94 114 86 114 76Z" fill={f.p} /><path d="M118 84C146 90 184 86 210 73C210 74 210 75 210 76C198 92 170 100 138 98C128 95 121 90 118 84Z" fill={f.s} />
      {shine("M130 64C144 51 168 48 188 53", 3.400, 0.6)}{line("M152 47L166 45.500", STEEL, 5)}
      <path d="M178 76L226 82L206 114L186 106Z" fill={f.p} /><path d="M192 94L218 95L206 114L186 106Z" fill={f.s} />{shine("M186 80L218 85", 2)}
      {line("M216 52L254 140", STEEL, 7)}{line("M238 102L254 140", "#39423f", 11)}<path d="M236 134L246 126L252 142L242 148Z" fill="#7d1f1b" />
      <path d="M204 122C212 90 254 78 292 112C268 98 240 98 214 128Z" fill={f.p} />{shine("M218 106C234 92 256 91 274 100", 2.200)}
      <path d="M200 42C212 26 240 30 248 52C250 68 234 78 216 74Z" fill={f.p} />{shine("M212 38C222 33 232 36 238 42", 2.200)}<path d="M232 38C245 42 251 52 249 61C246 70 238 75 230 75C225 64 225 48 232 38Z" fill={f.lamp} />{line("M236 46C241 52 241 62 237 69", "#fff", 2.200)}
      <path d="M216 76L228 78L224 84L215 82Z" fill={AMBER} />{line("M212 44L184 34", "#2b3230", 8)}{line("M210 38L192 31", STEEL, 2)}<Mirror from={[204, 38]} to={[198, 13]} />
      <path d="M8 70L30 68L30 77L16 79Z" fill={RED} />{line("M13 73L27 71.500", "#ffb3ab", 2)}
    </>,
  }),
  trail: (f) => ({
    wheels: <><Wheel f={f} x={58} y={138} r={44} wire disc={0.34} /><Wheel f={f} x={260} y={136} r={46} wire disc={0.34} /></>,
    body: <>
      <path d="M22 66L0 92L7 98L40 76Z" fill={f.dark} /><path d="M-2 91L10 100L7 105L-5 96Z" fill={STEEL} />
      {line("M58 138L148 126", "#39423f", 11)}{line("M62 130L142 118M62 146L142 134", "#6f7a76", 2.200, { dash: "3 2" })}<Spring d="M118 78L96 122" />
      {line("M202 48L138 72L148 134M206 58L200 118L154 142", "#39423f", 7)}
      <path d="M150 90L190 84L198 112L156 118Z" fill={f.mid} />{line("M150 93L192 87M151 98L194 92M152 103L195 97M153 108L197 102", f.metal, 2.200)}
      <path d="M138 114L192 112C204 118 202 138 188 142L148 142C134 138 132 120 138 114Z" fill={f.mid} /><circle cx="162" cy="128" r="12" fill={f.metal} /><circle cx="162" cy="128" r="6.500" fill="#4b5451" /><path d="M146 143L194 141L200 150L152 151Z" fill={STEEL} />
      {line("M196 98C212 112 204 134 184 124L132 104", f.metal, 5.500)}<path d="M36 78L126 98C134 101 132 114 124 113L36 95C24 92 26 76 36 78Z" fill={f.metal} /><path d="M52 85L108 98L107 104L52 92Z" fill="#6f7a76" />
      <path d="M4 54C42 54 86 60 122 62L142 88C104 90 54 80 4 54Z" fill={f.p} /><path d="M48 73C82 85 114 90 142 88L132 75C104 78 76 76 48 73Z" fill={f.s} />{shine("M30 59C62 60 96 65 120 68", 2.200)}
      <path d="M40 54C70 44 104 52 134 50C154 50 158 62 146 66C110 66 74 64 40 54Z" fill={f.dark} />{line("M58 53C84 49 112 57 140 55", "#6f7a76", 1.300, { dash: "3 2" })}
      <path d="M132 60C142 36 176 26 200 32L218 62C210 86 186 98 160 94C144 88 132 76 132 60Z" fill={f.p} /><path d="M142 78C168 82 196 72 216 58L218 62C210 86 186 98 160 94C151 90 145 85 142 78Z" fill={f.s} />{shine("M148 52C160 38 178 34 194 37", 3.200, 0.6)}
      <path d="M172 60L214 66L208 104L186 92Z" fill={f.p} /><path d="M184 82L211 84L208 104L186 92Z" fill={f.s} />
      {line("M212 38L260 136", STEEL, 7)}{line("M236 88L260 136", "#39423f", 11)}<path d="M242 130L252 122L258 137L248 144Z" fill="#7d1f1b" />
      <path d="M212 76C234 62 278 62 314 84C282 80 246 84 220 94Z" fill={f.p} /><path d="M236 84C262 78 290 79 314 84C282 80 246 84 220 94Z" fill={f.s} />{shine("M230 74C250 68 274 69 294 75", 2.200)}
      <path d="M196 26C214 20 238 36 242 64L216 70Z" fill={f.p} /><path d="M228 36C238 44 243 55 242 65L228 67C224 56 224 44 228 36Z" fill={f.lamp} />{line("M232 46C236 52 237 58 236 63", "#fff", 2.200)}
      {line("M208 32L180 24", "#2b3230", 8)}{line("M176 18L190 21L188 32L174 29Z", "#39423f", 4)}<Mirror from={[201, 28]} to={[196, 5]} />
      <path d="M0 52L22 52L24 61L10 62Z" fill={RED} />{line("M6 55L20 55.500", "#ffb3ab", 2)}
    </>,
  }),
  sport: (f) => ({
    wheels: <><Wheel f={f} x={64} y={141} r={41} /><Wheel f={f} x={256} y={141} r={41} /></>,
    body: <>
      <path d="M34 72L10 100L17 105L50 86Z" fill={f.dark} /><path d="M8 99L19 107L16 112L5 104Z" fill={STEEL} />
      {line("M64 141L150 134", f.metal, 12)}{line("M68 133L142 126", "#6f7a76", 2.200, { dash: "3 2" })}
      <path d="M126 88L190 84L186 140L140 140Z" fill={f.mid} />
      <path d="M42 136L124 128C132 129 132 146 124 147L48 156C34 156 32 138 42 136Z" fill={f.metal} /><path d="M60 139L108 134L108 142L62 148Z" fill="#6f7a76" />
      <path d="M8 50C46 50 88 66 124 78L138 108C96 104 44 82 8 50Z" fill={f.p} /><path d="M56 78C84 93 112 104 138 108L130 92C104 92 80 86 56 78Z" fill={f.s} />{shine("M30 56C62 61 94 71 120 82", 2.400)}
      <path d="M20 48C38 42 56 48 72 60C50 60 34 56 20 48Z" fill={f.dark} /><path d="M72 65C92 60 118 68 134 76C140 84 134 92 120 90C100 86 84 78 72 65Z" fill={f.dark} />
      <path d="M122 80C130 56 166 48 198 58L212 88L142 106C130 100 122 92 122 80Z" fill={f.p} /><path d="M126 91C156 96 188 86 206 76L212 88L142 106C134 102 129 97 126 91Z" fill={f.s} />{shine("M138 72C150 60 172 57 192 63", 3.200, 0.6)}
      {line("M236 88L256 141", STEEL, 7)}{line("M246 116L256 141", "#39423f", 11)}<path d="M239 135L249 127L255 143L245 149Z" fill="#7d1f1b" />
      <path d="M190 56C212 44 244 52 276 82C268 94 252 98 242 106C228 128 220 152 192 164L126 162C130 136 144 112 168 100Z" fill={f.p} />
      <path d="M126 162C130 136 144 112 168 100C192 106 218 108 242 106C228 128 220 152 192 164Z" fill={f.s} /><path d="M158 124L204 120L190 142L154 144Z" fill={f.dark} />{line("M164 130L196 127M162 136L192 134", "#6f7a76", 2)}
      {line("M172 98C196 102 224 100 250 92", f.line, 1.500)}{shine("M202 62C222 58 242 68 258 80")}{shine("M140 150C146 132 156 118 170 109", 2.200, 0.35)}
      <path d="M192 57C196 36 216 28 230 34C246 44 254 58 258 70C234 56 212 52 192 57Z" fill={f.glass} />{shine("M206 44C218 38 230 44 238 53", 2, 0.7)}
      <path d="M244 74C258 74 268 78 276 82C272 89 266 92 258 94C250 90 244 83 244 74Z" fill={f.lamp} />{line("M252 80C259 80 264 82 268 85", "#fff", 2.400)}
      <path d="M212 126C222 96 260 86 296 118C272 104 246 104 222 132Z" fill={f.p} />{shine("M226 110C240 98 260 97 278 106", 2.200)}
      {line("M200 64L182 58", "#2b3230", 8)}<Mirror from={[222, 42]} to={[214, 22]} />
      <path d="M4 47L24 50L28 59L12 55Z" fill={RED} />{line("M9 50L23 53", "#ffb3ab", 2)}
    </>,
  }),
  hatch: (f) => car(f, 72, 244, 31, "M16 148C10 120 16 100 30 88L64 48C72 38 84 34 100 34L168 34C184 34 196 40 208 52L240 84C272 90 296 98 304 114C308 126 308 140 302 150L20 154Z", "M16 128L306 128C307 136 306 144 302 150L20 154C16 148 15 136 16 128Z",
    <><path d="M48 84L76 52C82 47 88 46 96 46L124 46L124 84Z" fill={f.glass} /><path d="M134 46L168 46C180 46 188 50 196 58L222 84L134 84Z" fill={f.glass} /></>, "M129 88V144M224 88L220 144", "M34 90L66 52C74 42 86 39 100 39L168 39", "M18 104L34 92L38 112L16 116Z", "M272 98C286 100 298 106 302 114L280 112C274 108 272 104 272 98Z"),
  sedan: (f) => car(f, 68, 248, 31, "M8 144C4 116 8 96 24 90L60 84L92 50C100 42 110 38 124 38L176 38C192 38 202 44 214 54L246 84C278 90 300 98 308 114C312 126 312 140 306 150L12 154Z", "M6 126L310 126C311 136 310 144 306 150L12 154C8 148 6 136 6 126Z",
    <><path d="M78 84L102 57C108 52 114 50 122 50L144 50L144 84Z" fill={f.glass} /><path d="M154 50L176 50C188 50 196 54 204 62L226 84L154 84Z" fill={f.glass} /></>, "M149 88V144M228 88L224 144", "M64 86L95 54C103 46 112 43 124 43L176 43", "M8 100L28 92L32 110L6 114Z", "M276 98C290 100 302 106 306 114L284 112C278 108 276 104 276 98Z"),
  suv: (f) => car(f, 72, 246, 36, "M16 140C10 108 16 88 28 76L52 36C58 28 68 24 80 24L176 24C192 24 202 28 212 40L240 72C276 76 300 84 306 104C310 120 310 132 304 142L20 146Z", "M14 116L308 116C310 126 309 134 304 142L20 146C14 136 13 126 14 116Z",
    <>{line("M76 17H172", f.metal, 5)}<path d="M44 72L64 40C68 36 74 36 80 36L120 36L120 72Z" fill={f.glass} /><path d="M130 36L176 36C186 36 194 38 200 46L222 72L130 72Z" fill={f.glass} /></>, "M125 76V116M224 76L222 116", "M32 78L57 39C62 32 70 29 80 29L176 29", "M18 88L32 78L36 100L14 104Z", "M272 84C288 86 300 92 304 100L280 98C274 94 272 90 272 84Z", f.dark),
  pickup: (f) => car(f, 68, 244, 33, "M8 140L8 88L124 88L136 44C138 36 146 32 156 32L192 32C204 32 212 36 220 46L244 80C278 84 300 92 306 110C310 122 310 134 304 144L12 148Z", "M8 120L308 120C309 130 308 138 304 144L12 148L8 140Z",
    <><path d="M138 80L148 48C150 44 154 44 158 44L176 44L176 80Z" fill={f.glass} /><path d="M184 44L192 44C200 44 206 46 210 52L228 80L184 80Z" fill={f.glass} /></>, "M128 88V140M224 84L222 140", "M14 93H122M141 46C144 40 150 37 158 37L192 37", "M6 90H20V112H6Z", "M272 90C288 92 300 98 304 108L280 104C274 100 272 96 272 90Z"),
  van: (f) => car(f, 68, 244, 31, "M12 144L12 32C12 24 18 20 26 20L180 20C196 20 206 26 216 38L242 76C278 82 300 90 306 108C310 122 310 134 304 146L16 150Z", "M12 120L308 120C309 130 308 140 304 146L16 150L12 144Z",
    <path d="M168 36L184 36C194 36 200 40 206 48L224 76L168 76Z" fill={f.glass} />, "M156 28V144M224 80L222 140", "M20 27C22 25 24 25 28 25L180 25", "M10 68H22V100H10Z", "M272 88C288 90 300 96 304 106L280 102C274 98 272 94 272 88Z"),
  bike: (f) => ({
    wheels: <><Wheel f={f} x={70} y={136} r={46} wire disc={0} tyre={0.1} /><Wheel f={f} x={250} y={136} r={46} wire disc={0} tyre={0.1} /></>,
    body: <>
      {line("M70 136L146 138L122 66M70 136L126 78", f.s, 7)}{line("M146 138L212 66L126 78M213 68L206 46", f.p, 9)}{line("M212 62C216 94 228 118 250 136", f.p, 7)}{shine("M134 81L200 71M154 126L206 70", 2)}
      {line("M70 130L146 126M70 142L146 150", "#6f7a76", 1.800, { dash: "3 2" })}{line("M122 66L117 44", STEEL, 5)}<path d="M92 40C108 34 128 36 140 42C136 50 116 50 100 50C92 48 88 44 92 40Z" fill={f.dark} stroke="#5a6561" />
      <g className="ride-wheel"><circle cx="146" cy="138" r="24" fill="none" /><circle cx="146" cy="138" r="13" fill="none" stroke={STEEL} strokeWidth="4" strokeDasharray="4 1.800" />{line("M146 138L146 160M138 161H154M146 138L146 116M138 115H154", STEEL, 4.500)}</g>
      {line("M206 46L224 38C236 36 238 50 228 54", "#39423f", 7)}
    </>,
  }),
};

/** Carros têm as mesmas peças: lataria, saia, vidros, portas, brilho, lanterna e farol. */
function car(f: Fill, rear: number, front: number, r: number, shell: string, skirt: string, glass: ReactNode, seams: string, gloss: string, tail: string, lamp: string, low = f.s) {
  const y = 182 - r, arch = (x: number) => <circle cx={x} cy={y} r={r + 5} fill="#101412" />;
  return {
    wheels: <><Wheel f={f} x={rear} y={y} r={r} /><Wheel f={f} x={front} y={y} r={r} /></>,
    under: true,
    body: <>
      <path d={shell} fill={f.p} /><path d={skirt} fill={low} />{glass}{line(seams, f.line, 2.400)}{shine(gloss, 3)}{shine("M262 94C276 96 288 100 296 106", 2, 0.4)}
      <path d={tail} fill={RED} /><path d={lamp} fill={f.lamp} />{line("M284 146L302 144", "#39423f", 6)}{line("M144 98H160", f.line, 4)}
      {arch(rear)}{arch(front)}
    </>,
  };
}

/** O veículo da pessoa: o tipo vem do modelo e a pintura, da cor que ela escolheu. `riding`: rodas girando e suspensão trabalhando. */
export const VehicleArt = ({ vehicle, model, color, riding = true, className }: { vehicle: Vehicle; model?: string | null; color?: string | null; riding?: boolean; className?: string }) => {
  const id = useId().replace(/:/g, ""), paint = PAINTS.find((c) => c.id === color) ?? PAINTS[0], to = (n: string) => `url(#${id}${n})`;
  const fill: Fill = { p: to("p"), s: to("s"), dark: to("d"), mid: to("m"), metal: to("c"), glass: to("g"), lamp: to("l"), line: mix(paint.shade, 0, 0.35) };
  const stops: [string, string[]][] = [
    ["p", [mix(paint.hex, 255, 0.28), paint.hex, mix(paint.shade, 0, 0.04)]], ["s", [paint.shade, mix(paint.shade, 0, 0.3)]], ["d", ["#48524e", "#252b29"]], ["m", ["#6a7571", "#3a4340"]],
    ["c", ["#e3e9e6", "#a3ada9", "#6f7a76"]], ["g", ["#bfe0ee", "#5f8798"]], ["l", ["#fffdf2", "#ffdf8c"]],
  ];
  const art: { wheels: ReactNode; body: ReactNode; under?: boolean } = ART[shapeOf(vehicle, model)](fill), body = <g className="ride-body">{art.body}</g>;
  return (
    <svg viewBox="-6 -4 326 188" aria-hidden className={cn(riding && "riding", "overflow-visible", className)}>
      <defs>{stops.map(([n, list]) => <linearGradient key={n} id={id + n} x1="0" y1="0" x2="0.12" y2="1">{list.map((c, i) => <stop key={i} offset={i / (list.length - 1)} stopColor={c} />)}</linearGradient>)}</defs>
      {art.under ? <>{body}{art.wheels}</> : <>{art.wheels}{body}</>}
    </svg>
  );
};

/** O veículo na estrada: o chão e o vento passam enquanto ele anda. */
export const Ride = ({ className, ...art }: { vehicle: Vehicle; model?: string | null; color?: string | null; className?: string }) => (
  <span className={cn("relative block", className)}>
    <span aria-hidden className="ride-wind absolute inset-y-[18%] -left-[8%] w-[34%]"><i /><i /><i /></span>
    <VehicleArt {...art} className="relative block w-full" />
    <span aria-hidden className="ride-road block h-[3px]" />
  </span>
);
