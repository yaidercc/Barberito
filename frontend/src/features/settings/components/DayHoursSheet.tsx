import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { Sheet } from '@/shared/ui/Sheet';
import { Switch } from '@/shared/ui/Switch';
import { TextField } from '@/shared/ui/TextField';
import { useSaveWorkingHours } from '../hooks/useSaveWorkingHours';
import {
  DEFAULT_BREAK,
  DEFAULT_HOURS,
  validateDayHours,
  WEEKDAYS,
  type DayHours,
  type DayHoursErrors,
  type TimeSpan,
} from '../lib/day-hours';

interface DayHoursSheetProps {
  weekday: number;
  /** Horario actual del día. null: cerrado. */
  current: DayHours | null;
  onClose: () => void;
}

/** Edita el horario de un día y, si se quiere, lo deja igual en otros. */
export function DayHoursSheet({ weekday, current, onClose }: DayHoursSheetProps) {
  const save = useSaveWorkingHours();
  const [isOpen, setIsOpen] = useState(current !== null);
  // Se conserva aunque se marque como cerrado, por si fue sin querer.
  const [hours, setHours] = useState(current ?? DEFAULT_HOURS);
  const [otherDays, setOtherDays] = useState<number[]>([]);
  const [errors, setErrors] = useState<DayHoursErrors>({});
  const [changed, setChanged] = useState(false);
  const dayName = WEEKDAYS.find((day) => day.weekday === weekday)?.name ?? '';

  function edit(change: () => void) {
    change();
    setChanged(true);
    setErrors({});
    save.reset();
  }

  const editHours = (changes: Partial<DayHours>) => edit(() => setHours({ ...hours, ...changes }));

  const editBreak = (index: number, changes: Partial<TimeSpan>) =>
    editHours({
      breaks: hours.breaks.map((item, position) =>
        position === index ? { ...item, ...changes } : item,
      ),
    });

  const toggleDay = (day: number) =>
    edit(() =>
      setOtherDays(
        otherDays.includes(day) ? otherDays.filter((other) => other !== day) : [...otherDays, day],
      ),
    );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = isOpen ? validateDayHours(hours) : null;
    if (found) {
      setErrors(found);
      return;
    }
    save.mutate(
      { weekdays: [weekday, ...otherDays], hours: isOpen ? hours : null },
      { onSuccess: onClose },
    );
  }

  return (
    <Sheet title={dayName} onClose={onClose} dirty={changed}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Switch
          label="Trabajo este día"
          checked={isOpen}
          onChange={(event) => edit(() => setIsOpen(event.target.checked))}
        />

        {isOpen && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TimeField
                label="Abre"
                value={hours.open}
                error={errors.open}
                onChange={(open) => editHours({ open })}
              />
              <TimeField
                label="Cierra"
                value={hours.close}
                error={errors.close}
                onChange={(close) => editHours({ close })}
              />
            </div>

            {hours.breaks.map((item, index) => (
              <BreakFields
                // Los descansos no tienen id ni cambian de orden mientras se editan.
                key={index}
                name={index === 0 ? 'Almuerzo' : `Descanso ${index + 1}`}
                value={item}
                error={errors.breaks?.[index]}
                onChange={(changes) => editBreak(index, changes)}
                onRemove={() =>
                  editHours({ breaks: hours.breaks.filter((_, position) => position !== index) })
                }
              />
            ))}
            {hours.breaks.length === 0 && (
              <Button variant="secondary" onClick={() => editHours({ breaks: [DEFAULT_BREAK] })}>
                <Plus aria-hidden="true" className="size-5" />
                Agregar almuerzo
              </Button>
            )}
          </>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-muted">Aplicar también a</legend>
          <div className="grid grid-cols-3 gap-2">
            {WEEKDAYS.filter((day) => day.weekday !== weekday).map((day) => (
              <Chip
                key={day.weekday}
                selected={otherDays.includes(day.weekday)}
                onClick={() => toggleDay(day.weekday)}
              >
                {day.name}
              </Chip>
            ))}
          </div>
        </fieldset>

        {save.error && (
          <p role="alert" className="text-bad">
            {save.error.message}
          </p>
        )}
        <Button type="submit" loading={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </form>
    </Sheet>
  );
}

interface TimeFieldProps {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

function TimeField({ onChange, ...props }: TimeFieldProps) {
  return (
    <TextField
      type="time"
      step={300}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}

interface BreakFieldsProps {
  name: string;
  value: TimeSpan;
  error?: string;
  onChange: (changes: Partial<TimeSpan>) => void;
  onRemove: () => void;
}

function BreakFields({ name, value, error, onChange, onRemove }: BreakFieldsProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{name}</legend>
      <div className="grid grid-cols-2 gap-3">
        <TimeField
          label="Desde"
          value={value.start}
          error={error}
          onChange={(start) => onChange({ start })}
        />
        <TimeField label="Hasta" value={value.end} onChange={(end) => onChange({ end })} />
      </div>
      <button
        type="button"
        className="mt-1 min-h-12 font-semibold text-bad underline"
        onClick={onRemove}
      >
        Quitar {name.toLowerCase()}
      </button>
    </fieldset>
  );
}
