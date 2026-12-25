import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toAppError } from '@/shared/lib/errors';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import type { ManagedService } from '../api/services.api';
import { useSaveService } from '../hooks/useSaveService';
import { serviceColor } from '../lib/service-color';
import { SERVICE_COLORS, serviceSchema } from '../lib/service-schema';

interface ServiceFormSheetProps {
  barberId: string;
  /** El que se edita. Sin él, se agrega uno nuevo. */
  service?: ManagedService;
  /** Todos los servicios, para no repetir nombres. */
  services: ManagedService[];
  onClose: () => void;
}

export function ServiceFormSheet({ barberId, service, services, onClose }: ServiceFormSheetProps) {
  const { save, setActive } = useSaveService(barberId);
  const takenNames = services.filter(({ id }) => id !== service?.id).map(({ name }) => name);
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(serviceSchema(takenNames)),
    defaultValues: {
      name: service?.name ?? '',
      duration_min: String(service?.duration_min ?? 30),
      price: service ? formatMoney(service.price).replace('$', '') : '',
      color: service?.color ?? 'red',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save(values, service?.id);
      onClose();
    } catch (error) {
      setError('root', { message: toAppError(error).message });
    }
  });

  /** Cierra enseguida: el resultado sale en un aviso, que quedaría tapado por el panel. */
  function toggleActive(current: ManagedService) {
    void setActive(current, !current.is_active);
    onClose();
  }

  return (
    <Sheet title={service ? 'Editar servicio' : 'Nuevo servicio'} onClose={onClose} dirty={isDirty}>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
        <TextField label="Nombre" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Duración (minutos)"
            inputMode="numeric"
            error={errors.duration_min?.message}
            {...register('duration_min')}
          />
          <TextField
            label="Precio ($)"
            inputMode="numeric"
            error={errors.price?.message}
            {...register('price')}
          />
        </div>
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-muted">Color en la agenda</legend>
              <div className="grid grid-cols-3 gap-2">
                {SERVICE_COLORS.map(({ value, label }) => (
                  <Chip
                    key={value}
                    selected={field.value === value}
                    onClick={() => field.onChange(value)}
                    className="flex items-center gap-2"
                  >
                    <span
                      aria-hidden="true"
                      className="size-4 shrink-0 rounded"
                      style={serviceColor(value)}
                    />
                    {label}
                  </Chip>
                ))}
              </div>
            </fieldset>
          )}
        />
        {errors.root && (
          <p role="alert" className="text-bad">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </Button>
        {/* Con cambios sin guardar se esconde: cerraría el panel y se perderían. */}
        {service && !isDirty && (
          <Button variant="secondary" onClick={() => toggleActive(service)}>
            {service.is_active ? 'Desactivar' : 'Activar'}
          </Button>
        )}
      </form>
    </Sheet>
  );
}
