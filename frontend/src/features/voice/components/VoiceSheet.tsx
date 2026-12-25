import { useState, type ReactNode } from 'react';
import {
  AppointmentFormSheet,
  type BookingDraft,
} from '@/features/agenda/components/AppointmentFormSheet';
import type { Barber } from '@/features/barber/api/barber.api';
import { toDateKey, type DateKey } from '@/shared/lib/dates';
import type { AppError } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { Spinner } from '@/shared/ui/Spinner';
import { useInterpretVoice } from '../hooks/useInterpretVoice';
import { canListen, type ListenProblem } from '../hooks/useSpeechRecognition';
import { MAX_PHRASE_LENGTH, type VoiceResult } from '../lib/voice-types';
import { DraftCard } from './DraftCard';
import { ListeningStep } from './ListeningStep';
import { TextStep } from './TextStep';

type Step =
  | { name: 'listen' }
  | { name: 'silence' }
  | { name: 'write'; text: string; notice?: string }
  | { name: 'interpret'; transcript: string }
  | { name: 'unknown'; transcript: string }
  | { name: 'failed'; transcript: string; error: AppError }
  | { name: 'draft'; result: VoiceResult }
  | { name: 'form'; date: DateKey | null; draft?: BookingDraft };

const NOTICES: Record<Exclude<ListenProblem, 'silence'>, string> = {
  permission: 'Falta el permiso del micrófono. Actívalo en el navegador, o escribe la cita.',
  network: 'No se pudo conectar para reconocer la voz. Abre la app en Chrome, o escribe la cita.',
  unavailable: 'Aquí no se puede reconocer la voz. Escribe, o dicta con el micrófono del teclado.',
};

interface VoiceSheetProps {
  barber: Barber;
  onClose: () => void;
  /** La cita quedó, pero no se pudo copiar su confirmación. Llega con este panel ya cerrado. */
  onCopyFailed: (text: string) => void;
}

/** Agendar hablando: escuchar o escribir, interpretar y confirmar. */
export function VoiceSheet({ barber, onClose, onCopyFailed }: VoiceSheetProps) {
  const [step, setStep] = useState<Step>(() =>
    canListen() ? { name: 'listen' } : { name: 'write', text: '', notice: NOTICES.unavailable },
  );
  const interpret = useInterpretVoice();

  function handlePhrase(phrase: string) {
    const transcript = phrase.slice(0, MAX_PHRASE_LENGTH);
    setStep({ name: 'interpret', transcript });
    void interpret(transcript, {
      onResult: (result) => setStep({ name: 'draft', result }),
      onUnknown: () => setStep({ name: 'unknown', transcript }),
      onError: (error) => setStep({ name: 'failed', transcript, error }),
    });
  }

  function handleProblem(problem: ListenProblem) {
    if (problem === 'silence') setStep({ name: 'silence' });
    else setStep({ name: 'write', text: '', notice: NOTICES[problem] });
  }

  if (step.name === 'form') {
    return (
      <AppointmentFormSheet
        barber={barber}
        date={step.date ?? toDateKey(new Date(), barber.timezone)}
        draft={step.draft}
        onClose={onClose}
      />
    );
  }

  const listenAgain = canListen() && (
    <Button onClick={() => setStep({ name: 'listen' })}>Hablar otra vez</Button>
  );
  const write = (text = '') => (
    <Button variant="secondary" onClick={() => setStep({ name: 'write', text })}>
      Escribir
    </Button>
  );
  const byHand = (
    <Button variant="secondary" onClick={() => setStep({ name: 'form', date: null })}>
      Agendar a mano
    </Button>
  );

  function renderStep(current: Exclude<Step, { name: 'form' }>): ReactNode {
    switch (current.name) {
      case 'listen':
        return (
          <ListeningStep
            onPhrase={handlePhrase}
            onProblem={handleProblem}
            onWrite={() => setStep({ name: 'write', text: '' })}
            onCancel={onClose}
          />
        );
      case 'silence':
        return (
          <Message title="No te oí">
            {listenAgain}
            {write()}
          </Message>
        );
      case 'write':
        return (
          <TextStep notice={current.notice} initialText={current.text} onPhrase={handlePhrase} />
        );
      case 'interpret':
        return (
          <div className="text-center">
            <p className="text-lg">“{current.transcript}”</p>
            <Spinner label="Entendiendo…" />
          </div>
        );
      case 'unknown':
        return (
          <Message title="No entendí" transcript={current.transcript}>
            {listenAgain}
            {write(current.transcript)}
            {byHand}
          </Message>
        );
      case 'failed':
        return (
          <Message title={current.error.message} transcript={current.transcript}>
            <Button onClick={() => handlePhrase(current.transcript)}>Reintentar</Button>
            {byHand}
          </Message>
        );
      case 'draft':
        return (
          <DraftCard
            barber={barber}
            result={current.result}
            onBooked={onClose}
            onCopyFailed={onCopyFailed}
            onEdit={(draft, date) => setStep({ name: 'form', date, draft })}
          />
        );
    }
  }

  return (
    <Sheet
      title={step.name === 'draft' ? '¿Agendo esta cita?' : 'Agendar por voz'}
      onClose={onClose}
      dirty={step.name === 'draft' || step.name === 'write'}
    >
      {renderStep(step)}
    </Sheet>
  );
}

function Message({
  title,
  transcript,
  children,
}: {
  title: string;
  transcript?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p role="alert" className="text-xl font-semibold">
        {title}
      </p>
      {transcript && <p className="text-muted">Oí: “{transcript}”</p>}
      <div className="mt-3 flex flex-col gap-2">{children}</div>
    </div>
  );
}
