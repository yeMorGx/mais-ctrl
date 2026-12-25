import * as React from "react";

import { cn } from "@/lib/utils";
import { AmountInput } from "./amount-input";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const look = cn(
      "flex h-11 w-full rounded-md border border-input bg-background/70 px-3 py-2 text-base shadow-soft backdrop-blur-xl in-[.app-theme]:rounded-xl in-[.app-theme]:border-transparent in-[.app-theme]:bg-secondary in-[.app-theme]:shadow-none in-[.app-theme]:backdrop-blur-none ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
      className,
    );
    // Número com centavos ou casas livres ganha ponto de milhar; dia, prazo e quantidade inteira seguem com o campo do navegador.
    if (type === "number" && (props.step === "any" || Number(props.step) === 0.01)) return <AmountInput className={look} ref={ref} {...props} />;
    return <input type={type} className={look} ref={ref} {...props} />;
  },
);
Input.displayName = "Input";

export { Input };
