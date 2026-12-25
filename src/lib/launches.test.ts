import { describe, expect, it } from "vitest";
import { frame, imagesOf, inLang, launchFor, missing, nextVersion, safeImage, safeLink, slugOf, statusOf, toLaunch, toRow, type Launch } from "./launches";

const NOW = Date.parse("2026-12-26T12:00:00Z");
const launch = (p: Record<string, unknown> = {}): Launch => toLaunch({ id: "a", version: "1.6", title: "Couple", description: "Frase", color: "salmon", is_published: true, show_modal: true, audience: "all", published_at: "2026-12-25T12:00:00Z", chapters: [{ id: "c", title: "Calendário", text: "Texto", image: "/news/x.webp", link: "/mais2/calendario", cta: "Abrir", steps: [{ title: "Marque", text: "Ali", x: 40, y: 20, z: 2 }] }], notes: [], ...p });
const viewer = { premium: false, couple: false, since: "2026-01-01T00:00:00Z" };

describe("novidades", () => {
  it("aceita linha antiga e dado torto sem quebrar", () => {
    const old = toLaunch({ id: "v", version: "1.0.0", title: "Antigo", description: "x", is_published: true, published_at: "2025-01-01" });
    expect([old.tone, old.chapters, old.showModal, old.audience]).toEqual(["mint", [], false, "all"]);
    const bad = toLaunch({ color: "roxo", chapters: [null, "x", { steps: [{ x: 900, y: "a", z: 99 }], image: "javascript:alert(1)", link: "https://fora.com" }], notes: "não", audience: "todos" });
    expect(bad.chapters).toHaveLength(1);
    expect(bad.chapters[0]).toMatchObject({ image: null, link: null, steps: [{ x: 100, y: 50, z: 3 }] });
    expect([bad.tone, bad.notes, bad.audience]).toEqual(["mint", [], "all"]);
  });
  it("vai e volta do banco sem perder nada", () => { const l = launch({ title_en: "Couple", notes: [{ kind: "fix", text: "Mapa", en: "Map" }] }); expect(toLaunch({ id: "a", ...toRow(l) })).toEqual(l); });
  it("só aceita botão interno e imagem segura", () => {
    expect([safeLink("/mais2"), safeLink("//fora.com"), safeLink("/\\fora.com"), safeLink("https://fora.com"), safeLink("javascript:1")]).toEqual(["/mais2", null, null, null, null]);
    expect([safeImage("/news/a.webp"), safeImage("https://x.co/a.png"), safeImage("http://x.co/a.png"), safeImage("//x.co/a"), safeImage("data:x")]).toEqual(["/news/a.webp", "https://x.co/a.png", null, null, null]);
  });
  it("mostra só o mais novo, uma vez", () => {
    const older = launch({ id: "old", published_at: "2026-12-20T12:00:00Z" });
    expect(launchFor([older, launch()], [], viewer, NOW)?.id).toBe("a");
    expect(launchFor([older, launch()], ["a"], viewer, NOW)).toBeNull(); // não volta para o antigo
  });
  it("respeita agenda, rascunho, público e quem chegou depois", () => {
    expect(launchFor([launch({ published_at: "2026-12-27T12:00:00Z" })], [], viewer, NOW)).toBeNull();
    expect(launchFor([launch({ is_published: false })], [], viewer, NOW)).toBeNull();
    expect(launchFor([launch({ show_modal: false })], [], viewer, NOW)).toBeNull();
    expect(launchFor([launch({ audience: "premium" })], [], viewer, NOW)).toBeNull();
    expect(launchFor([launch({ audience: "free" })], [], viewer, NOW)?.id).toBe("a");
    expect(launchFor([launch({ audience: "couple" })], [], { ...viewer, couple: true }, NOW)?.id).toBe("a");
    expect(launchFor([launch()], [], { ...viewer, since: "2026-12-26T00:00:00Z" }, NOW)).toBeNull();
    expect([statusOf(launch(), NOW), statusOf(launch({ published_at: "2027-01-01" }), NOW), statusOf(launch({ is_published: false }), NOW)]).toEqual(["live", "scheduled", "draft"]);
  });
  it("usa o inglês só onde existe", () => {
    const l = inLang(launch({ title_en: "Couple space", chapters: [{ title: "Calendário", text: "Texto", en: { title: "Calendar" }, steps: [{ title: "Marque", text: "Ali", en: { text: "There" } }] }] }), true);
    expect([l.title, l.description, l.chapters[0].title, l.chapters[0].text, l.chapters[0].steps[0].title, l.chapters[0].steps[0].text]).toEqual(["Couple space", "Frase", "Calendar", "Texto", "Marque", "There"]);
  });
  it("troca a foto do site pela do idioma e não mexe na enviada", () => {
    const l = inLang(launch({ cover_url: "/news/pt/a.webp", chapters: [{ title: "A", image: "https://x.co/news/pt/b.webp" }] }), true);
    expect([l.cover, l.chapters[0].image]).toEqual(["/news/en/a.webp", "https://x.co/news/pt/b.webp"]);
  });
  it("cada passo pode ter a sua foto", () => {
    const l = launch({ chapters: [{ id: "c", title: "Compras", text: "x", image: "/news/pt/a.webp", steps: [{ title: "Instale", text: "x", image: "/news/pt/b.webp" }, { title: "Veja", text: "x", image: "javascript:1" }] }] });
    expect(l.chapters[0].steps.map((s) => s.image)).toEqual(["/news/pt/b.webp", undefined]);
    expect(imagesOf(l)).toEqual(["/news/pt/a.webp", "/news/pt/b.webp"]);
    expect(inLang(l, true).chapters[0].steps.map((s) => s.image)).toEqual(["/news/en/b.webp", undefined]);
    expect(toLaunch({ id: "a", ...toRow(l) })).toEqual(l);
  });
  it("cria endereço e próxima versão", () => {
    expect([slugOf({ id: "1", title: "Cartões e Configurações" }), slugOf({ id: "1", title: "+" })]).toEqual(["cartoes-e-configuracoes", "1"]);
    expect([nextVersion(["1.3.0", "1.10", "1.9"]), nextVersion([]), nextVersion(["beta"])]).toEqual(["1.11", "1.0", "1.0"]);
  });
  it("enquadra sem sobrar borda", () => {
    const box = { w: 600, h: 400 }, img = { w: 1264, h: 859 };
    for (const [x, y, z] of [[0, 0, 2], [100, 100, 2], [50, 50, 1], [84, 10, 1.5]]) {
      const f = frame(box, img, x, y, z);
      expect(f.left).toBeLessThanOrEqual(0); expect(f.top).toBeLessThanOrEqual(0);
      expect(f.left + f.w).toBeGreaterThanOrEqual(box.w - 0.001); expect(f.top + f.h).toBeGreaterThanOrEqual(box.h - 0.001);
      expect(f.pin.x).toBeGreaterThanOrEqual(0); expect(f.pin.x).toBeLessThanOrEqual(box.w + 0.001);
    }
    expect(frame(box, img, 50, 50, 2).pin).toEqual({ x: 300, y: 200 });
  });
  it("diz o que falta para lançar", () => {
    expect(missing(launch())).toEqual([]);
    expect(missing(launch({ title: " ", chapters: [] }))).toEqual(["Dê um nome ao lançamento.", "Adicione pelo menos uma parte ou uma mudança.", "O modal precisa de pelo menos uma parte."]);
    expect(missing(launch({ chapters: [{ title: "Mapa", text: "x", link: "/a" }] }))).toEqual(["Mapa: falta a imagem.", "Mapa: escreva o texto do botão."]);
    expect(imagesOf(launch({ cover_url: "/news/capa.webp" }))).toEqual(["/news/capa.webp", "/news/x.webp"]);
  });
});
