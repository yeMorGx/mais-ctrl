# +Ctrl Extension

Extensão do Chrome (e Edge) que oferece registrar compras online no +Ctrl. Nada é enviado sem o clique em "Registrar".

## Instalar (modo desenvolvedor)

1. `npm run ext:build`
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `extension/dist`.
4. No +Ctrl, abra **Compras online** e clique em **Conectar extensão**.

## Como funciona

- `src/connect.content.ts`: roda só no site do +Ctrl e guarda a chave enviada pelo painel.
- `src/storage.ts`: chave, lojas silenciadas e compras já perguntadas (`chrome.storage.local`).
- `src/api.ts`: envia a compra confirmada para a função `extension-register`.
- Lojas permitidas: Mercado Livre, Amazon, Shopee, Netflix e Spotify. A lista vive em `supabase/functions/_shared/purchase.ts` e no `manifest.json`.
- `src/adapters/products.ts`: lê nome e foto do produto no código da página (sem OCR nem captura de tela). Se a confirmação não disser o nome, sugere o último produto aberto na mesma loja, marcado para conferir.
