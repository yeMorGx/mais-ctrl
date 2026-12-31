import { describe, expect, it } from "vitest";

// o kit de e-mail lê Deno.env ao carregar; no Node não existe
(globalThis as unknown as { Deno?: unknown }).Deno ??= { env: { get: () => undefined } };
const { joinEmail } = await import("./joinEmail");

describe("e-mail de quem entrou", () => {
  it("+Share diz quem entrou, em qual assinatura e quanto fica para cada um", () => {
    const m = joinEmail("share", "Marina Souza", { who: "Bruno", name: "Netflix", people: 2, mine: 27.95, theirs: 27.95, custom: false })!;
    expect(m.subject).toBe("Bruno entrou na divisão do Netflix");
    expect(m.html).toContain("Olá, Marina<");
    expect(m.html).toContain("R$ 27,95");
    expect(m.html).toContain("/divididas");
  });
  it("na divisão personalizada, pede para definir a parte de quem entrou", () => {
    const m = joinEmail("share", "Marina", { who: "Bruno", name: "Netflix", people: 2, mine: 55.9, theirs: 0, custom: true })!;
    expect(m.html).toContain("Defina a parte de Bruno");
    expect(m.html).not.toContain("Parte de Bruno");
  });
  it("+Couple avisa que o espaço é dos dois", () => {
    const m = joinEmail("couple", "Marina", { who: "Bruno" })!;
    expect(m.subject).toBe("Bruno entrou no +Couple");
    expect(m.html).toContain("/mais2");
  });
  it("nome de pessoa e de assinatura nunca viram código nem quebram o assunto", () => {
    const m = joinEmail("share", "<b>x</b>", { who: "<img src=x>\r\nBcc: a@b.c", name: "<script>", people: 2, mine: 1, theirs: 1, custom: false })!;
    expect(m.html).not.toMatch(/<img src=x>|<script>|<b>x/);
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
  it("sem nome, não deixa buraco na frase", () => {
    expect(joinEmail("couple", "", {})!.subject).toBe("Seu par entrou no +Couple");
    expect(joinEmail("share", "", { name: "Netflix" })!.subject).toBe("Alguém entrou na divisão do Netflix");
    expect(joinEmail("outro", "", {})).toBeNull();
  });
});
