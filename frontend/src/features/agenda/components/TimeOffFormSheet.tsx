import { useState, type FormEvent } from 'react';
import type { Barber } from '@/features/barber/api/barber.api';
import {
  formatShortDate,
  formatTimeRange,
  isDateKey,
  toDateKey,
  zonedToDate,
  type DateKey,
} from '@/shared/lib/dates';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { useTimeOff } from '../hooks/useTimeOff';
import type { Appointment } from '../lib/agenda-types';

interface TimeOffFormSheetProps {
  barber: Barber;
  date: DateKey;
  onClose: () => void;
}

type Errors = Partial<Record<'start' | 'end' | 'form', string>>;

export function TimeOffFormSheet({ barber, date, onClose }: TimeOffFormSheetProps) {
  const { timezone } = barber;
  const { block } = useTimeOff(barber.id);

  const [startDate, setStartDate] = useState(date);
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState(date);
  const [endTime, setEndTime] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [conflicts, setConflicts] = useState<Appointment[]>([]);

  function edit(change: () => void) {
    change();
    setChanged(true);
    setErrors({});
  }

  function changeStartDate(value: DateKey) {
    setStartDate(value);
    // El fin acompaña al inicio: casi siempre es el mismo día.
    if (endDate === startDate || endDate < value) setEndDate(value);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const start = toMoment(startDate, startTime, timezone);
    const end = toMoment(endDate, endTime, timezone);
    if (!start || !end) {
      setErrors({
        start: start ? undefined : 'Escoge la fecha y la hora',
        end: end ? undefined : 'Escoge la fecha y la hora',
      });
      return;
    }
    if (end <= start) {
      setErrors({ end: 'Debe terminar después de empezar' });
      return;
    }

    setSaving(true);
    try {
      const inside = await block({ start, end, reason: reason.trim() || null });
      if (inside.length === 0) onClose();
      else setConflicts(inside);
    } catch (error) {
      setErrors({ form: toAppError(error).message });
    } finally {
      setSaving(false);
    }
  }

  if (conflicts.length > 0) {
    return (
      <Sheet title="Tiempo bloqueado" onClose={onClose}>
        <p className="mb-3">
          Tienes citas en ese rato. No se cancelaron: muévelas o cancélalas desde la agenda.
        </p>
        <ul className="mb-6 flex flex-col gap-2">
          {conflicts.map((appointment) => {
            const start = new Date(appointment.starts_at);
            const end = new Date(appointment.ends_at);
            return (
              <li key={appointment.id} className="rounded-xl bg-card-2 px-4 py-3">
                <span className="block font-semibold">{appointment.client.name}</span>
                <span className="text-sm text-muted">
                  {formatShortDate(toDateKey(start, timezone))},{' '}
                  {formatTimeRange({ start, end }, timezone)}
                </span>
              </li>
            );
          })}
        </ul>
        <Button className="w-full" onClick={onClose} autoFocus>
          Entendido
        </Button>
      </Sheet>
    );
  }

  return (
    <Sheet title="Bloquear tiempo" onClose={onClose} dirty={changed}>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="flex flex-col gap-5"
      >
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Desde"
            type="date"
            value={startDate}
            onChange={(event) => edit(() => changeStartDate(event.target.value))}
          />
          <TextField
            label="Hora de inicio"
            type="time"
            value={startTime}
            error={errors.start}
            onChange={(event) => edit(() => setStartTime(event.target.value))}
          />
          <TextField
            label="Hasta"
            type="date"
            value={endDate}
            onChange={(event) => edit(() => setEndDate(event.target.value))}
          />
          <TextField
            label="Hora de fin"
            type="time"
            value={endTime}
            error={errors.end}
            onChange={(event) => edit(() => setEndTime(event.target.value))}
          />
        </div>
        <TextField
          label="Motivo (opcional)"
          maxLength={200}
          value={reason}
          onChange={(event) => edit(() => setReason(event.target.value))}
        />
        {errors.form && (
          <p role="alert" className="text-bad">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={saving}>
          {saving ? 'Guardando…' : 'Bloquear'}
        </Button>
      </form>
    </Sheet>
  );
}

function toMoment(day: DateKey, time: string, timezone: string): Date | null {
  return isDateKey(day) && time ? zonedToDate(day, time, timezone) : null;
}
