import { forwardRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { BRAND_CATALOG, catalogDomain, fold, suggestBrand, type CatalogBrand } from "@/lib/brandCatalog";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  /** Texto completo sugerido; o que falta aparece apagado depois do que foi digitado. */
  suggestion: string | null;
  onAccept?: (suggestion: string) => void;
};

/**
 * Campo com sugestão fantasma: o resto da palavra aparece em cinza e Tab (ou → no fim do texto) completa.
 * No celular, um botão "Usar" faz o mesmo.
 */
export const GhostInput = forwardRef<HTMLInputElement, Props>(
  ({ value, onChange, suggestion, onAccept, className, onKeyDown, placeholder, ...props }, ref) => {
    const [focused, setFocused] = useState(false);
    const rest = suggestion && fold(suggestion).startsWith(fold(value)) && suggestion.length > value.length
      ? suggestion.slice(value.length) : "";
    const show = !!rest && focused;

    const accept = () => {
      if (!suggestion) return;
      onChange(suggestion);
      onAccept?.(suggestion);
    };

    return (
      <div className="relative">
        <Input
          ref={ref}
          {...props}
          value={value}
          placeholder={show ? undefined : placeholder}
          autoComplete="off"
          className={cn(show && "pr-16", className)}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          onKeyDown={(e) => {
            const atEnd = e.currentTarget.selectionStart === value.length && e.currentTarget.selectionEnd === value.length;
            if (show && ((e.key === "Tab" && !e.shiftKey) || (e.key === "ArrowRight" && atEnd))) {
              e.preventDefault();
              accept();
            }
            onKeyDown?.(e);
          }}
        />
        {show && (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-px right-16 flex items-center overflow-hidden whitespace-pre px-3 text-base md:text-sm">
              <span className="text-transparent">{value}</span>
              <span className="text-muted-foreground/60">{rest}</span>
            </div>
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={accept}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-background/60 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              aria-label={`Usar ${suggestion}`}
            >
              <span className="hidden sm:inline">Tab</span>
              <span className="sm:hidden">Usar</span>
            </button>
          </>
        )}
      </div>
    );
  },
);
GhostInput.displayName = "GhostInput";

/** Nome da assinatura com sugestão dos serviços conhecidos ("Ele" → "ElevenLabs"). */
export const BrandNameInput = ({ value, onChange, onPick, ...props }: Omit<Props, "suggestion" | "onAccept"> & {
  onPick?: (brand: CatalogBrand) => void;
}) => (
  <GhostInput
    {...props}
    value={value}
    onChange={onChange}
    suggestion={suggestBrand(value)?.name ?? null}
    onAccept={(name) => {
      const b = BRAND_CATALOG.find((x) => x.name === name);
      if (b) onPick?.(b);
    }}
  />
);

/** Site da assinatura, com o site conhecido do serviço como sugestão. */
export const WebsiteInput = ({ value, onChange, brandName, ...props }: Omit<Props, "suggestion"> & { brandName: string }) => {
  const known = catalogDomain(brandName);
  return (
    <GhostInput
      {...props}
      inputMode="url"
      spellCheck={false}
      value={value}
      onChange={onChange}
      suggestion={known && known.startsWith(value.toLowerCase()) ? known : null}
    />
  );
};
