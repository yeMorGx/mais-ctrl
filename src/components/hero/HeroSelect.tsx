import { tv } from "@/i18n/values";
import { ListBox, Select } from "@heroui/react";
import { cn } from "@/lib/utils";

/** Select do HeroUI no lugar do <select> do navegador. */
export type HeroSelectOption = { value: string; label: string };

export const HeroSelect = ({
  id,
  value,
  onChange,
  options,
  placeholder = "Escolha",
  className,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: HeroSelectOption[];
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}) => (
  <Select
    id={id}
    aria-label={ariaLabel ?? placeholder}
    placeholder={placeholder}
    value={value}
    onChange={(v) => v != null && onChange(String(v))}
    fullWidth
    className={cn("w-full", className)}
  >
    <Select.Trigger>
      <Select.Value />
      <Select.Indicator />
    </Select.Trigger>
    <Select.Popover>
      {/* Dentro de um diálogo do Radix, a trava de rolagem dele também seguraria a rolagem da lista. */}
      <ListBox onWheel={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}>
        {options.map((o) => (
          <ListBox.Item key={o.value} id={o.value} textValue={tv(o.label)}>
            {tv(o.label)}
            <ListBox.ItemIndicator />
          </ListBox.Item>
        ))}
      </ListBox>
    </Select.Popover>
  </Select>
);
