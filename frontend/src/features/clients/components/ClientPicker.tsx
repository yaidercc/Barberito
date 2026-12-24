import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { QueryGate } from '@/shared/ui/QueryGate';
import { TextField } from '@/shared/ui/TextField';
import type { ClientResult } from '../api/clients.api';
import { useClientSearch } from '../hooks/useClientSearch';
import { usePhoneOwner } from '../hooks/usePhoneOwner';

export type ClientSelection =
  { kind: 'existing'; client: ClientResult } | { kind: 'new'; name: string; phone: string };

interface ClientPickerProps {
  value: ClientSelection | null;
  onChange: (value: ClientSelection | null) => void;
  /** Texto con el que empieza la búsqueda. */
  initialSearch?: string;
  nameError?: string;
  phoneError?: string;
}

/** Escoge un cliente guardado o escribe los datos de uno nuevo. */
export function ClientPicker({
  value,
  onChange,
  initialSearch,
  nameError,
  phoneError,
}: ClientPickerProps) {
  if (value?.kind === 'existing') {
    return (
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card-2 pl-4">
        <ClientLabel client={value.client} />
        <ChangeButton onClick={() => onChange(null)} />
      </div>
    );
  }
  if (value?.kind === 'new') {
    return (
      <NewClientFields
        value={value}
        onChange={onChange}
        nameError={nameError}
        phoneError={phoneError}
      />
    );
  }
  return <ClientSearch onChange={onChange} initialText={initialSearch} error={nameError} />;
}

function ClientSearch({
  onChange,
  initialText = '',
  error,
}: {
  onChange: (value: ClientSelection) => void;
  initialText?: string;
  error?: string;
}) {
  const [text, setText] = useState(initialText);
  const results = useClientSearch(text);

  function createNew() {
    // Si escribió un número, es el teléfono y no el nombre.
    const isPhone = /^[\d\s+().-]+$/.test(text.trim());
    onChange({ kind: 'new', name: isPhone ? '' : text.trim(), phone: isPhone ? text.trim() : '' });
  }

  return (
    <div>
      <TextField
        label="Cliente"
        type="search"
        placeholder="Nombre o teléfono"
        autoComplete="off"
        value={text}
        error={error}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="mt-2 max-h-56 overflow-y-auto rounded-xl bg-card-2">
        <QueryGate query={results}>
          {(clients) => (
            <ul aria-label="Clientes">
              {clients.map((client) => (
                <li key={client.id} className="border-b border-line">
                  <button
                    type="button"
                    className="min-h-12 w-full px-4 py-1.5 text-left"
                    onClick={() => onChange({ kind: 'existing', client })}
                  >
                    <ClientLabel client={client} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryGate>
        <button
          type="button"
          onClick={createNew}
          className="flex min-h-12 w-full items-center gap-2 px-4 text-left font-semibold text-gold"
        >
          <UserPlus aria-hidden="true" className="size-5 shrink-0" />
          {text.trim() ? `Cliente nuevo: ${text.trim()}` : 'Cliente nuevo'}
        </button>
      </div>
    </div>
  );
}

function NewClientFields({
  value,
  onChange,
  nameError,
  phoneError,
}: ClientPickerProps & { value: Extract<ClientSelection, { kind: 'new' }> }) {
  const owner = usePhoneOwner(value.phone);
  const name = value.name.trim();

  return (
    <div className="flex flex-col gap-3">
      <TextField
        label="Nombre del cliente nuevo"
        autoComplete="off"
        maxLength={100}
        value={value.name}
        error={nameError}
        onChange={(event) => onChange({ ...value, name: event.target.value })}
      />
      <TextField
        label="Teléfono (opcional)"
        type="tel"
        autoComplete="off"
        value={value.phone}
        error={phoneError}
        onChange={(event) => onChange({ ...value, phone: event.target.value })}
      />
      {owner && owner.name !== name && (
        <div role="alert" className="rounded-xl border border-warn p-4 text-sm">
          <p>
            Ese teléfono es de <strong>{owner.name}</strong>. Si guardas así, se usará ese cliente y
            su nombre cambiará{name ? ` a ${name}` : ''}.
          </p>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => onChange({ kind: 'existing', client: owner })}
          >
            Usar a {owner.name}
          </Button>
        </div>
      )}
      <ChangeButton onClick={() => onChange(null)} label="Buscar otro cliente" />
    </div>
  );
}

function ClientLabel({ client }: { client: ClientResult }) {
  return (
    <span className="block min-w-0">
      <span className="block truncate font-semibold">{client.name}</span>
      {client.phone && <span className="block text-sm text-muted">{client.phone}</span>}
    </span>
  );
}

function ChangeButton({ onClick, label = 'Cambiar' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="min-h-12 px-4 font-semibold text-gold">
      {label}
    </button>
  );
}
