import { useEffect, useState } from "react";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUserCards } from "@/hooks/useUserCards";
import { isCredit, type UserCard } from "@/lib/userCards";

const TYPED = "__digitar";

/**
 * Campo "Cartão" das faturas e parcelas: lista os cartões cadastrados e mantém a opção de digitar o nome.
 * Sem cartão cadastrado, continua sendo o campo de texto de antes.
 */
export const CardPicker = ({ id, cardId, name, placeholder, onChange }: {
  id?: string; cardId: string | null; name: string; placeholder?: string;
  onChange: (v: { card_id: string | null; card_name: string }, card?: UserCard) => void;
}) => {
  const { cards } = useUserCards();
  const [typing, setTyping] = useState(false);
  const credit = cards.filter((c) => isCredit(c) || c.id === cardId);
  const text = (
    <Input id={id} placeholder={placeholder} value={name} onChange={(e) => onChange({ card_id: null, card_name: e.target.value })} />
  );
  if (credit.length === 0) return text;
  const showText = !cardId && (typing || !!name);
  return (
    <div className="space-y-2">
      <HeroSelect aria-label="Cartão" placeholder="Escolha o cartão" value={cardId ?? (showText ? TYPED : "")}
        options={[...credit.map((c) => ({ value: c.id, label: `${c.name} · final ${c.last4}` })), { value: TYPED, label: "Outro (digitar o nome)" }]}
        onChange={(v) => {
          const card = credit.find((c) => c.id === v);
          setTyping(!card);
          if (card) onChange({ card_id: card.id, card_name: card.name }, card);
          else if (cardId) onChange({ card_id: null, card_name: "" });
        }} />
      {showText && text}
    </div>
  );
};

const NONE = "__nenhum";

/** "Em qual cartão?" da assinatura. Só aparece quando ela é paga no cartão e há cartão cadastrado para isso. */
export const SubscriptionCardField = ({ method, cardId, onChange }: { method: string; cardId: string | null; onChange: (id: string | null) => void }) => {
  const { cards, loading, failed } = useUserCards();
  const fits = cards.filter((c) => (method === "credit" ? c.kind !== "debit" : method === "debit" ? c.kind !== "credit" : false));
  const stale = !loading && !failed && !!method && !!cardId && !fits.some((c) => c.id === cardId);
  // Trocou para Pix, boleto ou outra função: o cartão antigo deixa de valer.
  useEffect(() => { if (stale) onChange(null); }, [stale, onChange]);
  if (fits.length === 0) return null;
  return (
    <div className="space-y-2">
      <Label>Em qual cartão?</Label>
      <HeroSelect aria-label="Cartão da assinatura" value={cardId ?? NONE} onChange={(v) => onChange(v === NONE ? null : v)}
        options={[{ value: NONE, label: "Não ligar a um cartão" }, ...fits.map((c) => ({ value: c.id, label: `${c.name} · final ${c.last4}` }))]} />
    </div>
  );
};
