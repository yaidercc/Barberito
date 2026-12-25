import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { searchClients } from '@/features/clients/api/clients.api';
import { fetchActiveServices, type Service } from '@/features/services/api/services.api';
import { AppError } from '@/shared/lib/errors';
import type { Range } from '@/shared/lib/intervals';
import { at, barber, makeAppointment, MONDAY } from '@/test/agenda';
import { installClipboard } from '@/test/clipboard';
import { renderWithProviders } from '@/test/render';
import {
  createAppointment,
  fetchSlots,
  rescheduleAppointment,
  type SlotsQuery,
} from '../api/appointments.api';
import type { Appointment } from '../lib/agenda-types';
import { AppointmentFormSheet, type BookingDraft } from './AppointmentFormSheet';

vi.mock('../api/appointments.api');
vi.mock('@/features/clients/api/clients.api');
vi.mock('@/features/services/api/services.api');

const CLIENT = { id: 'client-9', name: 'Carlos Gómez', phone: '+573001234567' };
const CORTE: Service = {
  id: 'service-1',
  name: 'Corte',
  duration_min: 30,
  price: 25000,
  color: 'red',
};
const COMBO: Service = {
  ...CORTE,
  id: 'service-2',
  name: 'Corte + barba',
  duration_min: 45,
  price: 35000,
};

const onClose = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createAppointment).mockResolvedValue({ id: 'cita-nueva', price: 25000 });
  vi.mocked(searchClients).mockResolvedValue([CLIENT]);
  vi.mocked(fetchActiveServices).mockResolvedValue([CORTE, COMBO]);
  // El combo no cabe a las 3:30.
  vi.mocked(fetchSlots).mockImplementation(async ({ serviceId }: SlotsQuery) =>
    ['10:00', '15:00', '15:30', '16:00']
      .filter((time) => serviceId === CORTE.id || time !== '15:30')
      .map((time) => at(time)),
  );
});

afterEach(() => vi.unstubAllGlobals());

function open(props: { within?: Range; moving?: Appointment; draft?: BookingDraft } = {}) {
  renderWithProviders(
    <AppointmentFormSheet barber={barber} date={MONDAY} onClose={onClose} {...props} />,
  );
}

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }));
const submit = () => click('Agendar cita');
const pressed = () =>
  screen.getAllByRole('button', { pressed: true }).map((button) => button.textContent);

async function fill(time = '4:00 p. m.') {
  await click(/Carlos Gómez/);
  await click(/^Corte 30|^Corte30/);
  await click(time);
}

describe('agendar', () => {
  it('guarda la cita y muestra el cliente, el día y la hora', async () => {
    open();
    await fill();
    fireEvent.change(screen.getByLabelText('Notas (opcional)'), { target: { value: 'Degradado' } });
    await submit();
    expect(await screen.findByRole('dialog', { name: 'Cita agendada' })).toHaveTextContent(
      /Carlos Gómez.*lun 16 nov, 4:00 p\. m\./,
    );
    expect(createAppointment).toHaveBeenCalledExactlyOnceWith({
      client: { id: 'client-9' },
      serviceId: 'service-1',
      startsAt: at('16:00'),
      notes: 'Degradado',
      allowOutsideHours: false,
      source: 'PANEL',
    });
    await click('Listo');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('al terminar copia la confirmación, con el precio que guardó la base', async () => {
    const writeText = installClipboard();
    vi.mocked(createAppointment).mockResolvedValue({ id: 'cita-nueva', price: 28000 });
    open();
    await fill();
    await submit();
    await click('Copiar confirmación');
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(`¡Hola Carlos! 💈
Tu cita en *Barbería Cabrera* quedó agendada:

📅 *Lunes 16 de noviembre*
🕓 *4:00 p. m.*
✂️ Corte · $28.000

Llega 5 minutos antes.`);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('con los datos de la voz se abre lleno y se guarda con origen VOICE', async () => {
    open({
      draft: {
        client: { kind: 'existing', client: CLIENT },
        clientName: 'Carlos',
        serviceId: CORTE.id,
        time: '15:10',
        notes: 'Degradado',
      },
    });
    await screen.findByRole('button', { name: /^Corte ?30/ });
    expect(pressed()).toEqual([expect.stringContaining('Corte30')]);
    expect(screen.getByLabelText('Otra hora')).toHaveValue('15:10');
    await submit();
    await screen.findByRole('dialog', { name: 'Cita agendada' });
    expect(createAppointment).toHaveBeenCalledExactlyOnceWith({
      client: { id: 'client-9' },
      serviceId: 'service-1',
      startsAt: at('15:10'),
      notes: 'Degradado',
      allowOutsideHours: false,
      source: 'VOICE',
    });
  });

  it('desde un hueco deja marcada la primera hora disponible', async () => {
    open({ within: { start: at('15:20'), end: at('19:00') } });
    await click(/^Corte30/);
    await vi.waitFor(() => expect(pressed()).toEqual(['Corte30 min · $25.000', '3:30']));
    await click(/^Corte \+ barba/);
    await vi.waitFor(() => expect(pressed()).toEqual(['Corte + barba45 min · $35.000', '4:00']));
  });

  it('al cambiar a un servicio que no cabe, la hora deja de estar escogida', async () => {
    open();
    await fill('3:30 p. m.');
    await click(/^Corte \+ barba/);
    await vi.waitFor(() => expect(pressed()).toEqual(['Corte + barba45 min · $35.000']));
    await submit();
    expect(await screen.findByText('Escoge una hora')).toBeInTheDocument();
    expect(createAppointment).not.toHaveBeenCalled();
  });

  it('dice qué falta y no envía nada', async () => {
    open();
    await submit();
    expect(await screen.findByText('Escoge un cliente o crea uno nuevo')).toBeInTheDocument();
    expect(screen.getByText('Escoge un servicio')).toBeInTheDocument();
    expect(screen.getByText('Escoge una hora')).toBeInTheDocument();
    expect(createAppointment).not.toHaveBeenCalled();
  });

  it('un doble toque crea una sola cita', async () => {
    vi.mocked(createAppointment).mockReturnValue(new Promise(() => {}));
    open();
    await fill();
    const button = screen.getByRole('button', { name: 'Agendar cita' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(createAppointment).toHaveBeenCalledOnce();
    expect(button).toBeDisabled();
  });

  it('fuera de horario pregunta, y solo guarda si acepta', async () => {
    vi.mocked(createAppointment).mockRejectedValueOnce(
      new AppError('OUTSIDE_WORKING_HOURS', 'Está fuera de tu horario de trabajo'),
    );
    open();
    await fill();
    await click('Otra hora');
    fireEvent.change(screen.getByLabelText('Otra hora'), { target: { value: '20:00' } });
    await submit();
    expect(await screen.findByText(/¿Agendar igual fuera de horario\?/)).toBeInTheDocument();
    expect(createAppointment).toHaveBeenCalledOnce();
    await click('Sí, agendar');
    await screen.findByRole('dialog', { name: 'Cita agendada' });
    expect(createAppointment).toHaveBeenLastCalledWith(
      expect.objectContaining({ startsAt: at('20:00'), allowOutsideHours: true }),
    );
  });

  it('si la hora se ocupó, lo dice, actualiza las horas y conserva lo demás', async () => {
    vi.mocked(createAppointment).mockRejectedValueOnce(
      new AppError('SLOT_TAKEN', 'Ese horario ya no está disponible'),
    );
    open();
    await fill();
    vi.mocked(fetchSlots).mockResolvedValue([at('10:00')]);
    await submit();
    expect(await screen.findByText('Ese horario ya no está disponible')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.queryByRole('button', { name: '4:00 p. m.' })).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Carlos Gómez')).toBeInTheDocument();
    expect(pressed()).toEqual(['Corte30 min · $25.000']);
  });

  it('un teléfono inválido se señala en su campo', async () => {
    vi.mocked(createAppointment).mockRejectedValueOnce(
      new AppError('INVALID_PHONE', 'Revisa el teléfono'),
    );
    open();
    await click(/Cliente nuevo/);
    fireEvent.change(screen.getByLabelText('Nombre del cliente nuevo'), {
      target: { value: 'Pedro' },
    });
    fireEvent.change(screen.getByLabelText('Teléfono (opcional)'), { target: { value: '12345' } });
    await click(/^Corte30/);
    await click('4:00 p. m.');
    await submit();
    await vi.waitFor(() =>
      expect(screen.getByLabelText('Teléfono (opcional)')).toHaveAccessibleDescription(
        'Revisa el teléfono',
      ),
    );
    expect(createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({ client: { name: 'Pedro', phone: '12345' } }),
    );
  });

  it('sin horas libres lo dice y deja escribir otra hora', async () => {
    vi.mocked(fetchSlots).mockResolvedValue([]);
    open();
    await click(/^Corte30/);
    expect(await screen.findByText('No hay horas libres este día')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Otra hora' })).toBeEnabled();
  });

  it('sin servicios activos lo dice', async () => {
    vi.mocked(fetchActiveServices).mockResolvedValue([]);
    open();
    expect(await screen.findByText('No tienes servicios activos')).toBeInTheDocument();
  });
});

describe('mover', () => {
  // A las 4:07, que no cae en el intervalo, y con el precio y la duración de antes.
  const moving = makeAppointment('16:07', '16:27', { price: 20000, notes: 'Nota' });

  it('muestra los datos actuales y ofrece la hora que ya ocupa', async () => {
    open({ moving });
    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument();
    await vi.waitFor(() => expect(pressed()).toEqual(['Corte20 min · $20.000', '4:07']));
    expect(screen.queryByLabelText('Cliente')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Notas (opcional)')).toHaveValue('Nota');
    expect(fetchSlots).toHaveBeenCalledWith({
      serviceId: 'service-1',
      date: MONDAY,
      movingId: moving.id,
    });
  });

  it('solo envía el servicio si cambió', async () => {
    open({ moving });
    await click('3:00 p. m.');
    await click('Guardar cambios');
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(rescheduleAppointment).toHaveBeenCalledWith({
      id: moving.id,
      startsAt: at('15:00'),
      serviceId: undefined,
      notes: 'Nota',
      allowOutsideHours: false,
    });
    expect(screen.getByRole('status')).toHaveTextContent('Cita actualizada');
  });

  it('envía el servicio nuevo', async () => {
    open({ moving });
    await click(/^Corte \+ barba/);
    await click('3:00 p. m.');
    await click('Guardar cambios');
    await vi.waitFor(() =>
      expect(rescheduleAppointment).toHaveBeenCalledWith(
        expect.objectContaining({ serviceId: 'service-2' }),
      ),
    );
  });

  it('ofrece el servicio de la cita aunque esté desactivado', async () => {
    vi.mocked(fetchActiveServices).mockResolvedValue([COMBO]);
    open({ moving });
    expect(await screen.findByRole('button', { name: /^Corte20/ })).toBeInTheDocument();
  });
});
