import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAgenda } from '@/features/agenda/api/agenda.api';
import {
  createAppointment,
  fetchSlots,
  setAppointmentStatus,
} from '@/features/agenda/api/appointments.api';
import { fetchBarber } from '@/features/barber/api/barber.api';
import { searchClients } from '@/features/clients/api/clients.api';
import { fetchActiveServices, type Service } from '@/features/services/api/services.api';
import { AppError } from '@/shared/lib/errors';
import { at, barber, makeAppointment, makeTimeOff, MONDAY, workingHours } from '@/test/agenda';
import { installClipboard } from '@/test/clipboard';
import { renderWithProviders } from '@/test/render';
import { FakeRecognition, installSpeech } from '@/test/speech';
import { interpretPhrase } from '../api/voice.api';
import type { Interpretation, VoiceDraft } from '../lib/voice-types';
import { VoiceButton } from './VoiceButton';
import { VoiceSheet } from './VoiceSheet';

vi.mock('../api/voice.api', async (original) => ({
  ...(await original<typeof import('../api/voice.api')>()),
  interpretPhrase: vi.fn(),
}));
vi.mock('@/features/agenda/api/agenda.api');
vi.mock('@/features/agenda/api/appointments.api');
vi.mock('@/features/barber/api/barber.api');
vi.mock('@/features/clients/api/clients.api');
vi.mock('@/features/services/api/services.api');

const ANDRES = { id: 'andres', name: 'Andrés Mejía', phone: '+573001112233' };
const CARLOS_G = { id: 'gomez', name: 'Carlos Gómez', phone: '+573001234567' };
const CARLOS_R = { id: 'ruiz', name: 'Carlos Ruiz', phone: null };
const BARBA: Service = {
  id: 'barba',
  name: 'Barba',
  duration_min: 20,
  price: 15000,
  color: 'blue',
};
const CORTE: Service = { ...BARBA, id: 'corte', name: 'Corte', duration_min: 30, price: 25000 };

const PHRASE = 'agéndame a Andrés hoy a las 4 para barba';
const DRAFT: VoiceDraft = {
  client_name: 'Andrés',
  service_id: 'barba',
  date: MONDAY,
  time: '16:00',
  notes: null,
};
const understood = (
  draft: Partial<VoiceDraft> = {},
  confidence: 'high' | 'low' = 'high',
): Interpretation => ({
  intent: 'CREATE_APPOINTMENT',
  draft: { ...DRAFT, ...draft },
  confidence,
});

const onClose = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: at('14:00'), toFake: ['Date'] });
  installSpeech();
  vi.mocked(interpretPhrase).mockResolvedValue(understood());
  vi.mocked(fetchBarber).mockResolvedValue(barber);
  vi.mocked(searchClients).mockResolvedValue([ANDRES, CARLOS_G, CARLOS_R]);
  vi.mocked(fetchActiveServices).mockResolvedValue([BARBA, CORTE]);
  vi.mocked(fetchAgenda).mockResolvedValue({ workingHours, appointments: [], timeOff: [] });
  vi.mocked(fetchSlots).mockResolvedValue(
    ['14:15', '15:00', '15:30', '16:30', '18:30'].map((time) => at(time)),
  );
  vi.mocked(createAppointment).mockResolvedValue({ id: 'cita-nueva', price: 15000 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const open = () =>
  renderWithProviders(<VoiceSheet barber={barber} onClose={onClose} onCopyFailed={vi.fn()} />);
const say = (phrase = PHRASE) => {
  FakeRecognition.last.hear(phrase);
  FakeRecognition.last.end();
};
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const click = async (name: string | RegExp) => fireEvent.click(await button(name));

/** Abre el panel y dice una frase que se entiende así. */
async function card(draft: Partial<VoiceDraft> = {}, confidence: 'high' | 'low' = 'high') {
  vi.mocked(interpretPhrase).mockResolvedValue(understood(draft, confidence));
  open();
  say();
  await screen.findByRole('dialog', { name: '¿Agendo esta cita?' });
  await screen.findAllByText(/Barba|Corte|servicio/);
}

describe('escuchar', () => {
  it('muestra un ejemplo y, al callarse, interpreta la frase sin tocar nada', async () => {
    open();
    expect(screen.getByText(/Agéndame a Juan mañana/)).toBeInTheDocument();
    say();
    expect(await screen.findByText(`Oí: “${PHRASE}”`)).toBeInTheDocument();
    expect(interpretPhrase).toHaveBeenCalledExactlyOnceWith(PHRASE, expect.any(AbortSignal));
    expect(createAppointment).not.toHaveBeenCalled();
  });

  it('si no oye nada ofrece hablar otra vez o escribir', async () => {
    open();
    FakeRecognition.last.end();
    expect(await screen.findByText('No te oí')).toBeInTheDocument();
    expect(await button('Escribir')).toBeInTheDocument();
    await click('Hablar otra vez');
    say();
    expect(await screen.findByText('Andrés Mejía')).toBeInTheDocument();
  });

  it('al cerrar mientras interpreta, cancela y no muestra nada después', async () => {
    let signal: AbortSignal | undefined;
    vi.mocked(interpretPhrase).mockImplementation((_text, received) => {
      signal = received;
      return new Promise(() => {});
    });
    const { unmount } = open();
    say();
    await screen.findByText('Entendiendo…');
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});

describe('escribir', () => {
  const field = () => screen.findByLabelText('¿Qué cita agendo?');
  const type = async (value: string) => {
    fireEvent.change(await field(), { target: { value } });
    await click('Continuar');
  };

  it('sin reconocimiento de voz se abre directo, y sigue el mismo proceso', async () => {
    vi.unstubAllGlobals();
    open();
    expect(screen.getByRole('alert')).toHaveTextContent('dicta con el micrófono del teclado');
    await type('  Andrés a las 4  ');
    expect(await screen.findByText('Andrés Mejía')).toBeInTheDocument();
    expect(interpretPhrase).toHaveBeenCalledWith('Andrés a las 4', expect.any(AbortSignal));
  });

  it.each([
    ['not-allowed', 'Falta el permiso del micrófono'],
    ['service-not-allowed', 'dicta con el micrófono del teclado'],
    ['network', 'No se pudo conectar para reconocer la voz'],
  ])('con el error %s explica el motivo', async (error, text) => {
    open();
    FakeRecognition.last.fail(error);
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(await field()).toBeInTheDocument();
  });

  it('no envía una frase vacía o muy larga', async () => {
    open();
    await click('Mejor escribir');
    await type('   ');
    expect(await field()).toHaveAccessibleDescription(/Escribe para quién/);
    await type('a'.repeat(501));
    expect(await field()).toHaveAccessibleDescription(/máximo 500/);
    expect(interpretPhrase).not.toHaveBeenCalled();
  });
});

describe('cuando falla', () => {
  it('si no entendió, muestra lo que oyó y tres salidas', async () => {
    vi.mocked(interpretPhrase).mockResolvedValue({ intent: 'UNKNOWN' });
    open();
    say('qué calor hace hoy');
    expect(await screen.findByText('No entendí')).toBeInTheDocument();
    expect(screen.getByText('Oí: “qué calor hace hoy”')).toBeInTheDocument();
    for (const name of ['Hablar otra vez', 'Escribir', 'Agendar a mano']) {
      expect(await button(name)).toBeInTheDocument();
    }
  });

  it('si la IA no está disponible, se agenda a mano con origen PANEL', async () => {
    vi.mocked(interpretPhrase).mockRejectedValue(
      new AppError('VOICE_UNAVAILABLE', 'La voz no está disponible ahora'),
    );
    open();
    say();
    expect(await screen.findByText('La voz no está disponible ahora')).toBeInTheDocument();
    await click('Agendar a mano');
    expect(await screen.findByRole('dialog', { name: 'Agendar' })).toBeInTheDocument();
    await click(/Andrés Mejía/);
    await click(/^Barba/);
    await click('3:00 p. m.');
    await click('Agendar cita');
    await waitFor(() =>
      expect(createAppointment).toHaveBeenCalledWith(expect.objectContaining({ source: 'PANEL' })),
    );
  });

  it('sin internet conserva la frase y reintenta', async () => {
    vi.mocked(interpretPhrase).mockRejectedValueOnce(new AppError('NETWORK', 'Sin conexión'));
    open();
    say();
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    await click('Reintentar');
    expect(await screen.findByText('Andrés Mejía')).toBeInTheDocument();
    expect(vi.mocked(interpretPhrase).mock.calls.map(([phrase]) => phrase)).toEqual([
      PHRASE,
      PHRASE,
    ]);
  });

  it('se rinde a los 10 segundos', async () => {
    vi.useFakeTimers({ now: at('14:00') });
    vi.mocked(interpretPhrase).mockReturnValue(new Promise(() => {}));
    open();
    say();
    act(() => vi.advanceTimersByTime(9_999));
    expect(screen.getByText('Entendiendo…')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('La voz no está disponible ahora')).toBeInTheDocument();
  });
});

describe('tarjeta', () => {
  it('confirma con un toque, avisa y deja deshacer', async () => {
    await card({ notes: 'Degradado bajo' });
    expect(await screen.findByText('Libre')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      /Andrés Mejía.*4:00 p\. m\..*Lunes, 16 de noviembre.*Barba · 20 min · \$\s?15\.000.*Degradado bajo/,
    );
    await click('Confirmar');
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createAppointment).toHaveBeenCalledExactlyOnceWith({
      client: { id: 'andres' },
      serviceId: 'barba',
      startsAt: at('16:00'),
      notes: 'Degradado bajo',
      allowOutsideHours: false,
      source: 'VOICE',
    });
    expect(screen.getByText('Andrés Mejía: lun 16 nov, 4:00 p. m.')).toBeInTheDocument();
    await click('Deshacer');
    await waitFor(() =>
      expect(setAppointmentStatus).toHaveBeenCalledWith('cita-nueva', 'CANCELLED'),
    );
  });

  it('un doble toque crea una sola cita', async () => {
    await card();
    await screen.findByText('Libre');
    const confirm = await button('Confirmar');
    act(() => {
      confirm.click();
      confirm.click();
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(createAppointment).toHaveBeenCalledOnce();
  });

  it('avisa si no está segura', async () => {
    await card({}, 'low');
    expect(screen.getByText('Revisa que esté bien')).toBeInTheDocument();
  });

  it('completa ahí mismo lo que falta', async () => {
    await card({ service_id: null, date: null, time: null });
    expect(await button('Confirmar')).toBeDisabled();
    for (const hint of ['Falta la fecha', 'Falta la hora', 'Falta el servicio']) {
      expect(screen.getByText(hint)).toBeInTheDocument();
    }
    await click('Corte');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: MONDAY } });
    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '15:00' } });
    expect(await screen.findByText('Libre')).toBeInTheDocument();
    expect(screen.queryByText(/^Falta/)).not.toBeInTheDocument();
    await click('Confirmar');
    await waitFor(() =>
      expect(createAppointment).toHaveBeenCalledWith(
        expect.objectContaining({ serviceId: 'corte', startsAt: at('15:00') }),
      ),
    );
  });

  it('muestra la hora que entendió aunque falte la fecha', async () => {
    await card({ date: null, time: '11:00' });
    expect(screen.getByText('11:00 a. m.')).toBeInTheDocument();
    expect(screen.getByText('Falta la fecha')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeDisabled();
  });

  it('editar abre el formulario con todo puesto', async () => {
    await card({ notes: 'Degradado' });
    await click('Editar');
    expect(await screen.findByRole('dialog', { name: 'Agendar' })).toBeInTheDocument();
    expect(screen.getByText('Andrés Mejía')).toBeInTheDocument();
    expect(await button(/^Barba/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Fecha')).toHaveValue(MONDAY);
    expect(screen.getByLabelText('Otra hora')).toHaveValue('16:00');
    expect(screen.getByLabelText('Notas (opcional)')).toHaveValue('Degradado');
  });
});

describe('cliente en la tarjeta', () => {
  it('entre varios, hay que escoger', async () => {
    await card({ client_name: 'Carlos' });
    expect(screen.getByText('¿Cuál Carlos?')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeDisabled();
    expect(await button('Cliente nuevo: Carlos')).toBeInTheDocument();
    await click(/Carlos Ruiz/);
    await screen.findByText('Libre');
    await click('Confirmar');
    await waitFor(() =>
      expect(createAppointment).toHaveBeenCalledWith(
        expect.objectContaining({ client: { id: 'ruiz' } }),
      ),
    );
  });

  it('uno nuevo se crea solo al confirmar, y muestra si el teléfono está mal', async () => {
    await card({ client_name: 'Pedro' });
    expect(screen.getByText('Cliente nuevo: Pedro')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Teléfono (opcional)'), { target: { value: '123' } });
    vi.mocked(createAppointment).mockRejectedValueOnce(
      new AppError('INVALID_PHONE', 'Ese teléfono no es válido'),
    );
    await screen.findByText('Libre');
    await click('Confirmar');
    expect(await screen.findByText('Ese teléfono no es válido')).toBeInTheDocument();
    expect(createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({ client: { name: 'Pedro', phone: '123' } }),
    );
  });

  it('se puede cambiar, y sin nombre pide escogerlo', async () => {
    await card({ client_name: null });
    expect(screen.getByText('¿Para quién es?')).toBeInTheDocument();
    await click(/Andrés Mejía/);
    await click('Cambiar');
    expect(await screen.findByLabelText('Cliente')).toBeInTheDocument();
  });
});

describe('hora en la tarjeta', () => {
  const busy = makeAppointment('16:00', '16:20', {
    client: ANDRES,
    service: { id: 'barba', name: 'Barba', color: 'blue' },
  });

  it('ocupada: dice con quién, ofrece 3 cercanas y deja escoger una', async () => {
    vi.mocked(fetchAgenda).mockResolvedValue({ workingHours, appointments: [busy], timeOff: [] });
    await card();
    expect(await screen.findByText('Ocupado con Andrés Mejía (Barba)')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeDisabled();
    const group = await screen.findByRole('group', { name: 'Horas libres cercanas' });
    expect(group).toHaveTextContent('3:00 p. m.3:30 p. m.4:30 p. m.');
    await click('4:30 p. m.');
    expect(await screen.findByText('Libre')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeEnabled();
  });

  it('bloqueada o pasada: no deja confirmar', async () => {
    vi.mocked(fetchAgenda).mockResolvedValue({
      workingHours,
      appointments: [],
      timeOff: [makeTimeOff('16:00', '17:00')],
    });
    await card();
    expect(await screen.findByText('Tienes ese tiempo bloqueado')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeDisabled();
  });

  it('pasada: dice el motivo', async () => {
    await card({ time: '11:00' });
    expect(await screen.findByText('Esa hora ya pasó')).toBeInTheDocument();
    expect(await button('Confirmar')).toBeDisabled();
  });

  it('fuera de horario: solo con "Agendar igual"', async () => {
    await card({ time: '20:00' });
    expect(await screen.findByText('Está fuera de tu horario de trabajo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
    await click('Agendar igual');
    await waitFor(() =>
      expect(createAppointment).toHaveBeenCalledWith(
        expect.objectContaining({ allowOutsideHours: true }),
      ),
    );
  });

  it('sin horas libres ese día deja cambiar la fecha', async () => {
    vi.mocked(fetchSlots).mockResolvedValue([]);
    await card({ time: '11:00' });
    expect(await screen.findByText('No hay horas libres este día')).toBeInTheDocument();
    await click('Cambiar la fecha');
    expect(screen.getByLabelText('Fecha')).toHaveValue(MONDAY);
  });

  it('si se ocupó al confirmar, sigue abierta con el motivo y las alternativas', async () => {
    await card();
    await screen.findByText('Libre');
    vi.mocked(createAppointment).mockRejectedValue(
      new AppError('SLOT_TAKEN', 'Ese horario ya no está disponible'),
    );
    vi.mocked(fetchAgenda).mockResolvedValue({ workingHours, appointments: [busy], timeOff: [] });
    await click('Confirmar');
    expect(await screen.findByText('Ese horario ya no está disponible')).toBeInTheDocument();
    expect(await screen.findByText('Ocupado con Andrés Mejía (Barba)')).toBeInTheDocument();
    expect(await button('4:30 p. m.')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('copiar la confirmación desde el aviso', () => {
  const TEXT = `¡Hola Andrés! 💈
Tu cita en *Barbería Cabrera* quedó agendada:

📅 *Lunes 16 de noviembre*
🕓 *4:00 p. m.*
✂️ Barba · $15.000

Llega 5 minutos antes.`;

  /** Desde el micrófono, como en la app: la tarjeta ya no existe cuando se toca el aviso. */
  async function bookFromButton() {
    renderWithProviders(<VoiceButton />);
    await click('Agendar por voz');
    say();
    await screen.findByText('Libre');
    await click('Confirmar');
    await button('Copiar confirmación');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  }

  it('copia el texto, avisa y todavía deja deshacer', async () => {
    const writeText = installClipboard();
    await bookFromButton();
    await click('Copiar confirmación');
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(TEXT);
    await click('Deshacer');
    await waitFor(() =>
      expect(setAppointmentStatus).toHaveBeenCalledWith('cita-nueva', 'CANCELLED'),
    );
  });

  it('si no se puede copiar, abre un panel con el texto', async () => {
    installClipboard().mockRejectedValue(new Error('denegado'));
    await bookFromButton();
    await click('Copiar confirmación');
    expect(await screen.findByRole('dialog', { name: 'Confirmación' })).toBeInTheDocument();
    expect(screen.getByLabelText('Texto de la confirmación')).toHaveValue(TEXT);
    expect(screen.queryByText('Copiado')).not.toBeInTheDocument();
    await click('Cerrar');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
