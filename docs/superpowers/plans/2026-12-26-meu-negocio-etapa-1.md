# Meu negócio, etapa 1 (só o dono) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar o espaço "Negócio" no +Ctrl, onde MEI e dono de empresa pequena veem quanto podem retirar, quem deve e a distância do teto do MEI.

**Architecture:** Terceiro espaço (`"business"`) ao lado de `"solo"` e `"couple"`, com menu e endereços próprios em `/negocio`. As contas ficam em funções puras em `src/lib/business*.ts`, testadas sem banco; um hook lê e grava seis tabelas novas, todas com `user_id` e acesso só do dono. As telas usam o hook e as funções, sem somar nada por conta própria.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, shadcn/ui, framer-motion, TanStack Query, Supabase, vitest. Nenhum pacote novo.

**Spec:** `docs/superpowers/specs/2026-12-26-meu-negocio-design.md`. Telas aprovadas: https://claude.ai/artifact/4E36tXyy2gvo9zDeZLoNd2

## Global Constraints

- Trabalhar em `C:/Users/Gabriel Morgado/Documents/mais-ctrl-promo`, branch `claude/meu-negocio`. `node_modules` é compartilhado: não rodar `npm install`.
- Nada de push, merge na main ou PR sem OK do Gabriel. SQL no banco e publicação de função: OK a cada vez; o SQL vai no chat para o Gabriel rodar.
- Banco: só o projeto `odiyieecbvospaqmbyjf`.
- Nada de roxo. Destaque verde `#1FD18A`. Âmbar só em aviso. Coral só no Couple.
- Textos concretos, sem frase de efeito, em português, com o inglês em `"all"` de `i18n/en.json`.
- Nenhum número inventado para a pessoa: o valor do DAS é digitado por ela.
- Datas em texto `aaaa-mm-dd` no horário local, com `isoDay` de `src/lib/runs.ts`. Dinheiro arredondado em centavos a cada soma.
- Só administradores veem (`BUSINESS_ROLLOUT = "admins"`).
- Comando de teste: `npx vitest run <arquivo>`. Tipos: `npx tsc --noEmit -p tsconfig.app.json` (os erros de `maplibre-gl` já existiam).
- Commits terminam com `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **Fim do mês:** no dia 30, o aluguel do dia 1º não pode sumir do valor para retirar (Task 1).
2. **Mesma conta fixa paga duas vezes** (toque duplo ou dois aparelhos): vale uma vez só (Tasks 4 e 5).
3. **Virada do ano:** em janeiro o teto e a soma recomeçam, e a média ainda usa outubro a dezembro (Task 2).
4. **Conta do dia 31 em mês curto:** vence no último dia do mês, não some nem pula (Task 1).
5. **Quem perdeu o acesso com o Negócio aberto por último:** cai no Meu espaço, sem tela vazia nem volta infinita (Task 6).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/lib/business.ts` | tipos, caixa, contas em aberto, valor para retirar, renda |
| `src/lib/businessCeiling.ts` | teto do MEI e previsão |
| `src/lib/businessMonth.ts` | resumo do mês, planilha |
| `src/lib/textPdf.ts` | PDF de texto, sem pacote |
| `src/lib/businessSample.ts` | exemplo "Doce Marina", usado nos testes e na demonstração |
| `src/lib/businessRollout.ts` | quem vê |
| `src/hooks/useBusiness.ts` | leitura e gravação |
| `src/components/business/` | `BusinessSpace`, `BusinessSetup`, `HomeTab`, `ReceiveTab`, `PayTab`, `DrawTab`, `CeilingTab`, `AccountantTab`, `EntryDialog`, `FixedDialog`, `SwapCard`, `CeilingChart`, `parts` |
| `supabase/migrations/20270102100000_business.sql` | tabelas, acesso e espaço de arquivos |

---

### Task 1: Caixa e valor para retirar

**Files:** Create `src/lib/business.ts`, `src/lib/businessSample.ts`; Modify `src/lib/income.ts` (exportar `isHoliday`); Test `src/lib/business.test.ts`

**Interfaces — Produces:**

```ts
export type BizProfile = { user_id: string; name: string; trade: string | null; kind: "mei" | "outro"; opened_on: string | null;
  start_on: string; start_balance: number; reserve: number; billed_months: Record<string, number>; charge_note: string | null; same_income: boolean };
export type BizEntry = { id: string; kind: "in" | "out"; title: string; detail: string | null; category: string; amount: number; sold_on: string | null;
  due_on: string; paid_on: string | null; phone: string | null; fixed_id: string | null; fixed_month: string | null;
  part: number | null; parts: number | null; receipt_path: string | null };
export type BizFixed = { id: string; name: string; category: string; amount: number; due_day: number; business_day: boolean; subscription: boolean; start_month: string; end_month: string | null };
export type BizDraw = { id: string; amount: number; drawn_on: string; note: string | null };
export type BizSwap = { id: string; title: string; amount: number; swapped_on: string; payer: "owner" | "business"; category: string; settled_on: string | null };
export type BizSent = { month: string; sent_on: string };
export type BizData = { profile: BizProfile; entries: BizEntry[]; fixed: BizFixed[]; draws: BizDraw[]; swaps: BizSwap[]; sent: BizSent[] };
export type OpenBill = { key: string; title: string; detail: string | null; amount: number; due_on: string; late: boolean; entry?: BizEntry; fixed?: BizFixed; month?: string };

export const BIZ_CATEGORIES: { in: string[]; out: string[] };
export const fixedDue: (f: Pick<BizFixed, "due_day" | "business_day">, month: string) => string;   // mês "aaaa-mm"
export const billsUntil: (today: string) => string;
export const openBills: (d: BizData, today: string, until?: string) => OpenBill[];                  // por data
export const openReceivables: (d: BizData, today: string) => { all: BizEntry[]; late: BizEntry[]; total: number; lateTotal: number };
export const cashOf: (d: BizData, today: string) => number;
export const swapBalance: (swaps: BizSwap[]) => number;                                             // > 0: o negócio te deve
export const withdrawable: (d: BizData, today: string) => { cash: number; bills: number; until: string; reserve: number; owed: number; free: number; missing: number };
export const drawsIncome: (d: BizData | null, today: string) => { total: number; received: number; pending: 0 } | null;
```

`businessSample.ts` produz `sampleBusiness(today = "2027-06-18"): BizData`. Com a data padrão: saldo inicial R$ 2.187,90 em 01/06/2027; faturado de janeiro a maio em `billed_months` 7200, 6850, 8900, 9400, 11300; em junho entraram R$ 6.480,00, saíram R$ 1.958,20 e foram retirados R$ 1.800,00; os títulos, datas e valores são os das telas aprovadas. Outra data desloca tudo em dias, para a demonstração.

Regras que o código precisa seguir:
- No caixa entram só fatos com data entre `start_on` e hoje. Troca com `payer: "business"` tira do caixa na data dela. Acerto tira do caixa, em `settled_on`, a soma das pagas pelo dono menos a soma das pagas pelo negócio.
- Conta fixa só existe a partir do vencimento em ou depois de `start_on`. Está paga quando há lançamento com o mesmo `fixed_id` e `fixed_month`.
- `business_day: true` empurra sábado, domingo e feriado para o próximo dia útil.
- `drawsIncome` devolve `null` com `same_income`, sem cadastro ou sem retirada no mês.

- [ ] **Step 1: Escrever os testes**

```ts
const T = "2027-06-18", d = sampleBusiness();
it("caixa, contas e livre batem com a tela aprovada", () => {
  expect(cashOf(d, T)).toBe(4861.8);
  expect(withdrawable(d, T)).toEqual({ cash: 4861.8, bills: 1310.45, until: "2027-06-30", reserve: 1200, owed: 134.6, free: 2216.75, missing: 0 });
  expect(openReceivables(d, T)).toMatchObject({ total: 4710, lateTotal: 740 });
});
it("falta dinheiro: livre é zero e diz quanto falta", () => {
  expect(withdrawable({ ...d, profile: { ...d.profile, reserve: 5000 } }, T)).toMatchObject({ free: 0, missing: 1583.25 });
});
it("no fim do mês olha 7 dias à frente", () => {
  expect(billsUntil("2027-06-18")).toBe("2027-06-30");
  expect(billsUntil("2027-06-30")).toBe("2027-07-07");
  const rent = { ...d.fixed[0], id: "r", due_day: 1, business_day: false, start_month: "2027-07", end_month: null };
  expect(openBills({ ...d, fixed: [rent], entries: [] }, "2027-06-30").map((b) => b.due_on)).toEqual(["2027-07-01"]);
});
it("dia 31 vence no último dia; imposto no domingo passa para segunda", () => {
  expect(fixedDue({ due_day: 31, business_day: false }, "2027-02")).toBe("2027-02-28");
  expect(fixedDue({ due_day: 20, business_day: true }, "2027-06")).toBe("2027-06-21");
});
it("acertar a conta errada não muda o valor livre", () => {
  const settled = { ...d, swaps: d.swaps.map((s) => ({ ...s, settled_on: T })) };
  expect(cashOf(settled, T)).toBe(4727.2);
  expect(withdrawable(settled, T).free).toBe(2216.75);
});
it("se você deve ao negócio, isso não aumenta o que dá para retirar", () => {
  const swaps = d.swaps.filter((s) => s.payer === "business");
  expect(swapBalance(swaps)).toBe(-47.9);
  expect(withdrawable({ ...d, swaps }, T).owed).toBe(0);
});
it("retirada vira renda, menos quando já é a renda cadastrada", () => {
  expect(drawsIncome(d, T)).toEqual({ total: 1800, received: 1800, pending: 0 });
  expect(drawsIncome({ ...d, profile: { ...d.profile, same_income: true } }, T)).toBeNull();
});
it("conta atrasada de mês anterior continua em aberto", () => {
  const old = { ...d.entries.find((e) => e.kind === "out" && !e.paid_on)!, id: "o", due_on: "2027-06-02" };
  expect(openBills({ ...d, entries: [old], fixed: [] }, T)[0]).toMatchObject({ due_on: "2027-06-02", late: true });
});
```

- [ ] **Step 2: Rodar** `npx vitest run src/lib/business.test.ts`. Esperado: FAIL, módulo não existe.
- [ ] **Step 3: Implementar** os dois arquivos com as assinaturas e regras acima.
- [ ] **Step 4: Rodar de novo.** Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: contas do caixa e do valor para retirar`

### Task 2: Teto do MEI

**Files:** Create `src/lib/businessCeiling.ts`; Test `src/lib/businessCeiling.test.ts`

**Interfaces — Consumes:** `BizData`, `BizEntry`, `sampleBusiness`. **Produces:**

```ts
export const MEI_CEILING = { 2026: 81000, 2027: 110000, 2028: 140000 };   // depois de 2028 vale o último
/** Trocar aqui se o contador disser que o faturamento conta pela venda. */
export const REVENUE_ON: "paid_on" | "sold_on";                            // começa em "paid_on"
export const ceilingFor: (year: number, openedOn: string | null) => number;
export const billedIn: (d: BizData, month: string, on?: typeof REVENUE_ON) => number;  // billed_months + lançamentos do mês
export type CeilingView = { year: number; ceiling: number; billed: number; left: number;
  bars: { month: string; billed: number; forecast: number }[];             // 12, acumulados
  average: number | null; yearEnd: number | null; over: number; passesIn: string | null; safePerMonth: number | null };
export const ceilingView: (d: BizData, today: string) => CeilingView;
```

Mês fechado conhecido: está em `billed_months`, ou começou em ou depois de `start_on`. `average` é `null` se um dos 3 últimos meses fechados não é conhecido. `safePerMonth` é (teto − faturado nos meses fechados − previsão do mês atual) ÷ meses restantes, nunca negativo, e `null` em dezembro ou sem média.

- [ ] **Step 1: Escrever os testes**

```ts
it("bate com a tela aprovada", () => {
  const v = ceilingView(sampleBusiness(), "2027-06-18");
  expect(v).toMatchObject({ ceiling: 110000, billed: 50130, left: 59870, average: 9866.67, yearEnd: 112716.67, over: 2716.67, passesIn: "2027-12", safePerMonth: 9413.89 });
  expect(v.bars).toHaveLength(12);
});
it("teto de cada ano e proporcional na abertura", () => {
  expect([2026, 2027, 2028, 2031].map((y) => ceilingFor(y, null))).toEqual([81000, 110000, 140000, 140000]);
  expect(ceilingFor(2027, "2027-10-15")).toBe(27500);
  expect(ceilingFor(2027, "2026-10-15")).toBe(110000);
});
it("na virada do ano a soma recomeça e a média usa o ano anterior", () => {
  const d = sampleBusiness(), profile = { ...d.profile, billed_months: { "2027-10": 9000, "2027-11": 9000, "2027-12": 12000 } };
  expect(ceilingView({ ...d, profile, entries: [] }, "2028-01-05")).toMatchObject({ year: 2028, billed: 0, ceiling: 140000, average: 10000, yearEnd: 120000, passesIn: null });
});
it("sem 3 meses conhecidos não prevê", () => {
  const d = sampleBusiness();
  expect(ceilingView({ ...d, profile: { ...d.profile, billed_months: {} } }, "2027-06-18")).toMatchObject({ average: null, yearEnd: null, passesIn: null, safePerMonth: null });
});
it("quem já passou vê zero sobrando", () => {
  const d = sampleBusiness();
  expect(ceilingView({ ...d, profile: { ...d.profile, billed_months: { "2027-01": 120000 } } }, "2027-06-18").left).toBe(0);
});
it("a regra da venda usa a data da venda", () => {
  const d = sampleBusiness(), e = { ...d.entries.find((x) => x.kind === "in" && x.paid_on)!, amount: 100, sold_on: "2027-04-30", paid_on: "2027-05-10" };
  const only = { ...d, entries: [e], profile: { ...d.profile, billed_months: {} } };
  expect([billedIn(only, "2027-05", "paid_on"), billedIn(only, "2027-04", "sold_on")]).toEqual([100, 100]);
});
```

- [ ] **Step 2: Rodar** `npx vitest run src/lib/businessCeiling.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: teto do MEI e previsão`

### Task 3: Resumo do mês, planilha e PDF

**Files:** Create `src/lib/businessMonth.ts`, `src/lib/textPdf.ts`; Test `src/lib/businessMonth.test.ts`

**Interfaces — Produces:**

```ts
export type MonthSummary = { month: string; ins: { label: string; amount: number }[]; billed: number; outs: { label: string; amount: number }[]; spent: number;
  result: number; draws: number; kept: number; missing: BizEntry[] };       // missing: pagas sem comprovante
export const monthSummary: (d: BizData, month: string) => MonthSummary;
export const monthCsv: (d: BizData, month: string) => string;              // BOM, separador ";", vírgula decimal: abre direto no Excel
export const monthPdf: (d: BizData, month: string) => Blob;
export type PdfRow = { text: string; right?: string; size?: number; bold?: boolean; rule?: boolean; gap?: number };
export const textPdf: (rows: PdfRow[]) => Uint8Array;                      // A4, Helvetica, WinAnsi, quebra de página
```

Despesa por categoria, em ordem de valor. Troca paga pelo dono é despesa do negócio, na data dela; troca paga pelo negócio não é. Em `monthCsv`, texto que começa com `=`, `+`, `-` ou `@` ganha apóstrofo antes, para o Excel não executar.

- [ ] **Step 1: Escrever os testes**

```ts
it("resultado, retirada e o que ficou", () => {
  const s = monthSummary(sampleBusiness(), "2027-06");
  expect(s).toMatchObject({ billed: 6480, spent: 2140.7, result: 4339.3, draws: 1800, kept: 2539.3 });   // 1958,20 + 182,50 pagos pelo dono
  expect(s.outs.map((o) => o.amount)).toEqual([...s.outs.map((o) => o.amount)].sort((a, b) => b - a));
});
it("planilha abre no Excel e não executa fórmula", () => {
  const d = sampleBusiness(); d.entries[0] = { ...d.entries[0], title: "=1+1", paid_on: "2027-06-02" };
  const csv = monthCsv(d, "2027-06");
  expect(csv.startsWith("\uFEFF")).toBe(true);
  expect(csv).toContain("'=1+1");
});
it("PDF com acento e mais de uma página", () => {
  const pdf = new TextDecoder("latin1").decode(textPdf(Array.from({ length: 90 }, () => ({ text: "Março (1)", right: "R$ 1,00" }))));
  expect(pdf.startsWith("%PDF-1.4")).toBe(true);
  expect(pdf).toContain("Mar\u00e7o \\(1\\)");
  expect(pdf).toMatch(/\/Count [2-9]/);
});
```

- [ ] **Step 2: Rodar** `npx vitest run src/lib/businessMonth.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Abrir um PDF gerado no Edge e conferir que o texto aparece e pode ser copiado.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: resumo do mês em PDF e planilha`

### Task 4: Tabelas, arquivos, exportação e exclusão

**Files:** Create `supabase/migrations/20270102100000_business.sql`; Modify `src/lib/exportData.ts` (6 blocos), `supabase/functions/delete-account/index.ts:73` (pasta `["business-files", user.id]`); Test `src/lib/exportData.test.ts`

**Interfaces — Produces:** tabelas com as colunas exatas dos tipos da Task 1, mais `id`, `user_id` (referência a `auth.users`, `on delete cascade`) e `created_at`:

| Tabela | Regras além dos tipos |
|---|---|
| `business_profiles` | `user_id` é a chave; `kind in ('mei','outro')`; `reserve >= 0`; `billed_months jsonb default '{}'`; `name` 1 a 80 |
| `business_entries` | `amount > 0`; `unique (user_id, fixed_id, fixed_month)`; `fixed_id` com `on delete set null`; `title` 1 a 80; `phone` só dígitos, 10 a 13; índice `(user_id, due_on)` |
| `business_fixed` | `amount > 0`; `due_day` 1 a 31; meses no formato `^\d{4}-\d{2}$` |
| `business_draws` | `amount > 0`; índice `(user_id, drawn_on)` |
| `business_swaps` | `amount > 0`; `payer in ('owner','business')` |
| `business_months` | chave `(user_id, month)`; coluna `sent_on date` |

Acesso igual ao de `20261228100000_driver_runs.sql`: tudo revogado de `anon`, RLS ligada, política `for all` com `user_id = auth.uid()` em `using` e `with check`. Em `business_entries`, o `with check` também exige que `fixed_id` seja da mesma pessoa. Bucket `business-files` privado, 5 MB, `image/jpeg`, `image/png`, `image/webp` e `application/pdf`; ler, incluir e apagar só na pasta `auth.uid()`. O SQL pode rodar mais de uma vez sem erro.

- [ ] **Step 1: Teste em `exportData.test.ts`:** `BLOCKS` contém `business_profiles`, `business_entries`, `business_fixed`, `business_draws`, `business_swaps` e `business_months`, todos com `owner` padrão (`user_id`).
- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Escrever** a migração, os blocos e a pasta na exclusão. As tabelas já saem com `delete_account`, que apaga toda tabela com `user_id`.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: tabelas e comprovantes`
- [ ] **Step 6: Parar e pedir ao Gabriel** para rodar o SQL (texto no chat). Depois conferir só lendo: 6 tabelas com RLS, 6 políticas, bucket privado, `anon` sem acesso. A função `delete-account` precisa de OK próprio para ser publicada, antes de o espaço abrir para quem não é admin.

### Task 5: Hook e demonstração

**Files:** Create `src/hooks/useBusiness.ts`; Modify `src/demo/backend.ts`; Test `src/hooks/useBusiness.test.ts`

**Interfaces — Consumes:** tipos da Task 1. **Produces:**

```ts
export const useBusiness: (enabled?: boolean) => {
  data: BizData | null; loading: boolean; failed: boolean;                 // data null: ainda sem cadastro
  saveProfile(p: Omit<BizProfile, "user_id">): Promise<void>;
  addEntries(list: Omit<BizEntry, "id">[]): Promise<void>; editEntry(id: string, patch: Partial<BizEntry>): Promise<void>; removeEntry(id: string): Promise<void>;
  payFixed(f: BizFixed, month: string, paidOn: string, amount: number): Promise<void>;
  saveFixed(f: Omit<BizFixed, "id"> & { id?: string }): Promise<void>; endFixed(id: string, lastMonth: string): Promise<void>;
  addDraw(d: Omit<BizDraw, "id">): Promise<void>; removeDraw(id: string): Promise<void>;
  addSwap(s: Omit<BizSwap, "id">): Promise<void>; settleSwaps(ids: string[], on: string): Promise<void>;
  markSent(month: string, on: string): Promise<void>;
  attach(entryId: string, file: File): Promise<void>; receiptUrl(path: string): Promise<string> };
/** Divide um valor em parcelas mensais. A última leva a diferença de centavos. */
export const splitParts: (e: Omit<BizEntry, "id">, parts: number) => Omit<BizEntry, "id">[];
/** Já paga em outro toque ou aparelho: não é erro. */
export const alreadyPaid: (error: unknown) => boolean;                     // código 23505
```

Chave da consulta: `["business", user.id]`. Lançamentos: do início do ano anterior em diante, mais os sem pagamento de qualquer data. O PostgREST corta em 1.000 linhas: buscar em páginas de 1.000 até acabar. `attach` grava em `<user_id>/<uuid>.<ext>`, atualiza o lançamento e só então apaga o arquivo antigo.

- [ ] **Step 1: Escrever os testes**

```ts
it("parcelas somam o total e caem no mesmo dia dos meses seguintes", () => {
  const p = splitParts({ ...base, amount: 100, due_on: "2027-01-31" }, 3);
  expect(p.map((x) => x.amount)).toEqual([33.33, 33.33, 33.34]);
  expect(p.map((x) => x.due_on)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  expect(p.map((x) => [x.part, x.parts])).toEqual([[1, 3], [2, 3], [3, 3]]);
});
it("pagamento repetido não é erro", () => { expect(alreadyPaid({ code: "23505" })).toBe(true); expect(alreadyPaid({ code: "42501" })).toBe(false); });
```

- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Implementar** o hook e pôr `sampleBusiness(hoje)` nas tabelas da demonstração. Lá, os comprovantes ficam só na memória do navegador, sem chamada ao servidor.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: leitura, gravação e dados da demonstração`

### Task 6: O espaço, o menu e o cadastro

**Files:** Create `src/lib/businessRollout.ts`, `src/components/business/BusinessSpace.tsx`, `BusinessSetup.tsx`, `parts.tsx`; Modify `src/components/dashboard/shell/sections.ts`, `AppShell.tsx`, `MenuEditor.tsx`, `src/lib/menuPref.ts`, `src/pages/Dashboard.tsx`, `src/components/couple/SpaceTransition.tsx`, `src/components/NativeBridge.tsx`, `src/components/hero/AppContextMenu.tsx`; Test `sections.test.ts`, `menuPref.test.ts`

**Interfaces — Produces:**

```ts
export type Space = "solo" | "couple" | "business";
export const BUSINESS_SECTIONS; export type BusinessSectionKey = "home" | "receive" | "pay" | "draw" | "ceiling" | "accountant" | "setup";
export const businessPath: (s: BusinessSectionKey) => string;
// Place ganha { space: "business"; section: BusinessSectionKey }
export const canSeeBusiness: (isAdmin: boolean) => boolean;                 // igual a canSeeRuns, com BUSINESS_ROLLOUT = "admins"
export const BusinessSpace: (p: { section: BusinessSectionKey; onNavigate: (path: string) => void }) => JSX.Element;
```

Comportamento:
- Nomes do menu: grupo "Dinheiro" com Visão geral, A receber, A pagar, Retirada; grupo "Negócio" com Teto do MEI e Contador; Cadastro no fim. Números ao lado de A receber e A pagar. Teto some quando `kind` é `"outro"`; abrir o endereço dele leva à Visão geral.
- O seletor mostra três opções: a atual com ícone e nome, as outras só com ícone (e `aria-label`). Quem não pode ver o Negócio segue com as duas de hoje, sem mudança.
- `SpaceTransition` ganha a prop `from: Space`. A forma só vira coração entre Couple e os outros. Entre Meu espaço e Negócio a logo só gira. Textos: "Abrindo o Negócio", "Voltando ao Meu espaço". A espera pelos dados inclui consultas que começam com `business`.
- `"Novo"` do espaço: Recebimento, Conta a pagar, Retirada, Paguei com a conta errada. Abre a tela com `?novo=`.
- Sem cadastro, qualquer tela do espaço mostra `BusinessSetup`: nome, "É MEI?", mês de abertura, quanto tem no caixa hoje, reserva, faturado em cada mês do ano (opcional), "É o mesmo dinheiro da minha renda" e o DAS com valor digitado (opcional, cria uma conta fixa no dia 20 com `business_day`).
- Sem acesso, `/negocio…` leva a `/dashboard`, e `saveSpace` volta a `"solo"`. Enquanto os papéis carregam, mostrar "Carregando...", como nas outras telas restritas.

- [ ] **Step 1: Escrever os testes**

```ts
it("Negócio tem endereço próprio e não toma os outros", () => {
  for (const k of Object.keys(BUSINESS_SECTIONS) as BusinessSectionKey[]) expect(placeOf(businessPath(k))).toEqual({ space: "business", section: k });
  expect(businessPath("home")).toBe("/negocio");
  expect(placeOf("/demo/negocio/teto/")).toEqual({ space: "business", section: "ceiling" });
  expect(placeOf("/negocio/nada")).toBeNull();
});
it("guarda o menu do Negócio", () => { expect(parseMenu({ business: { dock: ["home"] } })).toEqual({ business: { order: undefined, hidden: undefined, dock: ["home"] } }); });
it("último espaço: valor estranho volta ao Meu espaço", () => {
  localStorage.setItem("ctrl.space", "business"); expect(lastSpace()).toBe("business");
  localStorage.setItem("ctrl.space", "x"); expect(lastSpace()).toBe("solo");
});
```

- [ ] **Step 2: Rodar** `npx vitest run src/components/dashboard/shell src/lib/menuPref.test.ts`. Esperado: FAIL.
- [ ] **Step 3: Implementar.** Rodar os tipos e tratar todo lugar que supunha dois espaços.
- [ ] **Step 4: Rodar testes e tipos.** Esperado: PASS e nenhum erro novo.
- [ ] **Step 5: Conferir na demonstração** com `VITE_RUNS_DEMO=1`: trocar entre os três espaços nos dois sentidos, voltar do navegador, menu recolhido, celular 390 px. Sem a variável, o Negócio não aparece e `/demo/negocio` leva a `/demo`.
- [ ] **Step 6: Commit** `Meu negócio: espaço, menu e cadastro`

### Task 7: Visão geral

**Files:** Create `src/components/business/HomeTab.tsx`, `CeilingChart.tsx`, `SwapCard.tsx`

**Interfaces — Consumes:** `withdrawable`, `openBills`, `openReceivables`, `ceilingView`, `monthSummary`, `useBusiness`. **Produces:** `CeilingChart({ view, height }: { view: CeilingView; height: number })`, `SwapCard({ swaps, detailed }: { swaps: BizSwap[]; detailed?: boolean })`.

- [ ] **Step 1: Montar a tela** como em `Main.dc.html` e `CelInicio.dc.html`. Quando falta dinheiro, o título vira "Faltam para as contas" com `missing`, em âmbar, e o botão Registrar retirada continua disponível. Sem atrasados, o aviso não aparece. Sem previsão, o gráfico mostra só o faturado e o texto "A previsão aparece com 3 meses fechados.".
- [ ] **Step 2: Conferir na demonstração** em 1440 e 390 px: valores iguais aos dos testes da Task 1, sem rolagem lateral, com o olho de esconder valores ligado, e com `prefers-reduced-motion`.
- [ ] **Step 3: Conferir vazia:** cadastro recém-feito, sem lançamentos. Cada bloco diz o que fazer e tem o botão.
- [ ] **Step 4: Commit** `Meu negócio: Visão geral`

### Task 8: A receber e A pagar

**Files:** Create `src/components/business/ReceiveTab.tsx`, `PayTab.tsx`, `EntryDialog.tsx`, `FixedDialog.tsx`, `src/lib/chargeText.ts`; Test `src/lib/chargeText.test.ts`

**Interfaces — Produces:**

```ts
export const chargeText: (e: BizEntry, note: string | null, today: string) => string;
export const whatsappUrl: (phone: string | null, text: string) => string;
```

- [ ] **Step 1: Escrever os testes**

```ts
it("mensagem de atrasado e de quem ainda vai vencer", () => {
  expect(chargeText({ ...e, title: "Escola Girassol", detail: "Festa junina", amount: 480, due_on: "2027-06-11" }, "Pix: chave de exemplo", "2027-06-18"))
    .toBe("Oi! O pagamento de Festa junina (R$ 480,00) venceu em 11/06. Pix: chave de exemplo. Me avisa quando fizer?");
  expect(chargeText({ ...e, detail: null, title: "Buffet Jardim", amount: 1900, due_on: "2027-07-09" }, null, "2027-06-18"))
    .toBe("Oi! Passando para lembrar do pagamento de Buffet Jardim (R$ 1.900,00), que vence em 09/07.");
});
it("link do WhatsApp com e sem telefone", () => {
  expect(whatsappUrl("11987654321", "a b")).toBe("https://wa.me/5511987654321?text=a%20b");
  expect(whatsappUrl(null, "a&b")).toBe("https://wa.me/?text=a%26b");
});
```

- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Implementar** o texto e as duas telas, como em `Receber`, `Pagar` e `CelReceber`. A mensagem pode ser editada antes de abrir o WhatsApp. "Recebi" e "Paguei" gravam a data de hoje, com "Desfazer" no aviso. Pagar conta fixa permite mudar o valor daquele mês. Excluir pede confirmação.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Conferir na demonstração:** marcar Recebi muda o caixa, o livre e o teto na hora; toque duplo em Paguei cria um pagamento só.
- [ ] **Step 6: Commit** `Meu negócio: A receber e A pagar`

### Task 9: Retirada e renda no Meu espaço

**Files:** Create `src/components/business/DrawTab.tsx`; Modify `src/components/income/MonthIncome.tsx`, `src/components/dashboard/OverviewHome.tsx`, `src/pages/Dashboard.tsx`

**Interfaces — Consumes:** `drawsIncome`, `withdrawable`. **Produces:** em `MonthIncome`, a prop `runs` vira `extras?: { label: string; value: Runs | "loading" | "failed" | null }[]`; com o +Driver e o Negócio juntos, a tela mostra uma linha "Inclui … do +Driver" e outra "Inclui … do Negócio".

- [ ] **Step 1: Montar a tela** como em `Retirada.dc.html` e `CelRetirada.dc.html`. O valor pula de um bolso para o outro ao registrar. Retirar mais do que o livre é permitido, com aviso em âmbar: "Passa do livre em R$ X. Esse dinheiro já tem destino.".
- [ ] **Step 2: Ligar à renda.** Quem não vê o Negócio não faz consulta nova nenhuma.
- [ ] **Step 3: Conferir na demonstração:** retirada de R$ 500 aumenta a renda do mês no Meu espaço em R$ 500 e diminui o livre no mesmo valor; com "É o mesmo dinheiro da minha renda" a renda não muda; +Driver continua somando como antes.
- [ ] **Step 4: Rodar** `npx vitest run src/lib/business.test.ts src/lib/runs.test.ts src/lib/income.test.ts`. Esperado: PASS.
- [ ] **Step 5: Commit** `Meu negócio: Retirada, que entra na renda do Meu espaço`

### Task 10: Teto do MEI e Contador

**Files:** Create `src/components/business/CeilingTab.tsx`, `AccountantTab.tsx`, `src/lib/shareFiles.ts`; Test `src/lib/shareFiles.test.ts`

**Interfaces — Produces:** `sendFiles(files: File[], text: string): Promise<"shared" | "downloaded" | "cancelled">`. Com `navigator.canShare({ files })`, abre o compartilhar do aparelho; sem ele, baixa os arquivos. Fechar o compartilhar (`AbortError`) devolve `"cancelled"`.

- [ ] **Step 1: Testes** com `navigator.share` simulado: compartilhou, cancelou, sem suporte. Só `"shared"` e `"downloaded"` podem marcar o mês como enviado, e a tela pergunta "Já mandou ao contador?" antes de marcar no caso `"downloaded"`.
- [ ] **Step 2: Rodar.** Esperado: FAIL.
- [ ] **Step 3: Implementar** `sendFiles` e as telas como em `Teto`, `Contador` e `CelTeto`. O botão "Excel" se chama "Planilha". O CNPJ não é pedido nem mostrado: o resumo leva só o nome do negócio. Quem deve passar do teto lê só "Fale com o contador antes de dezembro.", com o mês certo.
- [ ] **Step 4: Rodar.** Esperado: PASS.
- [ ] **Step 5: Conferir:** baixar o PDF e a planilha de junho na demonstração e comparar os totais com a Task 3; anexar uma imagem e abri-la.
- [ ] **Step 6: Commit** `Meu negócio: Teto do MEI e Contador`

### Task 11: Inglês, revisão geral e entrega para o Gabriel testar

**Files:** Modify `i18n/en.json`

- [ ] **Step 1: Inglês.** `node i18n/falta.mjs` não lista texto novo. Conferir as 7 telas em inglês.
- [ ] **Step 2: Tudo junto, em paralelo:** `npx vitest run --shard=1/2`, `npx vitest run --shard=2/2`, tipos e `npx eslint src/lib src/hooks src/components/business src/components/dashboard`. Esperado: tudo passa, sem erro novo.
- [ ] **Step 3: Versão compilada.** Gerar o build e abrir com `vite preview`: as 7 telas em 1440 e 390 px, console sem erro, Meu espaço, Couple e +Driver como antes.
- [ ] **Step 4: Mostrar as telas ao Gabriel e pedir OK** para publicar só para administradores. Publicar depois do SQL da Task 4.
- [ ] **Step 5: Depois de publicado,** o Gabriel cria o negócio de teste na própria conta. A novidade 1.10 com modal só entra quando abrir para todos.

## Antes de abrir para todos (fora desta etapa)

As 3 perguntas ao contador, o preço, a função `delete-account` publicada, os Termos e a Privacidade com responsável e os dados do negócio, e o teste com 5 a 10 donos de negócio.
