import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Barber } from '@/features/barber/api/barber.api';
import { useUpdateBarber } from '@/features/barber/hooks/useUpdateBarber';
import { useToast } from '@/shared/hooks/useToast';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextArea } from '@/shared/ui/TextArea';
import { TextField } from '@/shared/ui/TextField';

const optionalText = z.string().trim().max(200, 'Escribe máximo 200 letras');

const confirmationSchema = z.object({ address: optionalText, confirmation_note: optionalText });

export function ConfirmationFormSheet({
  barber,
  onClose,
}: {
  barber: Barber;
  onClose: () => void;
}) {
  const showToast = useToast();
  const { mutateAsync } = useUpdateBarber(barber.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(confirmationSchema),
    defaultValues: {
      address: barber.address ?? '',
      confirmation_note: barber.confirmation_note,
    },
  });

  const onSubmit = handleSubmit(async ({ address, confirmation_note }) => {
    try {
      // La nota vacía va como texto vacío: esa columna no acepta null.
      await mutateAsync({ address: address || null, confirmation_note });
      showToast({ message: 'Confirmación guardada' });
      onClose();
    } catch (error) {
      setError('root', { message: toAppError(error).message });
    }
  });

  return (
    <Sheet title="Confirmación para clientes" onClose={onClose} dirty={isDirty}>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
        <TextField
          label="Dirección (opcional)"
          autoComplete="street-address"
          error={errors.address?.message}
          {...register('address')}
        />
        <TextArea
          label="Nota (opcional)"
          error={errors.confirmation_note?.message}
          {...register('confirmation_note')}
        />
        {errors.root && (
          <p role="alert" className="text-bad">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </Button>
      </form>
    </Sheet>
  );
}
