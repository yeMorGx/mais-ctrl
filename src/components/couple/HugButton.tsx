import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { CORAL } from "./CoupleLove";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/** Um toque manda "está pensando em você" para o celular do par. */
export const HugButton = ({ to, demo }: { to: string; demo?: boolean }) => {
  const { toast } = useToast();
  const still = useReducedMotion();
  const [busy, setBusy] = useState(false), [burst, setBurst] = useState(0);
  const send = async () => {
    setBusy(true);
    const { data, error } = demo ? { data: "sent", error: null } : await db.rpc("couple_hug");
    setBusy(false);
    if (error) return toast({ title: "Não deu para mandar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    if (data === "sent") { setBurst((n) => n + 1); toast({ title: `Carinho enviado para ${to}` }); }
    else if (data === "wait") toast({ title: "Você acabou de mandar", description: "Dá para mandar outro em 5 minutos." });
    else toast({ title: `${to} não recebe avisos no celular`, description: "Precisa ter o app Android com os avisos ligados." });
  };
  return (
    <span className="relative">
      <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" disabled={busy} aria-label={`Mandar um carinho para ${to}`} title={`Mandar um carinho para ${to}`} onClick={send}><Heart className="h-4 w-4" style={{ color: CORAL, fill: CORAL }} /></Button>
      <AnimatePresence>
        {burst > 0 && !still && [-22, 0, 20].map((x, i) => (
          <motion.span key={`${burst}-${x}`} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2" initial={{ opacity: 0, x: -7, y: 0, scale: 0.5 }} animate={{ opacity: [0, 1, 0], x: x - 7, y: 64 + i * 8, scale: 1 }} transition={{ duration: 1.1, delay: i * 0.08, ease: "easeOut" }}>
            <Heart className="h-3.5 w-3.5" style={{ color: CORAL, fill: CORAL }} />
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
};
