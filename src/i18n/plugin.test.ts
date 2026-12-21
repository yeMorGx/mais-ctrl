import { describe, expect, it } from "vitest";
import { translate } from "../../i18n/plugin.mjs";

const dict = { soltas: [], all: { Salvar: "Save", Moradia: "Housing", "Olá, {0}. Faltam {1}": "{1} left, {0}", pago: "paid" }, files: {} };
const run = (code: string) => {
  const edits = (translate(code, "src/x.tsx", dict) as [number, number, string][]).sort((a, b) => b[0] - a[0]);
  return edits.reduce((s, [a, b, t]) => s.slice(0, a) + t + s.slice(b), code);
};

describe("plugin de idioma", () => {
  it("troca textos de tela, atributos e textos com variáveis em outra ordem", () => {
    expect(run('const a = <b title="Salvar">Salvar </b>;')).toBe('const a = <b title={(__en?"Save":"Salvar")}>{(__en?"Save ":"Salvar ")}</b>;');
    expect(run("const a = `Olá, ${nome}. Faltam ${n}`;")).toBe("const a = (__en?`${n} left, ${nome}`:`Olá, ${nome}. Faltam ${n}`);");
  });
  it("não mexe em valores gravados no banco nem em códigos internos", () => {
    for (const code of ['const r = { category: "Moradia" };', 'if (c === "Moradia") x();', 'const a = <SelectItem value="Moradia" />;', 'const s = "pago";', 'const o = { Moradia: 1 };'])
      expect(run(code)).toBe(code);
  });
});
