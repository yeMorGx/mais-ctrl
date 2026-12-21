// Empacota a extensão em extension/dist: um arquivo por *.content.ts, o manifest e os ícones.
import { build } from "esbuild";
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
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
console.log(`+Ctrl Extension pronta em ${dist}`);
