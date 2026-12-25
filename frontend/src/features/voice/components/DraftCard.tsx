import type { ReactNode } from 'react';
import type { BookingDraft } from '@/features/agenda/components/AppointmentFormSheet';
import type { Barber } from '@/features/barber/api/barber.api';
import type { ClientResult } from '@/features/clients/api/clients.api';
import { ClientPicker, type ClientSelection } from '@/features/clients/components/ClientPicker';
import { formatDuration, formatLongDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { QueryGate } from '@/shared/ui/QueryGate';
import { TextField } from '@/shared/ui/TextField';
import { useVoiceDraft } from '../hooks/useVoiceDraft';
import type { VoiceResult } from '../lib/voice-types';
import { SlotStatus } from './SlotStatus';

interface DraftCardProps {
  barber: Barber;
  result: VoiceResult;
  onBooked: () => void;
  onCopyFailed: (text: string) => void;
  onEdit: (draft: BookingDraft, date: string | null) => void;
}

/** Lo que se entendió, para revisarlo y confirmarlo con un toque. */
export function DraftCard({ barber, result, onBooked, onCopyFailed, onEdit }: DraftCardProps) {
  const card = useVoiceDraft(barber, result, { onBooked, onCopyFailed });
  const { client, service, startsAt, check, openFields, error } = card;
  const spokenName = result.draft.client_name ?? '';
  const phoneError = error?.code === 'INVALID_PHONE' ? error.message : undefined;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-muted">Oí: “{result.transcript}”</p>
      {result.confidence === 'low' && (
        <p className="rounded-xl border border-warn px-4 py-3 font-semibold">
          Revisa que esté bien
        </p>
      )}

      <ClientField
        client={client}
        options={result.match.options}
        spokenName={spokenName}
        phoneError={phoneError}
        onChange={card.setClient}
      />

      <div className="empty:hidden">
        {card.timeLabel && <p className="font-display text-6xl tracking-wide">{card.timeLabel}</p>}
        {card.validDate && <p className="text-lg">{formatLongDate(card.validDate)}</p>}
        {service && (
          <p className="text-muted">
            {service.name} · {formatDuration(service.duration_min)} · {formatMoney(service.price)}
          </p>
        )}
        {result.draft.notes && <p className="mt-1 text-muted">Nota: {result.draft.notes}</p>}
      </div>

      {openFields.includes('date') && (
        <Field missing={!card.validDate} hint="Falta la fecha">
          <TextField
            label="Fecha"
            type="date"
            value={card.date}
            onChange={(event) => card.setDate(event.target.value)}
          />
        </Field>
      )}
      {openFields.includes('time') && (
        <Field missing={!card.time} hint="Falta la hora">
          <TextField
            label="Hora"
            type="time"
            value={card.time}
            onChange={(event) => card.setTime(event.target.value)}
          />
        </Field>
      )}
      {(openFields.includes('service') || (card.services.data && !service)) && (
        <Field missing={!service} hint="Falta el servicio">
          <QueryGate query={card.services}>
            {(services) => (
              <div role="group" aria-label="Servicio" className="grid grid-cols-2 gap-2">
                {services.map(({ id, name }) => (
                  <Chip
                    key={id}
                    selected={id === service?.id}
                    onClick={() => card.setServiceId(id)}
                  >
                    {name}
                  </Chip>
                ))}
              </div>
            )}
          </QueryGate>
        </Field>
      )}

      {service && startsAt && (
        <QueryGate query={card.agenda}>
          {() =>
            check && (
              <SlotStatus
                check={check}
                alternatives={card.alternatives}
                timezone={barber.timezone}
                onPick={card.pickSlot}
                onChangeDate={() => card.openField('date')}
              />
            )
          }
        </QueryGate>
      )}

      {error && !phoneError && (
        <p role="alert" className="text-bad">
          {error.message}
        </p>
      )}

      <div className="grid grid-cols-[auto_1fr] gap-2">
        <Button
          variant="secondary"
          onClick={() => onEdit(card.toBookingDraft(), card.validDate)}
          disabled={card.saving}
        >
          Editar
        </Button>
        <Button
          className="disabled:opacity-50"
          loading={card.saving}
          disabled={
            card.incomplete || (check?.status !== 'free' && check?.status !== 'outsideHours')
          }
          onClick={() => void card.confirm(check?.status === 'outsideHours')}
        >
          {check?.status === 'outsideHours' ? 'Agendar igual' : 'Confirmar'}
        </Button>
      </div>
    </div>
  );
}

/** Resalta un dato mientras falte. */
function Field({
  missing,
  hint,
  children,
}: {
  missing: boolean;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div className={missing ? 'rounded-xl border border-warn p-4' : ''}>
      {missing && <p className="mb-2 font-semibold text-warn">{hint}</p>}
      {children}
    </div>
  );
}

interface ClientFieldProps {
  client: ClientSelection | null;
  options: ClientResult[];
  spokenName: string;
  phoneError?: string;
  onChange: (client: ClientSelection | null) => void;
}

function ClientField({ client, options, spokenName, phoneError, onChange }: ClientFieldProps) {
  if (client?.kind === 'existing') {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-3xl font-semibold break-words">{client.client.name}</p>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="min-h-12 shrink-0 px-3 font-semibold text-gold"
        >
          Cambiar
        </button>
      </div>
    );
  }

  if (client?.kind === 'new') {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-3xl font-semibold break-words">Cliente nuevo: {client.name}</p>
        <ClientPicker value={client} onChange={onChange} phoneError={phoneError} />
      </div>
    );
  }

  if (options.length > 0) {
    return (
      <Field missing hint={`¿Cuál ${spokenName}?`}>
        <div role="group" aria-label="Cliente" className="flex flex-col gap-2">
          {options.map((option) => (
            <Chip
              key={option.id}
              selected={false}
              className="py-1.5 text-left"
              onClick={() => onChange({ kind: 'existing', client: option })}
            >
              <span className="block font-semibold">{option.name}</span>
              {option.phone && <span className="block text-sm text-muted">{option.phone}</span>}
            </Chip>
          ))}
          <Chip
            selected={false}
            className="text-left"
            onClick={() => onChange({ kind: 'new', name: spokenName, phone: '' })}
          >
            Cliente nuevo: {spokenName}
          </Chip>
        </div>
      </Field>
    );
  }

  return (
    <Field missing hint="¿Para quién es?">
      <ClientPicker value={null} onChange={onChange} />
    </Field>
  );
}
