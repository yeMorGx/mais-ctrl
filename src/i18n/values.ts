import { isEn } from "./lang";

/**
 * Textos gravados no banco em português (categorias e registro de atividades do Couple).
 * O valor salvo não muda com o idioma; só o que aparece na tela.
 */
const EN: Record<string, string> = {
  Moradia: "Housing", "Contas da casa": "Household bills", "Internet e celular": "Internet and phone", Transporte: "Transport",
  "Saúde": "Health", "Educação": "Education", Outros: "Other", Outro: "Other", Mercado: "Groceries", Restaurante: "Restaurants",
  Assinaturas: "Subscriptions", Lazer: "Entertainment", "Filhos e pets": "Kids and pets", "Alimentação": "Food", Compras: "Shopping",
  Renda: "Income", Entradas: "Money in", "Transferências": "Transfers", "Impostos e taxas": "Taxes and fees",
  "Sem descrição": "No description", Pessoal: "Personal", Trabalho: "Work", Financeiro: "Finance", Casa: "Home", "Eletrônicos": "Electronics",
  Roupas: "Clothes", Viagem: "Travel", "Eletrodomésticos": "Appliances", "Móveis": "Furniture", Geral: "General",
  Estudos: "Studies",
  "Manutenção": "Maintenance", "Óleo": "Oil", Pneu: "Tires", Lavagem: "Car wash", "Aluguel do veículo": "Vehicle rental",
  "Pedágio ou estacionamento": "Tolls or parking", Ajudante: "Helper", "Desconto ou multa": "Deduction or fine",
  Clientes: "Clients", "Vendas no balcão": "Counter sales", Insumos: "Supplies", Embalagens: "Packaging", Aluguel: "Rent", "Luz e internet": "Power and internet",
  Ferramentas: "Tools", Frete: "Shipping", "Divulgação": "Advertising", Impostos: "Taxes", Contador: "Accountant",
  "editou a renda": "edited the income", "adicionou a renda": "added the income", "excluiu a renda": "deleted the income",
  "editou o sonho": "edited the dream", "criou o sonho": "created the dream", "excluiu o sonho": "deleted the dream",
  "editou o bem": "edited the asset", "adicionou o bem": "added the asset", "excluiu o bem": "deleted the asset",
  adicionou: "added", editou: "edited", excluiu: "deleted", removeu: "removed", pagou: "paid",
  "marcou como paga": "marked as paid", "marcou como pendente": "marked as pending", "guardou para": "saved for",
};
const PATTERNS: [RegExp, string][] = [
  [/^trouxe (\d+) contas? do Meu espaço$/, "brought $1 bill(s) from My space"],
  [/^marcou o acerto de (.+)$/, "marked the $1 settlement"],
  [/^desfez o acerto de (.+)$/, "undid the $1 settlement"],
  [/^(adicionou|editou|removeu) investimento$/, "changed an investment"],
];

export const tv = <T extends string | null | undefined>(v: T): T => {
  if (!isEn || !v) return v;
  if (EN[v]) return EN[v] as T;
  for (const [re, to] of PATTERNS) if (re.test(v)) return v.replace(re, to) as T;
  return v;
};
