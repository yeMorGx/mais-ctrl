# +Ctrl Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extensão do Chrome que oferece registrar compras no +Ctrl (só com o clique da pessoa), mais a tela "Compras online" com resumo e insights do mês.

**Architecture:** Tabela `web_purchases` no Supabase. Duas Edge Functions: `extension-connect` (cria a chave da extensão, exige login) e `extension-register` (recebe a compra com a chave). Lógica pura (validação, hash, resumo, insights, leitura de valor) em módulos pequenos com testes. A extensão (Manifest V3, pasta `extension/`) tem um adaptador por loja, um cartão de confirmação e um cliente da API. O painel ganha a tela `purchases`.

**Tech Stack:** React + Vite + TypeScript, Supabase (Postgres, RLS, Edge Functions em Deno), TanStack Query, vitest + jsdom (novo, só para lógica pura), esbuild para empacotar a extensão.

**Spec:** `docs/superpowers/specs/2026-12-20-extensao-compras-design.md`

## Global Constraints

- Nome da extensão: "+Ctrl Extension".
- Lojas da primeira versão: Mercado Livre (`mercadolivre.com.br`), Amazon (`amazon.com.br`), Shopee (`shopee.com.br`), Netflix (`netflix.com`), Spotify (`spotify.com`).
- Permissões da extensão: só esses domínios e `https://mais-ctrl.vercel.app/*`. Nunca `<all_urls>`.
- Nada sai do navegador antes do clique em "Registrar". Botões do cartão: Registrar, Agora não, Nunca neste site.
- Só moeda real (BRL). Valor positivo.
- Dados enviados: loja, domínio, item, valor, data, tipo, ciclo, categoria, link sem parâmetros, número do pedido. Nada de cartão, CPF, endereço, senha ou conteúdo da página.
- A chave da extensão só registra compras. O servidor guarda só o SHA-256 dela. A pessoa pode revogar.
- Manifest V3, sem service worker de rastreio, sem `<all_urls>`.
- Textos da interface em português (pt-BR) nos arquivos novos; chaves de seção em inglês como em `sections.ts`.
- Seguir os padrões existentes: acesso ao banco com `const db = supabase as any`, funções em `supabase/functions/<nome>/index.ts`, migrações em `supabase/migrations/AAAAMMDDHHMMSS_nome.sql`.
- Migração em produção e deploy das funções só com o ok explícito da pessoa.

## Review Focus

- Valor em formato brasileiro ("R$ 1.299,90", "29,90", "1299.90"): vira o número certo.
- Mesma página de confirmação aberta ou recarregada duas vezes: não pergunta de novo e o servidor não duplica.
- Chave ausente, inválida ou revogada: o cartão pede para conectar e nada é enviado.
- Entrada hostil ou absurda (valor zero, negativo ou gigante, item com HTML ou 10 mil caracteres, domínio fora da lista): rejeitada ou cortada, nunca gravada como veio.
- Pedido com vários itens e frete: registra o total do pedido, com item "N itens"; o link nunca leva parâmetros (podem conter tokens).

---

### Task 1: Banco e lógica compartilhada

**Files:**
- Create: `supabase/migrations/20261220120000_web_purchases.sql`
- Create: `supabase/functions/_shared/purchase.ts` (sem APIs do Deno; testável no Node)
- Create: `vitest.config.ts`, `supabase/functions/_shared/purchase.test.ts`
- Modify: `package.json` (devDependencies `vitest`, `jsdom`; script `"test": "vitest run"`)

**Interfaces:**
- Produces, em `purchase.ts`:
  - `export const ALLOWED_DOMAINS: readonly string[]` (os cinco domínios das Global Constraints)
  - `export type PurchaseInput = { store: string; store_domain: string; item: string; amount: number; purchased_on: string; kind: "purchase" | "subscription"; billing_cycle: "monthly" | "yearly" | null; category: string; url: string | null; order_id: string | null }`
  - `export function validatePurchase(raw: unknown): { ok: true; value: PurchaseInput } | { ok: false; error: string }`
  - `export function stripUrl(raw: string): string | null` (devolve `https://host/caminho` sem `?` nem `#`; `null` se inválida)
  - `export function purchaseHash(p: Pick<PurchaseInput, "store_domain" | "order_id" | "item" | "amount" | "purchased_on">): Promise<string>` (SHA-256 hex via Web Crypto; com `order_id`, usa só domínio + pedido)

- [ ] **Step 1: Instalar vitest e jsdom e criar `vitest.config.ts`** com `environment: "jsdom"`, `include` dos `**/*.test.ts`, alias `@` para `src`. Rodar `npx vitest run` e ver "No test files found".
- [ ] **Step 2: Escrever `purchase.test.ts`** com estes casos (valores exatos):
  - `validatePurchase` aceita `{store:"Mercado Livre", store_domain:"www.mercadolivre.com.br", item:"Fone Bluetooth", amount:129.9, purchased_on:"2026-12-20", kind:"purchase", billing_cycle:null, category:"Shopping", url:"https://www.mercadolivre.com.br/pedido/123?token=abc", order_id:"123"}` e devolve `url === "https://www.mercadolivre.com.br/pedido/123"`.
  - rejeita: `amount` 0, -5, 1e9, `"12"` (string); `store_domain:"evil.com"`; `store_domain:"mercadolivre.com.br.evil.com"`; `purchased_on:"20/12/2026"`; `kind:"x"`; `billing_cycle:"weekly"`.
  - corta `item` de 10 mil caracteres para 200 e remove `<` e `>`; `store` corta em 60; `category` corta em 40.
  - `purchaseHash`: dois pedidos com mesmo `order_id` e itens diferentes dão o mesmo hash; sem `order_id`, mudar o valor muda o hash.
  - `stripUrl("javascript:alert(1)")` é `null`; `stripUrl("https://a.com/x?y=1#z")` é `"https://a.com/x"`.
- [ ] **Step 3: Rodar `npx vitest run`** e ver os testes falharem (módulo não existe).
- [ ] **Step 4: Implementar `purchase.ts`** conforme as assinaturas. Domínio aceito se for igual a um da lista ou terminar com `.` + item da lista. Valor máximo 1_000_000.
- [ ] **Step 5: Rodar `npx vitest run`** e ver tudo passar.
- [ ] **Step 6: Escrever a migração** com duas tabelas e RLS, no estilo de `20261218200000_bank_transactions.sql`:
  - `web_purchases` com as colunas da seção "Banco" do spec (`store_domain` e `url` aceitam nulo; `source` padrão `'manual'`; único `(user_id, hash)`; índice `(user_id, purchased_on desc)`); política `for all` do próprio `user_id`.
  - `extension_tokens` (`id`, `user_id`, `token_hash` único, `label`, `created_at`, `last_used_at`, `revoked_at`); política só de `select` e `update` (revogar) do próprio `user_id`; sem `insert` para `authenticated`.
- [ ] **Step 7: Commit** (`git add` dos arquivos acima; mensagem "Compras online: tabelas e validação compartilhada").

### Task 2: Funções da chave e do registro

**Files:**
- Create: `supabase/functions/extension-connect/index.ts`, `supabase/functions/extension-register/index.ts`
- Modify: `supabase/config.toml` (`[functions.extension-connect] verify_jwt = true`, `[functions.extension-register] verify_jwt = false`)

**Interfaces:**
- Consumes: `validatePurchase`, `purchaseHash` da Task 1.
- Produces (HTTP):
  - `POST extension-connect` com login, corpo `{ label?: string }` → `200 { token: string, id: string }`. `token` tem prefixo `mce_` + 32 bytes aleatórios em base64url; só o SHA-256 vai para `extension_tokens`.
  - `POST extension-register`, cabeçalho `Authorization: Bearer mce_…`, corpo `PurchaseInput` → `200 { id: string, duplicate: boolean }`; `401` chave desconhecida ou revogada; `400 { error }` validação; `429` mais de 30 registros no último minuto para a mesma chave.

- [ ] **Step 1: Implementar `extension-connect`** seguindo o cabeçalho CORS e o `json()` de `asset-detail/index.ts`; identifica a pessoa pelo JWT; insere com a chave de serviço (`SUPABASE_SERVICE_ROLE_KEY`).
- [ ] **Step 2: Implementar `extension-register`**: procura o hash do token, rejeita revogado, atualiza `last_used_at`, valida, calcula o hash, insere com `onConflict (user_id, hash)` ignorando duplicado (e responde `duplicate: true`), `source = 'extension'`.
- [ ] **Step 3: Pedir o ok da pessoa** para aplicar a migração e fazer deploy das duas funções (MCP Supabase). Só então aplicar.
- [ ] **Step 4: Verificar com `curl`** (chave criada pelo painel na Task 3, ou direto no banco para o teste): sem cabeçalho dá `401`; compra válida dá `200` e `duplicate:false`; a mesma de novo dá `duplicate:true`; domínio `evil.com` dá `400`; chave revogada dá `401`. Anotar as respostas no commit.
- [ ] **Step 5: Commit** ("Compras online: funções extension-connect e extension-register").

### Task 3: Tela "Compras online" no painel

**Files:**
- Create: `src/lib/purchases.ts`, `src/lib/purchases.test.ts`, `src/hooks/usePurchases.ts`, `src/components/purchases/PurchasesTab.tsx`
- Modify: `src/components/dashboard/shell/sections.ts` (seção `purchases`, ícone `ShoppingBag`, dica "Purchases the +Ctrl extension and you registered, by month."), `src/components/dashboard/shell/AppShell.tsx` (incluir `"purchases"` na lista "Dinheiro", depois de `"statement"`), `src/pages/Dashboard.tsx` (novo `case "purchases"`), `src/pages/Privacy.tsx` (parágrafo da extensão), `src/components/dashboard/AddSubscriptionDialog.tsx` (prop opcional `initial?: { name; value; frequency; website }`)

**Interfaces:**
- Produces, em `src/lib/purchases.ts`:
  - `export type Purchase = { id: string; store: string; item: string; amount: number; purchased_on: string; kind: "purchase" | "subscription"; billing_cycle: "monthly" | "yearly" | null; category: string; url: string | null; source: "extension" | "manual" }`
  - `export function monthSummary(rows: Purchase[], month: string): { total: number; count: number; byStore: { store: string; total: number }[]; byCategory: { category: string; total: number }[] }` (`month` = `"AAAA-MM"`; listas em ordem decrescente de total)
- Produces, em `usePurchases.ts`: `usePurchases(): { purchases: Purchase[]; add(p: Omit<Purchase,"id"|"source">): Promise<void>; remove(id: string): Promise<void>; tokens: { id: string; label: string; last_used_at: string | null }[]; connect(): Promise<string>; revoke(id: string): Promise<void> }`

- [ ] **Step 1: Escrever `purchases.test.ts`**: `monthSummary` com 3 compras em 2026-12 (Mercado Livre 100, Mercado Livre 50, Netflix 39,90) e uma em 2026-11 devolve `total 189.9`, `count 3`, `byStore[0] = {store:"Mercado Livre", total:150}`; mês vazio devolve zeros e listas vazias.
- [ ] **Step 2: Rodar, ver falhar; implementar `monthSummary`; rodar, ver passar.**
- [ ] **Step 3: Implementar `usePurchases`** no padrão de `useStatement.ts` (TanStack Query, chave `["web-purchases", user?.id]`). `add` grava direto em `web_purchases` com `source: "manual"` e hash `crypto.randomUUID()`. `connect` chama `extension-connect` e então `window.postMessage({ type: "maisctrl-extension-token", token }, window.location.origin)`; o texto da tela mostra o token uma vez para o caso de a extensão não estar instalada.
- [ ] **Step 4: Implementar `PurchasesTab`**: seletor de mês, total e contagem, listas por loja e por categoria, lista de compras com apagar, formulário "Adicionar à mão", botão "Adicionar às assinaturas" nas linhas `kind = "subscription"` (abre `AddSubscriptionDialog` com `initial`, respeitando o limite do plano), bloco "+Ctrl Extension" com Conectar, lista de conexões e Revogar.
- [ ] **Step 5: Ligar a seção** em `sections.ts`, `AppShell.tsx` e `Dashboard.tsx`; acrescentar o parágrafo em `Privacy.tsx`.
- [ ] **Step 6: Verificar no navegador** (`preview_start` `heroui-branch`): a seção aparece no menu, cadastro manual aparece no resumo, apagar funciona, Conectar mostra o token, Revogar bloqueia a chave (checar com `curl` da Task 2). `npm run build` e `npx eslint` nos arquivos novos sem erros.
- [ ] **Step 7: Commit** ("Compras online: tela no painel").

### Task 4: Esqueleto da extensão e ligação com a conta

**Files:**
- Create: `extension/manifest.json`, `extension/build.mjs`, `extension/src/api.ts`, `extension/src/storage.ts`, `extension/src/connect.content.ts`, `extension/README.md`, `extension/src/storage.test.ts`
- Modify: `.gitignore` (`extension/dist`), `package.json` (script `"ext:build": "node extension/build.mjs"`)

**Interfaces:**
- Produces:
  - `storage.ts`: `getToken(): Promise<string | null>`, `setToken(t: string): Promise<void>`, `clearToken(): Promise<void>`, `isMuted(domain: string): Promise<boolean>`, `mute(domain: string): Promise<void>`, `wasAsked(key: string): Promise<boolean>`, `markAsked(key: string): Promise<void>` (tudo em `chrome.storage.local`)
  - `api.ts`: `registerPurchase(p: PurchaseInput): Promise<"ok" | "duplicate" | "no-token" | "revoked" | "error">` (importa o tipo de `supabase/functions/_shared/purchase.ts`; URL da função `https://odiyieecbvospaqmbyjf.supabase.co/functions/v1/extension-register`)

- [ ] **Step 1: Escrever `storage.test.ts`** com um `chrome.storage.local` falso: `setToken` depois `getToken` devolve o valor; `clearToken` devolve `null`; `mute("netflix.com")` faz `isMuted` ser `true`; `markAsked("x")` faz `wasAsked("x")` ser `true`.
- [ ] **Step 2: Rodar, ver falhar; implementar `storage.ts`; rodar, ver passar.**
- [ ] **Step 3: Implementar `api.ts`**: `401` vira `"revoked"` (e limpa o token), sem token devolve `"no-token"` sem fazer requisição.
- [ ] **Step 4: Escrever `manifest.json`** (MV3): `name` "+Ctrl Extension", `permissions: ["storage"]`, `host_permissions` só com os cinco domínios e o domínio do +Ctrl, um `content_scripts` para o domínio do +Ctrl (`connect.content.js`, ouve o `postMessage` do tipo `maisctrl-extension-token`, confere `event.origin`, guarda o token e responde `{type:"maisctrl-extension-connected"}`) e outro para as lojas (arquivo da Task 5). Ícones gerados a partir de `public/icons`.
- [ ] **Step 5: Escrever `build.mjs`** com esbuild (empacota cada `*.content.ts` em IIFE, copia manifest e ícones para `extension/dist`) e o `README.md` com "como instalar": `npm run ext:build`, `chrome://extensions`, Modo do desenvolvedor, Carregar sem compactação, escolher `extension/dist`.
- [ ] **Step 6: Verificar**: `npm run ext:build` gera `extension/dist`; carregar no Chrome sem erro no manifest; na tela do painel, Conectar faz a extensão guardar a chave (conferir em `chrome://extensions` > Inspecionar > `chrome.storage.local`).
- [ ] **Step 7: Commit** ("+Ctrl Extension: esqueleto e conexão com a conta").

### Task 5: Cartão de confirmação e fluxo de decisão

**Files:**
- Create: `extension/src/overlay.ts`, `extension/src/flow.ts`, `extension/src/flow.test.ts`, `extension/src/stores.content.ts`

**Interfaces:**
- Consumes: Task 4 (`storage`, `api`) e `PurchaseInput`.
- Produces:
  - `type Detected = Omit<PurchaseInput, "category" | "url"> & { url: string }` (o que um adaptador devolve; a categoria vem de `categorize` de `src/lib/statement.ts`)
  - `flow.ts`: `handleDetected(d: Detected, ui: { ask(d: Detected, connected: boolean): Promise<{ action: "register" | "later" | "never"; edited: Detected }> }): Promise<"registered" | "duplicate" | "later" | "never" | "muted" | "already-asked" | "needs-connect" | "error">`
  - `overlay.ts`: `showOverlay(d: Detected, connected: boolean): Promise<{ action: "register" | "later" | "never"; edited: Detected }>` (Shadow DOM; campos editáveis de valor e categoria; texto "Registrar esta compra no +Ctrl?")

- [ ] **Step 1: Escrever `flow.test.ts`** com `ui` e `storage`/`api` falsos:
  - sem token: devolve `"needs-connect"` e `registerPurchase` não é chamado;
  - domínio silenciado: `"muted"`, `ui.ask` não é chamado;
  - mesma chave `store_domain|order_id` já perguntada: `"already-asked"`;
  - ação `"later"`: `"later"` e nada enviado; ação `"never"`: `mute` chamado e `"never"`;
  - ação `"register"` com valor editado para 99.9: `registerPurchase` recebe `amount 99.9` e a `url` sem parâmetros; resposta `"duplicate"` vira `"duplicate"`.
- [ ] **Step 2: Rodar, ver falhar; implementar `flow.ts`; rodar, ver passar.** `markAsked` é chamado ao mostrar o cartão, antes da resposta.
- [ ] **Step 3: Implementar `overlay.ts`** (cartão fixo no canto inferior direito, tema escuro com o verde `#1FD18A`, botões Registrar, Agora não, Nunca neste site; sem dependências de CSS da página).
- [ ] **Step 4: Implementar `stores.content.ts`**: escolhe o adaptador pelo domínio (registro da Task 6), roda uma vez ao carregar e de novo quando a URL mudar (sites de página única), e passa o resultado a `handleDetected`.
- [ ] **Step 5: Commit** ("+Ctrl Extension: cartão de confirmação e fluxo").

### Task 6: Adaptadores das cinco lojas

**Files:**
- Create: `extension/src/adapters/money.ts`, `extension/src/adapters/jsonld.ts`, `extension/src/adapters/index.ts`, `extension/src/adapters/{mercadolivre,amazon,shopee,netflix,spotify}.ts`, `extension/src/adapters/adapters.test.ts`, `extension/src/adapters/fixtures/*.html`

**Interfaces:**
- Produces:
  - `money.ts`: `parseBRL(text: string): number | null`
  - `jsonld.ts`: `readOrderJsonLd(doc: Document): { orderId: string | null; total: number | null; items: string[] } | null` (lê `schema.org/Order` em `script[type="application/ld+json"]`)
  - `type Adapter = { domain: string; detect(url: URL, doc: Document): Detected | null }` e `export function adapterFor(hostname: string): Adapter | null` em `index.ts`

- [ ] **Step 1: Escrever os testes**:
  - `parseBRL`: `"R$ 1.299,90"` → `1299.9`; `"29,90"` → `29.9`; `"1299.90"` → `1299.9`; `"R$ 0,00"` → `null`; `"grátis"` → `null`; `"R$ 12,5"` → `12.5`.
  - `adapterFor("www.mercadolivre.com.br")` devolve o adaptador do Mercado Livre; `adapterFor("evil.com")` devolve `null`.
  - Para cada loja: um fixture de confirmação devolve `Detected` com loja, valor e `kind` esperados (Netflix e Spotify com `kind: "subscription"` e ciclo `monthly`); um fixture de página que não é confirmação (home ou carrinho) devolve `null`; fixture com dois itens e frete devolve `item: "2 itens"` e o total.
- [ ] **Step 2: Rodar, ver falhar; implementar `money.ts` e `jsonld.ts`; implementar os adaptadores** (cada um: padrão de endereço da página de confirmação, depois JSON-LD de `Order` quando existir, depois seletores da página; se o valor não for lido com certeza, devolve `null`). Rodar, ver passar.
- [ ] **Step 3: Pedir à pessoa páginas reais.** Os fixtures iniciais são escritos de memória da estrutura dos sites e podem estar errados. Pedir que salve (Ctrl+S, "Página da Web, somente HTML") a página de confirmação de uma compra real de cada loja, trocar os fixtures por elas, ajustar os adaptadores até os testes passarem e remover dados pessoais dos fixtures.
- [ ] **Step 4: Verificar na prática**: `npm run ext:build`, recarregar a extensão, fazer (ou reabrir) uma confirmação real em cada loja disponível, ver o cartão, registrar e conferir a compra na tela "Compras online". Anotar quais lojas foram confirmadas e quais ficaram só com fixture.
- [ ] **Step 5: Commit** ("+Ctrl Extension: adaptadores das cinco lojas").

### Task 7: Insights de fim de mês

**Files:**
- Create: `src/lib/purchaseInsights.ts`, `src/lib/purchaseInsights.test.ts`
- Modify: `src/components/purchases/PurchasesTab.tsx`

**Interfaces:**
- Consumes: `Purchase`, `monthSummary` (Task 3).
- Produces: `export function monthInsights(rows: Purchase[], month: string): { id: string; text: string }[]` (texto em português; no máximo 5; vazio se o mês não tem compras)

- [ ] **Step 1: Escrever `purchaseInsights.test.ts`**: com compras de 2026-11 (total 200) e 2026-12 (total 300, maior compra "Fone" 180 no Mercado Livre, uma assinatura nova "Spotify" que não existia em novembro) devolve textos que contêm "50%" a mais que no mês anterior, "Fone" como maior compra, "Mercado Livre" como loja que mais pesou e "Spotify" como assinatura nova; mês sem compras devolve `[]`; mês anterior sem dados não gera comparação e não divide por zero.
- [ ] **Step 2: Rodar, ver falhar; implementar `monthInsights` com regras simples (sem IA); rodar, ver passar.**
- [ ] **Step 3: Mostrar os insights** em um cartão no topo da `PurchasesTab` quando o mês selecionado já terminou ou estamos nos últimos 3 dias dele.
- [ ] **Step 4: Verificar no navegador** com compras de dois meses (cadastro manual), `npm run build` sem erros e `npx vitest run` com tudo verde.
- [ ] **Step 5: Commit** ("Compras online: insights de fim de mês").

---

## Autorrevisão

- Spec: tabelas e RLS (T1), funções (T2), tela, conexão, revogação, privacidade, cadastro manual (T3), extensão, permissões, cartão com três botões e ligação (T4, T5), cinco lojas (T6), insights (T7). Sem tarefa para Chrome Web Store, Firefox e Safari, de propósito (não objetivos).
- Desvio do spec: criar a assinatura passa pelo botão "Adicionar às assinaturas" da tela, que abre o diálogo existente. Assim o limite do plano grátis (5 assinaturas) continua valendo, o que uma função direta ignoraria.
- Tipos: `PurchaseInput` (T1) é usado em T2, T4 e T5; `Detected` (T5) em T6; `Purchase` e `monthSummary` (T3) em T7.
