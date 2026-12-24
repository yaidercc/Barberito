import { Button } from './Button';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}

/** Algo no se pudo cargar: dice por qué y deja reintentar. */
export function ErrorState({ message, onRetry, retrying }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center gap-5 py-12 text-center">
      <p role="alert">{message}</p>
      <Button variant="secondary" onClick={onRetry} loading={retrying}>
        Reintentar
      </Button>
    </div>
  );
}
