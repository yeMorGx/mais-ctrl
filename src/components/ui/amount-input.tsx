import * as React from "react";
import { isEn } from "@/i18n/lang";
import { amountValue, readAmount, sameAmount, settleAmount, showAmount, typeAmount } from "@/lib/amount";

type Props = Omit<React.ComponentProps<"input">, "type">;
const PLAIN = /^-?\d+(\.\d+)?$/;

/**
 * Campo de valor com ponto de milhar enquanto digita. Usa como um <input type="number">: `value` e `e.target.value`
 * são o número com ponto decimal ("100000.5"); só a tela mostra 100.000,50.
 */
export const AmountInput = React.forwardRef<HTMLInputElement, Props>(({ value, defaultValue, onChange, onBlur, onKeyDown, step, min, max, name, placeholder, disabled, ...props }, ref) => {
  const places = step === "any" ? null : 2;
  const style = React.useMemo(() => ({ en: isEn, places }), [places]);
  const from = (v: Props["value"]) => { const s = String(v ?? ""); return s === "" || s === "NaN" ? "" : settleAmount(PLAIN.test(s) ? s : readAmount(s, style), places); };
  const box = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => box.current!);
  const [draft, setDraft] = React.useState(() => from(value ?? defaultValue));
  const dotted = React.useRef(false), caret = React.useRef<number | null>(null);
  // O que a pessoa está digitando ("50,") vale enquanto for o mesmo número que a tela guarda.
  const raw = value === undefined || sameAmount(amountValue(draft), PLAIN.test(String(value)) ? String(value) : amountValue(from(value))) ? draft : from(value);
  const shown = showAmount(raw, style);

  React.useLayoutEffect(() => {
    if (caret.current !== null && document.activeElement === box.current) box.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const n = Number(amountValue(raw));
  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const edge = (v: string | number) => showAmount(String(v), style);
    el.setCustomValidity(raw === "" ? "" : min !== undefined && n < Number(min) ? `Use ${edge(min)} ou mais.` : max !== undefined && n > Number(max) ? `Use ${edge(max)} ou menos.` : "");
  }, [raw, n, min, max, style]);

  const change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const native = e.nativeEvent as InputEvent, at = e.target.selectionStart ?? e.target.value.length;
    const pasted = /paste|drop|replacement/i.test(native.inputType ?? "") || (native.data?.length ?? 0) > 1 || native.inputType === undefined;
    let next: string;
    if (pasted) { next = readAmount(e.target.value, style); dotted.current = false; caret.current = showAmount(next, style).length; }
    else { const r = typeAmount(e.target.value, at, native.inputType?.startsWith("insert") ? native.data : null, dotted.current, style); next = r.raw; dotted.current = r.dotted; caret.current = r.caret; }
    if (min !== undefined && Number(min) >= 0) next = next.replace("-", "");
    setDraft(next);
    const target = { value: amountValue(next), name: name ?? "", id: props.id ?? "", type: "number" };
    onChange?.(Object.create(e, { target: { value: target }, currentTarget: { value: target } }) as React.ChangeEvent<HTMLInputElement>);
  };
  const keys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    const el = e.currentTarget, at = el.selectionStart ?? 0, group = isEn ? "," : ".";
    if (at !== el.selectionEnd) return;
    // Apagar em cima do ponto de milhar apaga o algarismo ao lado.
    if (e.key === "Backspace" && shown[at - 1] === group) el.setSelectionRange(at - 1, at - 1);
    if (e.key === "Delete" && shown[at] === group) el.setSelectionRange(at + 1, at + 1);
  };
  return (
    <>
      <input {...props} ref={box} type="text" inputMode="decimal" autoComplete="off" disabled={disabled} value={shown} onChange={change} onKeyDown={keys}
        placeholder={placeholder && /^\d+([.,]\d+)?$/.test(placeholder) ? showAmount(readAmount(placeholder, style), style) : placeholder}
        onBlur={(e) => { dotted.current = false; setDraft(settleAmount(raw, places)); onBlur?.(e); }} />
      {name && <input type="hidden" name={name} value={amountValue(raw)} disabled={disabled} />}
    </>
  );
});
AmountInput.displayName = "AmountInput";
