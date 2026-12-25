import { useState } from 'react';
import { QueryGate } from '@/shared/ui/QueryGate';
import { SettingsCard, SettingsRow } from '@/shared/ui/SettingsCard';
import { useWorkingHours } from '../hooks/useWorkingHours';
import { formatSpan, toDayHours, WEEKDAYS, type DayHours } from '../lib/day-hours';
import { DayHoursSheet } from './DayHoursSheet';

/** Horario de cada día de la semana. Tocar un día lo edita. */
export function WorkingHoursSection() {
  const workingHours = useWorkingHours();
  const [editing, setEditing] = useState<number | null>(null);

  return (
    <SettingsCard title="Horario">
      <QueryGate query={workingHours}>
        {(week) => (
          <>
            <ul aria-label="Horario por día" className="divide-y divide-line">
              {WEEKDAYS.map(({ weekday, name }) => (
                <li key={weekday}>
                  <SettingsRow onClick={() => setEditing(weekday)}>
                    <span className="flex-1 font-semibold">{name}</span>{' '}
                    <DaySummary hours={toDayHours(week, weekday)} />
                  </SettingsRow>
                </li>
              ))}
            </ul>
            {editing && (
              <DayHoursSheet
                weekday={editing}
                current={toDayHours(week, editing)}
                onClose={() => setEditing(null)}
              />
            )}
          </>
        )}
      </QueryGate>
    </SettingsCard>
  );
}

function DaySummary({ hours }: { hours: DayHours | null }) {
  if (!hours) return <span className="text-bad">Cerrado</span>;
  return (
    <span className="text-right">
      <span className="block">{formatSpan({ start: hours.open, end: hours.close })}</span>
      {hours.breaks.map((current, index) => (
        <span key={current.start} className="block text-sm text-muted">
          {' '}
          {index === 0 ? 'Almuerzo' : 'Descanso'} {formatSpan(current)}
        </span>
      ))}
    </span>
  );
}
