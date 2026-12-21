import { Languages } from "lucide-react";
import { LANGS, isEn, lang, setLang } from "@/i18n/lang";
import { cn } from "@/lib/utils";

/** Troca entre inglês e português. São só dois idiomas: um toque já muda. */
export const LanguageSwitcher = ({ className }: { className?: string }) => {
  const other = LANGS.find((l) => l.code !== lang)!;
  return (
    <button
      type="button"
      onClick={() => setLang(other.code)}
      lang={other.code}
      title={other.name}
      aria-label={isEn ? "Mudar para português" : "Switch to English"}
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-medium opacity-80 transition-opacity hover:opacity-100", className)}
    >
      <Languages className="h-4 w-4" />
      {other.code === "en" ? "EN" : "PT"}
    </button>
  );
};
