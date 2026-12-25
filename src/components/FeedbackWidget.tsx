import { useEffect, useState } from "react";
import { MessageCircleHeart, X, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "react-router-dom";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * Emoji do Noto Animated Emoji (Google, CC BY 4.0, https://googlefonts.github.io/noto-emoji-animation/).
 * Parado mostra o SVG; no hover ou selecionado troca pelo WebP animado, que recomeça do início a cada vez.
 */
const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const AnimatedEmoji = ({ name, fallback, active }: { name: string; fallback: string; active: boolean }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="text-2xl leading-8">{fallback}</span>;
  const animated = active && !reduceMotion;
  return (
    <img
      key={animated ? "a" : "s"}
      src={`/emoji/${name}.${animated ? "webp" : "svg"}`}
      alt=""
      width={32}
      height={32}
      draggable={false}
      onError={() => setFailed(true)}
      className={`h-8 w-8 select-none transition-transform duration-300 ${animated ? "scale-125" : ""}`}
    />
  );
};

const emojis = [
  { emoji: "😍", label: "Adorei", value: "love" },
  { emoji: "😊", label: "Gostei", value: "like" },
  { emoji: "😐", label: "Neutro", value: "neutral" },
  { emoji: "😕", label: "Confuso", value: "confused" },
  { emoji: "😤", label: "Frustrado", value: "frustrated" },
];

export const FeedbackWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  // baixa as animações assim que a janela abre, pra não piscar no primeiro hover
  useEffect(() => {
    if (!isOpen) return;
    emojis.forEach(({ value }) => { new Image().src = `/emoji/${value}.webp`; });
  }, [isOpen]);
  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  const location = useLocation();

  if (["/download", "/auth", "/comecar", "/pricing"].includes(location.pathname)) return null;

  const handleSubmit = async () => {
    if (!selectedEmoji) return;

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase.from("user_feedback").insert({
        user_id: user?.id || null,
        emoji: selectedEmoji,
        page: location.pathname,
        comment: comment || null,
      });

      if (error) throw error;

      setSubmitted(true);
      toast({
        title: "Obrigado pelo feedback! 💜",
        description: "Sua opinião nos ajuda a melhorar o +Ctrl.",
      });

      setTimeout(() => {
        setIsOpen(false);
        setSelectedEmoji(null);
        setComment("");
        setSubmitted(false);
      }, 2000);
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast({
        title: "Erro ao enviar feedback",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 hidden sm:block">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Dar feedback"
            className="group flex h-11 items-center gap-0 rounded-full border border-white/10 bg-[#0B100E]/85 pl-3 pr-3 text-[#F4F1EA] shadow-[0_10px_30px_-10px_rgba(0,0,0,.6)] backdrop-blur-md transition-all duration-300 hover:gap-2 hover:border-[var(--mark,#1FD18A)]/40 hover:pr-4 data-[state=open]:gap-2 data-[state=open]:pr-4"
          >
            <span className="relative grid h-5 w-5 place-items-center">
              <MessageCircleHeart className="h-[18px] w-[18px] text-[var(--mark,#1FD18A)]" />
              <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--mark,#1FD18A)] ring-2 ring-[#0B100E]" />
            </span>
            <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium opacity-0 transition-all duration-300 group-hover:max-w-[90px] group-hover:opacity-100 group-data-[state=open]:max-w-[90px] group-data-[state=open]:opacity-100">
              Feedback
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-[340px] overflow-hidden rounded-2xl border-white/10 bg-[#0B100E] p-0 text-[#F4F1EA] shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)]" sideOffset={10} 
          side="top" 
          align="end"
        >
          {submitted ? (
            <div className="p-6 text-center">
              <div className="text-5xl mb-3">🎉</div>
              <h3 className="text-2xl" style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}>Obrigado!</h3>
              <p className="text-sm text-white/55">
                Seu feedback foi enviado com sucesso.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-white/10 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl leading-tight" style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}>Como está sua experiência?</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                    onClick={() => setIsOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <p className="mt-1 text-sm text-white/55">
                  Seu feedback nos ajuda a melhorar!
                </p>
              </div>

              <div className="p-4 space-y-4">
                <div className="grid grid-cols-5 gap-1.5">
                  {emojis.map(({ emoji, label, value }) => (
                    <button
                      key={value}
                      onClick={() => setSelectedEmoji(value)}
                      onMouseEnter={() => setHovered(value)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(value)}
                      onBlur={() => setHovered(null)}
                      aria-label={label}
                      className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border px-1 py-2 transition-all hover:-translate-y-0.5 ${
                        selectedEmoji === value
                          ? "border-[var(--mark,#1FD18A)]/60 bg-[var(--mark,#1FD18A)]/10"
                          : "border-white/5 bg-white/3 hover:bg-white/[.07]"
                      }`}
                    >
                      <AnimatedEmoji name={value} fallback={emoji} active={hovered === value} />
                      <span className="w-full truncate text-center text-[10px] text-white/60">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>

                {selectedEmoji && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <Textarea
                      placeholder="Quer adicionar mais detalhes? (opcional)"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="resize-none border-white/10 bg-white/4 text-[#F4F1EA] placeholder:text-white/35 focus-visible:ring-[var(--mark,#1FD18A)]/50"
                      rows={3}
                    />
                    <Button
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="w-full rounded-full bg-[var(--mark,#1FD18A)] font-medium text-[#0B100E] hover:bg-[var(--mark,#1FD18A)]/90"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Send className="h-4 w-4 mr-2" />
                      )}
                      Enviar Feedback
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};
