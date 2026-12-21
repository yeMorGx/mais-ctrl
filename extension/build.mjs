// Empacota a extensão em extension/dist (um arquivo por *.content.ts, o manifest e os ícones)
// e gera public/downloads/ctrl-extension.zip, o arquivo que o site oferece para baixar.
import { build } from "esbuild";
import { zipSync } from "fflate";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "icons"), { recursive: true });

const entries = readdirSync(join(root, "src")).filter((f) => f.endsWith(".content.ts")).map((f) => join(root, "src", f));
await build({ entryPoints: entries, outdir: dist, bundle: true, format: "iife", target: "chrome110", minify: false, logLevel: "info" });

cpSync(join(root, "manifest.json"), join(dist, "manifest.json"));
for (const f of ["icon-192.png", "icon-512.png"]) cpSync(join(root, "..", "public", "icons", f), join(dist, "icons", f));

// Arquivos na raiz do zip: o Windows já cria a pasta ao extrair, e uma pasta dentro da outra esconde o manifest.
// Data fixa: o zip só muda quando a extensão muda.
const files = ["manifest.json", "connect.content.js", "stores.content.js", "icons/icon-192.png", "icons/icon-512.png"];
const zip = zipSync(Object.fromEntries(files.map((f) => [f, readFileSync(join(dist, f))])), { mtime: new Date(2026, 0, 1) });
writeFileSync(join(root, "..", "public", "downloads", "ctrl-extension.zip"), zip);
console.log(`+Ctrl Extension pronta em ${dist}`);
