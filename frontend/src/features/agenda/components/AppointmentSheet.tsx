import type { Barber } from '@/features/barber/api/barber.api';
import { CopyConfirmationButton } from '@/features/confirmation/components/CopyConfirmationButton';
import { formatLongDate, formatTimeRange, toDateKey } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { useAppointmentStatus } from '../hooks/useAppointmentStatus';
import type { Appointment, AppointmentStatus } from '../lib/agenda-types';

interface AppointmentSheetProps {
  barber: Barber;
  appointment: Appointment;
  onMove: () => void;
  onClose: () => void;
}

/** Detalle de una cita y lo que se puede hacer con ella. */
export function AppointmentSheet({ barber, appointment, onMove, onClose }: AppointmentSheetProps) {
  const { timezone } = barber;
  const { changeStatus } = useAppointmentStatus();
  const { client, service, price, notes, status } = appointment;
  const range = { start: new Date(appointment.starts_at), end: new Date(appointment.ends_at) };

  /** Cierra enseguida: el resultado sale en un aviso, que quedaría tapado por el panel. */
  function changeTo(next: AppointmentStatus) {
    changeStatus(appointment.id, next);
    onClose();
  }

  return (
    <Sheet title={client.name} onClose={onClose}>
      <dl className="mb-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <Detail label="Servicio" value={service.name} />
        <Detail label="Fecha" value={formatLongDate(toDateKey(range.start, timezone))} />
        <Detail label="Hora" value={formatTimeRange(range, timezone)} />
        <Detail label="Precio" value={formatMoney(price)} />
        {client.phone && <Detail label="Teléfono" value={client.phone} />}
        {notes && <Detail label="Notas" value={notes} />}
        {status === 'DONE' && <Detail label="Estado" value="Hecho" />}
      </dl>

      {status === 'BOOKED' ? (
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2" onClick={() => changeTo('DONE')}>
            Hecho
          </Button>
          <div className="col-span-2">
            <CopyConfirmationButton
              variant="secondary"
              data={{
                shopName: barber.shop_name,
                note: barber.confirmation_note,
                clientName: client.name,
                serviceName: service.name,
                price,
                startsAt: range.start,
                timezone,
              }}
            />
          </div>
          <Button variant="secondary" className="col-span-2" onClick={onMove}>
            Mover
          </Button>
          <Button variant="secondary" onClick={() => changeTo('NO_SHOW')}>
            No asistió
          </Button>
          <Button variant="secondary" onClick={() => changeTo('CANCELLED')}>
            Cancelar cita
          </Button>
        </div>
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => changeTo('BOOKED')}>
          Volver a agendada
        </Button>
      )}
    </Sheet>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 font-semibold break-words">{value}</dd>
    </>
  );
}
