import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { parseMenu, type MenuPrefs } from "@/lib/menuPref";

/** Arrumação do menu. Fica na conta de login: vale em todos os aparelhos da pessoa. */
export const useMenuPrefs = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  /** O que a pessoa acabou de mudar, enquanto não volta da conta. */
  const [draft, setDraft] = useState<MenuPrefs | null>(null);
  const saved = parseMenu(user?.user_metadata?.menu);
  const save = async () => {
    if (!draft || JSON.stringify(draft) === JSON.stringify(saved)) return;
    const { error } = await supabase.auth.updateUser({ data: { menu: draft } }).catch((error: unknown) => ({ error }));
    if (!error) return;
    setDraft(null);
    toast({ title: "Não deu para salvar o menu", description: "Ele voltou a ser como antes. Confira a internet e tente de novo.", variant: "destructive" });
  };
  return { prefs: draft ?? saved, change: setDraft, save };
};

const EVENT = "maisctrl:edit-menu";
/** Abre o editor de qualquer lugar do painel. */
export const editMenu = () => window.dispatchEvent(new Event(EVENT));
export const onEditMenu = (open: () => void) => { window.addEventListener(EVENT, open); return () => window.removeEventListener(EVENT, open); };
