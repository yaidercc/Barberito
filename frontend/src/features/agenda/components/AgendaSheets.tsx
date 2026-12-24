import type { Barber } from '@/features/barber/api/barber.api';
import { toDateKey } from '@/shared/lib/dates';
import type { AgendaSheet } from '../lib/sheet-types';
import { AppointmentFormSheet } from './AppointmentFormSheet';
import { AppointmentSheet } from './AppointmentSheet';
import { TimeOffFormSheet } from './TimeOffFormSheet';
import { TimeOffSheet } from './TimeOffSheet';

interface AgendaSheetsProps {
  barber: Barber;
  sheet: AgendaSheet | null;
  onChange: (sheet: AgendaSheet | null) => void;
}

/** Los paneles que comparten Hoy y el Calendario. Solo hay uno abierto a la vez. */
export function AgendaSheets({ barber, sheet, onChange }: AgendaSheetsProps) {
  const close = () => onChange(null);

  switch (sheet?.type) {
    case undefined:
      return null;
    case 'book':
      return (
        <AppointmentFormSheet
          barber={barber}
          date={sheet.date}
          within={sheet.within}
          onClose={close}
        />
      );
    case 'appointment':
      return (
        <AppointmentSheet
          appointment={sheet.appointment}
          timezone={barber.timezone}
          onMove={() => onChange({ type: 'move', appointment: sheet.appointment })}
          onClose={close}
        />
      );
    case 'move':
      return (
        <AppointmentFormSheet
          barber={barber}
          date={toDateKey(new Date(sheet.appointment.starts_at), barber.timezone)}
          moving={sheet.appointment}
          onClose={close}
        />
      );
    case 'block':
      return <TimeOffFormSheet barber={barber} date={sheet.date} onClose={close} />;
    case 'timeOff':
      return <TimeOffSheet barber={barber} timeOff={sheet.timeOff} onClose={close} />;
  }
}
