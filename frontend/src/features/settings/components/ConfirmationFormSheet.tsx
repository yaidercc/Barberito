import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import type { Barber } from '@/features/barber/api/barber.api';
import { useUpdateBarber } from '@/features/barber/hooks/useUpdateBarber';
import { ConfirmationPreview } from '@/features/confirmation/components/ConfirmationPreview';
import { useToast } from '@/shared/hooks/useToast';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextArea } from '@/shared/ui/TextArea';

const confirmationSchema = z.object({
  confirmation_note: z.string().trim().max(200, 'Escribe máximo 200 letras'),
});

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
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(confirmationSchema),
    defaultValues: { confirmation_note: barber.confirmation_note },
  });
  const note = useWatch({ control, name: 'confirmation_note' });

  const onSubmit = handleSubmit(async ({ confirmation_note }) => {
    try {
      // La nota vacía va como texto vacío: esa columna no acepta null.
      await mutateAsync({ confirmation_note });
      showToast({ message: 'Confirmación guardada' });
      onClose();
    } catch (error) {
      setError('root', { message: toAppError(error).message });
    }
  });

  return (
    <Sheet title="Confirmación para clientes" onClose={onClose} dirty={isDirty}>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
        <TextArea
          label="Nota (opcional)"
          error={errors.confirmation_note?.message}
          {...register('confirmation_note')}
        />
        <ConfirmationPreview shopName={barber.shop_name} note={note} timezone={barber.timezone} />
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
