import { Calendar, DateField, DatePicker } from "@heroui/react";
import { parseDate, type CalendarDate } from "@internationalized/date";
import { cn } from "@/lib/utils";

/**
 * Campo de data do HeroUI (DatePicker) no lugar do <input type="date"> do navegador.
 * Mesma interface do input antigo: value "AAAA-MM-DD" (ou ""), onChange recebe { target: { value } }.
 */
export type DateInputProps = {
  id?: string;
  /** Controlado: value + onChange. Sem estado: name + defaultValue (vai no FormData como AAAA-MM-DD). */
  value?: string | null;
  onChange?: (e: { target: { value: string } }) => void;
  name?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

const toDate = (v?: string | null): CalendarDate | null => {
  if (!v) return null;
  try {
    return parseDate(v.slice(0, 10));
  } catch {
    return null;
  }
};

export const DateInput = ({ id, value, onChange, name, defaultValue, min, max, required, disabled, className, ...rest }: DateInputProps) => (
  <DatePicker
    id={id}
    name={name}
    {...(value !== undefined ? { value: toDate(value) } : { defaultValue: toDate(defaultValue) })}
    aria-label={rest["aria-label"] ?? "Data"}
    className={cn("w-full", className)}
    onChange={(d) => onChange?.({ target: { value: d ? d.toString() : "" } })}
    minValue={toDate(min) ?? undefined}
    maxValue={toDate(max) ?? undefined}
    isRequired={required}
    isDisabled={disabled}
  >
    <DateField.Group fullWidth>
      <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
      <DateField.Suffix>
        <DatePicker.Trigger>
          <DatePicker.TriggerIndicator />
        </DatePicker.Trigger>
      </DateField.Suffix>
    </DateField.Group>
    <DatePicker.Popover>
      <Calendar aria-label="Escolher data">
        <Calendar.Header>
          <Calendar.NavButton slot="previous" />
          <Calendar.Heading />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid>
          <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
        </Calendar.Grid>
      </Calendar>
    </DatePicker.Popover>
  </DatePicker>
);
