import { Mic } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { useSpeechRecognition, type ListenProblem } from '../hooks/useSpeechRecognition';

interface ListeningStepProps {
  onPhrase: (transcript: string) => void;
  onProblem: (problem: ListenProblem) => void;
  onWrite: () => void;
  onCancel: () => void;
}

/** Escucha y muestra en vivo lo que va entendiendo. */
export function ListeningStep({ onPhrase, onProblem, onWrite, onCancel }: ListeningStepProps) {
  const { transcript, stop } = useSpeechRecognition({ onPhrase, onProblem });

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-red text-white motion-safe:animate-pulse">
        <Mic aria-hidden="true" className="size-9" />
      </span>
      <div className="flex min-h-24 flex-col justify-center">
        <p aria-live="polite" className="text-2xl font-semibold text-balance">
          {transcript || 'Te escucho…'}
        </p>
        {!transcript && (
          <p className="mt-2 text-muted">Di: “Agéndame a Juan mañana a las 4 para corte”</p>
        )}
      </div>
      <div className="grid w-full grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={stop}>Listo</Button>
      </div>
      <button type="button" onClick={onWrite} className="min-h-12 px-4 font-semibold text-gold">
        Mejor escribir
      </button>
    </div>
  );
}
