import { describe, expect, it } from "vitest";
import { cityKey, readSpots, readStations, stationId, summarize } from "./fuel";

const HEAD = "\uFEFFRegiao - Sigla;Estado - Sigla;Municipio;Revenda;CNPJ da Revenda;Nome da Rua;Numero Rua;Complemento;Bairro;Cep;Produto;Data da Coleta;Valor de Venda;Valor de Compra;Unidade de Medida;Bandeira";
const line = (city: string, id: string, product: string, date: string, price: string, extra = "", state = "SP") => `SE;${state};${city};POSTO ${id} LTDA; ${id};RUA DAS FLORES;10;${extra};VILA DA PENHA;01000-000;${product};${date};${price};;R$ / litro;BRANCA`;
const csv = (...l: string[]) => [HEAD, ...l].join("\r\n");

describe("ANP", () => {
  it("lê preço, data e endereço, e separa a aditivada da comum", () => {
    const list = readStations(csv(line("SAO PAULO", "1", "GASOLINA", "15/12/2026", "5,49"), line("SAO PAULO", "1", "GASOLINA ADITIVADA", "15/12/2026", "5,99")));
    expect(list).toEqual([{ state: "SP", city: "SAO PAULO", id: "1", name: "Posto 1 Ltda", address: "Rua das Flores, 10 - Vila da Penha", brand: "Branca", fuel: "gasolina", day: "2026-12-15", price: 5.49 }, expect.objectContaining({ id: "1", fuel: "aditivada", price: 5.99 })]);
  });
  it("ponto e vírgula entre aspas não troca as colunas", () => {
    expect(readStations(csv(line("SAO PAULO", "1", "ETANOL", "15/12/2026", "4,29", '"LOTE 1; QUADRA 2"')))[0]).toMatchObject({ fuel: "etanol", price: 4.29 });
  });
  it("para se o arquivo mudar de formato", () => { expect(() => readStations("Estado;Preco\r\nSP;5")).toThrow("mudou de formato"); });
  it("usa só a semana mais recente e a coleta mais nova de cada posto", () => {
    const rows = summarize(readStations(csv(
      line("SAO PAULO", "1", "GASOLINA", "14/12/2026", "6,00"), line("SAO PAULO", "1", "GASOLINA", "17/12/2026", "6,20"), line("SAO PAULO", "2", "GASOLINA", "15/12/2026", "5,80"),
      line("SAO PAULO", "3", "GASOLINA", "08/12/2026", "4,00"), line("SANTOS", "4", "GASOLINA", "07/12/2026", "7,00"),
    )), new Map([["SP|SAO PAULO", "São Paulo"]]));
    expect(rows.find((r) => r.city_key === "SAO PAULO")).toMatchObject({ city: "São Paulo", avg_price: 6, stations: 2, prices: [5.8, 6.2], first_day: "2026-12-15", last_day: "2026-12-17" });
    // Santos só tem a semana anterior: aparece com a data dela.
    expect(rows.find((r) => r.city_key === "SANTOS")).toMatchObject({ city: "Santos", avg_price: 7, last_day: "2026-12-07" });
    expect(rows.find((r) => r.city_key === "*")).toMatchObject({ state: "SP", avg_price: 6, stations: 2, prices: [] });
  });
  it("nome da cidade sem acento e sem apóstrofo", () => { expect(cityKey("Santa Bárbara d'Oeste")).toBe("SANTA BARBARA D OESTE"); });
  it("o preço leva o CNPJ do posto, só com números", () => {
    const [row] = summarize(readStations(csv(line("SANTOS", "02.280.133/0081-79", "GASOLINA", "14/12/2026", "6,18"))), new Map());
    expect(row.cheapest[0].id).toBe("02280133008179");
    expect(stationId("2280133008179")).toBe("02280133008179");
  });
  it("posição vazia, fora do Brasil ou longe da cidade não vai para o mapa", () => {
    const at = (cnpj: string, latitude: string, longitude: string) => ({ cnpj, municipio: "SANTOS", latitude, longitude });
    const spots = readSpots([at("1", "-23.95", "-46.32"), at("2", "-23,96", "-46,33"), at("3", "-23.97", "-46.30"), at("4", "", ""), at("5", "23.95", "46.32"), at("6", "-20.1", "-46.3"), at("7", "0", "-46.3")]);
    expect([...spots.keys()].map(Number)).toEqual([1, 2, 3]);
    expect(spots.get(stationId("2"))).toEqual({ lat: -23.96, lng: -46.33 });
  });
});
