import { Bus, GraduationCap, HeartPulse, House, Lightbulb, PartyPopper, PawPrint, ReceiptText, Repeat, ShoppingCart, Utensils, Wifi, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Moradia: House, "Contas da casa": Lightbulb, "Internet e celular": Wifi, Transporte: Bus, Saúde: HeartPulse, Educação: GraduationCap,
  // só no Couple
  Mercado: ShoppingCart, Restaurante: Utensils, Assinaturas: Repeat, Lazer: PartyPopper, "Filhos e pets": PawPrint,
};

export const FixedIcon = ({ category }: { category: string }) => {
  const Icon = ICONS[category] ?? ReceiptText;
  return <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><Icon className="h-4 w-4" /></span>;
};
