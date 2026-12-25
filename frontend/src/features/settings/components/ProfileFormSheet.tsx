import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Barber } from '@/features/barber/api/barber.api';
import { useUpdateBarber } from '@/features/barber/hooks/useUpdateBarber';
import { useToast } from '@/shared/hooks/useToast';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';

const name = z
  .string()
  .trim()
  .min(2, 'Escribe al menos 2 letras')
  .max(100, 'Escribe máximo 100 letras');

const profileSchema = z.object({ name, shop_name: name });

export function ProfileFormSheet({ barber, onClose }: { barber: Barber; onClose: () => void }) {
  const showToast = useToast();
  const { mutateAsync } = useUpdateBarber(barber.id);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: barber.name, shop_name: barber.shop_name },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutateAsync(values);
      showToast({ message: 'Perfil guardado' });
      onClose();
    } catch (error) {
      setError('root', { message: toAppError(error).message });
    }
  });

  return (
    <Sheet title="Perfil" onClose={onClose} dirty={isDirty}>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
        <TextField
          label="Tu nombre"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Nombre de la barbería"
          autoComplete="organization"
          error={errors.shop_name?.message}
          {...register('shop_name')}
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
