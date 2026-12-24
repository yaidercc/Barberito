import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { MAX_PHRASE_LENGTH } from '../lib/voice-types';

interface TextStepProps {
  /** Por qué no se pudo escuchar, si pasó. */
  notice?: string;
  initialText: string;
  onPhrase: (transcript: string) => void;
}

/** Escribir la frase en vez de decirla. */
export function TextStep({ notice, initialText, onPhrase }: TextStepProps) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const phrase = text.trim();
    if (!phrase) setError('Escribe para quién es la cita y a qué hora');
    else if (phrase.length > MAX_PHRASE_LENGTH) {
      setError(`Es muy larga: máximo ${MAX_PHRASE_LENGTH} caracteres`);
    } else onPhrase(phrase);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {notice && <p role="alert">{notice}</p>}
      <TextField
        label="¿Qué cita agendo?"
        placeholder="Juan mañana a las 4 para corte"
        autoComplete="off"
        enterKeyHint="send"
        autoFocus
        value={text}
        error={error}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
      />
      <Button type="submit">Continuar</Button>
    </form>
  );
}
