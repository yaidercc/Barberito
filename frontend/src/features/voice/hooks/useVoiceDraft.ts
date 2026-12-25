import { useRef, useState } from 'react';
import type { BookingDraft } from '@/features/agenda/components/AppointmentFormSheet';
import { useAgenda } from '@/features/agenda/hooks/useAgenda';
import { useAppointmentStatus } from '@/features/agenda/hooks/useAppointmentStatus';
import { useSaveAppointment } from '@/features/agenda/hooks/useSaveAppointment';
import { useSlots } from '@/features/agenda/hooks/useSlots';
import type { Barber } from '@/features/barber/api/barber.api';
import type { ClientSelection } from '@/features/clients/components/ClientPicker';
import { buildConfirmationText } from '@/features/confirmation/lib/confirmation-text';
import { copyText } from '@/features/confirmation/lib/copy-text';
import { useServices } from '@/features/services/hooks/useServices';
import { useNow } from '@/shared/hooks/useNow';
import { useToast, type ToastAction } from '@/shared/hooks/useToast';
import {
  formatShortDate,
  formatTime,
  isDateKey,
  toDateKey,
  toTimeInput,
  zonedToDate,
} from '@/shared/lib/dates';
import { toAppError, type AppError } from '@/shared/lib/errors';
import { checkSlot, nearestSlots } from '../lib/check-slot';
import type { VoiceResult } from '../lib/voice-types';

export type DraftField = 'service' | 'date' | 'time';

interface VoiceDraftEvents {
  onBooked: () => void;
  /** No se pudo copiar la confirmación desde el aviso: hay que mostrar el texto. */
  onCopyFailed: (text: string) => void;
}

/** Los datos de la tarjeta: se pueden completar, se revisan contra la agenda y se confirman. */
export function useVoiceDraft(
  barber: Barber,
  { draft, match }: VoiceResult,
  { onBooked, onCopyFailed }: VoiceDraftEvents,
) {
  const { timezone } = barber;
  const [client, setClient] = useState<ClientSelection | null>(match.selection);
  const [serviceId, setServiceId] = useState(draft.service_id);
  const [date, setDate] = useState(draft.date ?? '');
  const [time, setTime] = useState(draft.time ?? '');
  // Un campo abierto sigue abierto al completarlo: si no, desaparecería mientras se escribe.
  const [openFields, setOpenFields] = useState<DraftField[]>(() => [
    ...(draft.service_id ? [] : ['service' as const]),
    ...(draft.date ? [] : ['date' as const]),
    ...(draft.time ? [] : ['time' as const]),
  ]);
  const [error, setError] = useState<AppError | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  const now = useNow();
  const services = useServices();
  const validDate = isDateKey(date) ? date : null;
  // Sin fecha todavía se usa hoy, que casi siempre ya está cargado.
  const day = validDate ?? toDateKey(now, timezone);
  const agenda = useAgenda({ from: day, to: day, timezone, now });
  const slots = useSlots(serviceId, validDate ?? '');
  const { create } = useSaveAppointment();
  const { changeStatus } = useAppointmentStatus();
  const showToast = useToast();

  const service = services.data?.find(({ id }) => id === serviceId);
  const startsAt = validDate && time ? zonedToDate(validDate, time, timezone) : null;
  const agendaDay = agenda.data?.[0];
  const check =
    service && startsAt && agendaDay
      ? checkSlot(agendaDay, startsAt, service.duration_min, now)
      : null;
  const clientName = client?.kind === 'existing' ? client.client.name : (client?.name.trim() ?? '');

  /** Cambia un dato y olvida el error del intento anterior. */
  function edit(change: () => void) {
    change();
    setError(null);
  }

  async function confirm(allowOutsideHours: boolean) {
    // Un doble toque llega antes de que el botón se desactive.
    if (inFlight.current || !client || !clientName || !service || !startsAt) return;
    inFlight.current = true;
    setSaving(true);
    setError(null);
    try {
      const { id, price } = await create({
        client:
          client.kind === 'existing'
            ? { id: client.client.id }
            : { name: clientName, phone: client.phone },
        serviceId: service.id,
        startsAt,
        notes: draft.notes ?? '',
        allowOutsideHours,
        source: 'VOICE',
      });
      const when = `${formatShortDate(toDateKey(startsAt, timezone))}, ${formatTime(startsAt, timezone)}`;
      const confirmation = buildConfirmationText({
        shopName: barber.shop_name,
        note: barber.confirmation_note,
        clientName,
        serviceName: service.name,
        price,
        startsAt,
        timezone,
      });
      const undo: ToastAction = {
        label: 'Deshacer',
        onClick: () => changeStatus(id, 'CANCELLED'),
      };
      // Para cuando se toque, la tarjeta ya no existe: solo usa lo que quedó guardado aquí.
      const copy = async () => {
        if (await copyText(confirmation)) showToast({ message: 'Copiado', actions: [undo] });
        else onCopyFailed(confirmation);
      };
      showToast({
        message: `${clientName}: ${when}`,
        actions: [{ label: 'Copiar confirmación', onClick: () => void copy() }, undo],
      });
      onBooked();
    } catch (failure) {
      setError(toAppError(failure));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return {
    client,
    clientName,
    service,
    services,
    date,
    validDate,
    time,
    startsAt,
    /** La hora dicha, para mostrarla aunque todavía falte la fecha. */
    timeLabel: time ? formatTime(zonedToDate(day, time, timezone), timezone) : null,
    agenda,
    check,
    slots,
    alternatives: startsAt && slots.data ? nearestSlots(slots.data, startsAt) : null,
    openFields,
    error,
    saving,
    /** Falta algo por completar. */
    incomplete: !clientName || !service || !startsAt,
    setClient: (value: ClientSelection | null) => edit(() => setClient(value)),
    setServiceId: (value: string) => edit(() => setServiceId(value)),
    setDate: (value: string) => edit(() => setDate(value)),
    setTime: (value: string) => edit(() => setTime(value)),
    pickSlot: (slot: Date) => edit(() => setTime(toTimeInput(slot, timezone))),
    openField: (field: DraftField) => setOpenFields((fields) => [...new Set([...fields, field])]),
    confirm,
    toBookingDraft: (): BookingDraft => ({
      client,
      clientName: draft.client_name ?? '',
      serviceId,
      time,
      notes: draft.notes ?? '',
    }),
  };
}
