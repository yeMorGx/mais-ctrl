// Escreve o versao.json que o app Android lê para avisar "Nova versão disponível".
// Uso: node scripts/versao-apk.mjs maisctrl.apk 123 versao.json
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const [, , apk, code, out] = process.argv, file = readFileSync(apk);
if (!Number.isInteger(Number(code)) || Number(code) < 1) throw new Error("Falta o número da versão");
const name = readFileSync("android/app/build.gradle", "utf8").match(/versionName "([^"]+)"/)[1];
writeFileSync(out, JSON.stringify({ code: Number(code), name, size: file.length, sha256: createHash("sha256").update(file).digest("hex") }) + "\n");
