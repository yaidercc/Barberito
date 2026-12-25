import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, type Location } from 'react-router';
import { z } from 'zod';
import { toAppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { signIn } from '../api/auth.api';
import { useAuth } from '../hooks/useAuth';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Escribe tu correo').pipe(z.email('Revisa tu correo')),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

export function LoginPage() {
  const { isSignedIn } = useAuth();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Al entrar, la sesión cambia y esta misma línea lleva a la pantalla que se había pedido.
  if (isSignedIn) {
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from ?? '/app/hoy'} replace />;
  }

  const onSubmit = handleSubmit(async ({ email, password }) => {
    try {
      await signIn(email, password);
    } catch (error) {
      setError('root', { message: toAppError(error).message });
    }
  });

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-6xl tracking-wide">El barberito</h1>
      <p className="mt-2 mb-10 text-muted">Entra para ver tu agenda.</p>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="flex flex-col gap-5">
        <TextField
          label="Correo"
          type="email"
          autoComplete="username"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {errors.root && (
          <p role="alert" className="text-bad">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </main>
  );
}
