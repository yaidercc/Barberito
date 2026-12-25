import { useState, type FormEvent } from 'react';
import type { Barber } from '@/features/barber/api/barber.api';
import { ClientPicker, type ClientSelection } from '@/features/clients/components/ClientPicker';
import { CopyConfirmationButton } from '@/features/confirmation/components/CopyConfirmationButton';
import type { ConfirmationData } from '@/features/confirmation/lib/confirmation-text';
import type { Service } from '@/features/services/api/services.api';
import { useServices } from '@/features/services/hooks/useServices';
import { useToast } from '@/shared/hooks/useToast';
import {
  formatDuration,
  formatShortDate,
  formatTime,
  isDateKey,
  toDateKey,
  toTimeInput,
  zonedToDate,
  type DateKey,
} from '@/shared/lib/dates';
import { toAppError } from '@/shared/lib/errors';
import { minutesBetween, type Range } from '@/shared/lib/intervals';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { QueryGate } from '@/shared/ui/QueryGate';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { useSaveAppointment } from '../hooks/useSaveAppointment';
import { useSlots } from '../hooks/useSlots';
import type { Appointment } from '../lib/agenda-types';
import { SlotPicker } from './SlotPicker';

type TimeChoice =
  /** Todavía no escoge: vale la primera hora libre del hueco que tocó, si tocó uno. */
  | { kind: 'suggested' }
  | { kind: 'none' }
  | { kind: 'slot'; startsAt: Date }
  | { kind: 'custom'; time: string };

type Errors = Partial<Record<'client' | 'phone' | 'service' | 'date' | 'time' | 'form', string>>;

/** Datos que ya se conocen al abrir el formulario, como los que se entendieron por voz. */
export interface BookingDraft {
  client: ClientSelection | null;
  /** Nombre para buscar, si todavía no se sabe qué cliente es. */
  clientName: string;
  serviceId: string | null;
  /** HH:mm, o vacío. */
  time: string;
  notes: string;
}

interface AppointmentFormSheetProps {
  barber: Barber;
  date: DateKey;
  within?: Range;
  /** Cita que se mueve. Sin ella, el formulario agenda una nueva. */
  moving?: Appointment;
  /** Cita entendida por voz, para revisarla aquí. Se guarda con origen VOICE. */
  draft?: BookingDraft;
  onClose: () => void;
}

export function AppointmentFormSheet({
  barber,
  date: initialDate,
  within,
  moving,
  draft,
  onClose,
}: AppointmentFormSheetProps) {
  const { timezone } = barber;
  const originalStart = moving ? new Date(moving.starts_at) : null;

  const [client, setClient] = useState<ClientSelection | null>(draft?.client ?? null);
  const [serviceId, setServiceId] = useState<string | null>(
    moving?.service.id ?? draft?.serviceId ?? null,
  );
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState<TimeChoice>(() => {
    if (originalStart) return { kind: 'slot', startsAt: originalStart };
    return draft?.time ? { kind: 'custom', time: draft.time } : { kind: 'suggested' };
  });
  const [notes, setNotes] = useState(moving?.notes ?? draft?.notes ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [confirmOutside, setConfirmOutside] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(draft !== undefined);
  const [booked, setBooked] = useState<ConfirmationData | null>(null);

  const services = useServices();
  const slots = useSlots(serviceId, date, moving?.id);
  const { create, move } = useSaveAppointment();
  const showToast = useToast();

  // La hora actual de la cita se ofrece siempre, aunque ya haya pasado o no caiga en el intervalo.
  const keepsPlace =
    originalStart !== null &&
    serviceId === moving?.service.id &&
    date === toDateKey(originalStart, timezone);
  const extraSlot = keepsPlace ? originalStart : null;
  const startsAt = resolveStart();

  function resolveStart(): Date | null {
    const options = [...(slots.data ?? []), ...(extraSlot ? [extraSlot] : [])];
    switch (time.kind) {
      case 'none':
        return null;
      case 'custom':
        return time.time && isDateKey(date) ? zonedToDate(date, time.time, timezone) : null;
      case 'slot':
        // Si cambió el servicio o la fecha, puede que esa hora ya no quepa.
        return options.find((slot) => slot.getTime() === time.startsAt.getTime()) ?? null;
      case 'suggested':
        return (
          (within && options.find((slot) => slot >= within.start && slot < within.end)) ?? null
        );
    }
  }

  /** Cambia un dato y olvida los avisos del intento anterior. */
  function edit(change: () => void) {
    change();
    setChanged(true);
    setErrors({});
    setConfirmOutside(false);
  }

  function validate(): Errors {
    const found: Errors = {};
    if (!moving && !client) found.client = 'Escoge un cliente o crea uno nuevo';
    if (client?.kind === 'new' && !client.name.trim()) found.client = 'Escribe el nombre';
    if (!serviceId) found.service = 'Escoge un servicio';
    if (!isDateKey(date)) found.date = 'Escoge una fecha';
    else if (!startsAt) found.time = 'Escoge una hora';
    return found;
  }

  async function save(allowOutsideHours: boolean) {
    const found = validate();
    setErrors(found);
    setConfirmOutside(false);
    if (Object.keys(found).length > 0 || !serviceId || !startsAt) return;

    setSaving(true);
    try {
      if (moving) {
        await move({
          id: moving.id,
          startsAt,
          serviceId: serviceId === moving.service.id ? undefined : serviceId,
          notes,
          allowOutsideHours,
        });
        showToast({ message: 'Cita actualizada' });
        onClose();
      } else if (client) {
        const { price } = await create({
          client:
            client.kind === 'existing'
              ? { id: client.client.id }
              : { name: client.name.trim(), phone: client.phone },
          serviceId,
          startsAt,
          notes,
          allowOutsideHours,
          source: draft ? 'VOICE' : 'PANEL',
        });
        setBooked({
          shopName: barber.shop_name,
          note: barber.confirmation_note,
          clientName: client.kind === 'existing' ? client.client.name : client.name.trim(),
          serviceName: services.data?.find(({ id }) => id === serviceId)?.name ?? '',
          price,
          startsAt,
          timezone,
        });
      }
    } catch (error) {
      handleFailure(error);
    } finally {
      setSaving(false);
    }
  }

  function handleFailure(error: unknown) {
    const { code, message } = toAppError(error);
    switch (code) {
      case 'OUTSIDE_WORKING_HOURS':
        setConfirmOutside(true);
        break;
      case 'INVALID_PHONE':
        setErrors({ phone: message });
        break;
      case 'SLOT_TAKEN':
      case 'TIME_OFF_CONFLICT':
      case 'IN_THE_PAST':
        setErrors({ time: message });
        // Una hora escrita a mano se deja, para que la pueda corregir.
        if (time.kind !== 'custom') setTime({ kind: 'none' });
        break;
      default:
        setErrors({ form: message });
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(false);
  }

  if (booked) {
    return (
      <Sheet title="Cita agendada" onClose={onClose}>
        <p className="text-lg font-semibold">{booked.clientName}</p>
        <p className="mb-6 text-muted">
          {formatShortDate(toDateKey(booked.startsAt, timezone))},{' '}
          {formatTime(booked.startsAt, timezone)}
        </p>
        <div className="flex flex-col gap-2">
          <CopyConfirmationButton data={booked} autoFocus />
          <Button variant="secondary" onClick={onClose}>
            Listo
          </Button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={moving ? 'Mover cita' : 'Agendar'} onClose={onClose} dirty={changed}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {moving ? (
          <p className="text-lg font-semibold">{moving.client.name}</p>
        ) : (
          <ClientPicker
            value={client}
            initialSearch={draft?.clientName}
            onChange={(value) => edit(() => setClient(value))}
            nameError={errors.client}
            phoneError={errors.phone}
          />
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-muted">Servicio</legend>
          <QueryGate query={services}>
            {(active) => {
              const options = serviceOptions(active, moving);
              if (options.length === 0) return <p>No tienes servicios activos</p>;
              return (
                <div className="grid grid-cols-2 gap-2">
                  {options.map((service) => (
                    <Chip
                      key={service.id}
                      selected={service.id === serviceId}
                      onClick={() => edit(() => setServiceId(service.id))}
                      className="py-2 text-left"
                    >
                      <span className="block font-semibold">{service.name}</span>
                      <span className="block text-sm">{service.detail}</span>
                    </Chip>
                  ))}
                </div>
              );
            }}
          </QueryGate>
          <FieldError message={errors.service} />
        </fieldset>

        <TextField
          label="Fecha"
          type="date"
          value={date}
          error={errors.date}
          onChange={(event) => edit(() => setDate(event.target.value))}
        />

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-muted">Hora</legend>
          {serviceId && isDateKey(date) ? (
            <SlotPicker
              query={slots}
              extra={extraSlot}
              selected={time.kind === 'custom' ? null : startsAt}
              timezone={timezone}
              onSelect={(slot) => edit(() => setTime({ kind: 'slot', startsAt: slot }))}
            />
          ) : (
            <p className="mb-3 text-muted">Escoge el servicio para ver las horas libres</p>
          )}
          {time.kind === 'custom' ? (
            <TextField
              label="Otra hora"
              type="time"
              value={time.time}
              onChange={(event) =>
                edit(() => setTime({ kind: 'custom', time: event.target.value }))
              }
            />
          ) : (
            <Button
              variant="secondary"
              onClick={() =>
                edit(() =>
                  setTime({
                    kind: 'custom',
                    time: startsAt ? toTimeInput(startsAt, timezone) : '',
                  }),
                )
              }
            >
              Otra hora
            </Button>
          )}
          <FieldError message={errors.time} />
        </fieldset>

        <TextField
          label="Notas (opcional)"
          maxLength={300}
          value={notes}
          onChange={(event) => edit(() => setNotes(event.target.value))}
        />

        <FieldError message={errors.form} />
        {confirmOutside ? (
          <div role="alert" className="rounded-xl border border-warn p-4">
            <p className="mb-3 font-semibold">
              Está fuera de tu horario de trabajo. ¿Agendar igual fuera de horario?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setConfirmOutside(false)}>
                No
              </Button>
              <Button onClick={() => void save(true)}>Sí, agendar</Button>
            </div>
          </div>
        ) : (
          <Button type="submit" loading={saving}>
            {saving ? 'Guardando…' : moving ? 'Guardar cambios' : 'Agendar cita'}
          </Button>
        )}
      </form>
    </Sheet>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-bad">
      {message}
    </p>
  );
}

interface ServiceOption {
  id: string;
  name: string;
  detail: string;
}

/**
 * Servicios para escoger. Al mover, el de la cita sale siempre, aunque esté desactivado, y con la
 * duración y el precio de la cita, que son los que conserva.
 */
function serviceOptions(active: Service[], moving?: Appointment): ServiceOption[] {
  const detail = (minutes: number, price: number) =>
    `${formatDuration(minutes)} · ${formatMoney(price)}`;
  const options = active.map(({ id, name, duration_min, price }) => ({
    id,
    name,
    detail: detail(duration_min, price),
  }));
  if (!moving) return options;

  const minutes = minutesBetween({
    start: new Date(moving.starts_at),
    end: new Date(moving.ends_at),
  });
  const current = {
    id: moving.service.id,
    name: moving.service.name,
    detail: detail(minutes, moving.price),
  };
  return [current, ...options.filter((option) => option.id !== current.id)];
}
