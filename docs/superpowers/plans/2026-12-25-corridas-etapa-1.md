# Corridas e entregas, etapa 1: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** tela onde motorista, entregador e motoboy fecham o dia e veem quanto sobrou, com o preço do combustível da ANP.

**Architecture:** contas puras em `src/lib/runs.ts`; leitura e escrita em `src/hooks/useRuns.ts`; telas em `src/components/runs/`. Uma função agendada lê o CSV da ANP e grava um resumo por cidade em `fuel_prices`. O dia e seus ganhos são salvos juntos por uma função do banco.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn/ui, React Query, Supabase (Postgres + Deno), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-corridas-design.md`

## Global Constraints
- Texto em português; inglês em `i18n/en.json` (inserção textual, CRLF).
- Sem roxo; destaque `#1FD18A`; sem frase de efeito; valores inventados só na demonstração.
- Só admin vê (`RUNS_ROLLOUT = "admins"`). A demonstração pública não mostra; a demonstração local (dev) mostra, para testar.
- Banco de produção, função e agendamento só com OK do Gabriel. Nada de push.
- Sem km ou horas, esconder o valor por km ou por hora; nunca mostrar zero.

## Review Focus
- Turno que passa da meia-noite: às 2h da manhã, o dia sugerido é o anterior.
- Combustível maior que o ganho: a sobra fica negativa e a estrada fica toda amarela, sem km inventado.
- Mudar o consumo no cadastro não altera dias antigos.
- Ganho a receber não aparece como dinheiro que já caiu.
- Linha do CSV com `;` dentro de aspas não troca as colunas.

### Task 1: Contas
**Files:** Create `src/lib/runs.ts`, Test `src/lib/runs.test.ts`
**Produces:**
- Tipos `Work`, `Vehicle`, `Fuel`, `RunProfile`, `RunEarning`, `RunDay` (com `driver_earnings`), `RunCost`; `SOURCES`, `sourceOf(id)`, `COST_CATEGORIES`
- `earningTotal({kind, amount, base, units, unit_price}): number`
- `dayResult(day): {gross, fuel, net, km, minutes, units, perHour, perKm, perUnit, paidKm}` (nulos quando falta dado)
- `shiftDate(now): string`; `monthResult(days, costs, month)`; `byWeekday(days)`; `receivables(days)`
- `daysToPay({bills, other, net, average}): {missing, days}`; `runsIncome(profile, days, costs, month)`; `verdict` fica para a etapa 3
- [ ] Testes com os valores do desenho: 182 + 64 com 142 km, 11 km/l e R$ 6,38 dão combustível 82,36, sobra 163,64, 20,04 por hora, 1,15 por km, gasolina paga no km 48; 130 + 12 × 7 = 214; faltam 1.200 com média 150 = 8 dias; um teste para cada linha do Review Focus que é conta.
- [ ] Ver falhar, implementar, ver passar, commit.

### Task 2: Preço do combustível
**Files:** Create `supabase/functions/_shared/fuel.ts`, `fuel.test.ts`, `supabase/functions/fuel-prices/index.ts`; Modify `supabase/config.toml`
**Produces:** `readStations(csv): Station[]`; `summarize(stations, names): FuelRow[]` (a semana mais recente de cada cidade; cidade vazia = estado); a função aceita só o agendador (`x-cron-secret`).
- [ ] Testes: linha com `;` em aspas; um posto com duas coletas usa a mais nova; semana antiga não entra; média do estado.
- [ ] Rodar contra o CSV real: São Paulo dá 210 postos e média 6,39 (6,387).
- [ ] Commit.

### Task 3: Banco
**Files:** Create `supabase/migrations/20261228100000_driver_runs.sql`, `20261228101000_fuel_prices.sql`, `20261228102000_fuel_prices_cron.sql`
**Produces:** tabelas do desenho com acesso próprio; `save_driver_day(_day jsonb, _earnings jsonb) returns uuid`, com os direitos de quem chama.
- [ ] Testar num Postgres descartável (PGlite): dono lê o próprio, outro não lê nem grava, salvar duas vezes o mesmo dia não duplica, erro em um ganho desfaz tudo.
- [ ] Commit. **Não aplicar.**

### Task 4: Leitura, escrita e telas
**Files:** Create `src/hooks/useRuns.ts`, `src/components/runs/{RunsTab,RunsSetup,DayDialog,CostDialog,Road,Stations}.tsx`; Modify `sections.ts`, `AppShell.tsx`, `Dashboard.tsx`, `src/demo/backend.ts`
**Consumes:** Task 1 e as tabelas da Task 3.
- [ ] Cadastro, fechar o dia, hoje, a receber, mês, gastos, postos. Conferir no celular (375) e no computador.
- [ ] Commit.

### Task 5: Visão geral, planilha e inglês
**Files:** Modify `MonthIncome.tsx`, `OverviewHome.tsx`, `exportData.ts`, `i18n/en.json`
- [ ] Renda das corridas entra uma vez só; sem acesso, a Visão geral não muda nada.
- [ ] `node i18n/falta.mjs` não passa da contagem de antes (76).
- [ ] tsc, vitest, build e conferência no build compilado. Commit.
