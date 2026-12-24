import { useEffect, useRef, useState } from 'react';

/** TypeScript no trae los tipos de esta API: aquí va solo lo que se usa. */
interface RecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => Recognition;

/** Por qué no se oyó nada. */
export type ListenProblem = 'silence' | 'permission' | 'network' | 'unavailable';

const SILENCE_MS = 8_000;

const PROBLEMS = new Map<string, ListenProblem>([
  ['no-speech', 'silence'],
  ['not-allowed', 'permission'],
  ['network', 'network'],
]);

function getRecognition(): RecognitionConstructor | undefined {
  const scope = window as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

/** Que exista no garantiza que funcione: en una app instalada en iPhone falla al empezar. */
export const canListen = () => getRecognition() !== undefined;

interface Listeners {
  onPhrase: (transcript: string) => void;
  onProblem: (problem: ListenProblem) => void;
}

/**
 * Escucha mientras el componente esté montado, y avisa una sola vez: con la frase o con el problema.
 * El navegador corta al detectar silencio.
 */
export function useSpeechRecognition({ onPhrase, onProblem }: Listeners) {
  const [transcript, setTranscript] = useState('');
  const recognition = useRef<Recognition>(null);
  const listeners = useRef<Listeners>({ onPhrase, onProblem });
  useEffect(() => {
    listeners.current = { onPhrase, onProblem };
  });

  useEffect(() => {
    const Constructor = getRecognition();
    if (!Constructor) return listeners.current.onProblem('unavailable');

    const instance = new Constructor();
    recognition.current = instance;
    let heard = '';
    let done = false;

    function finish(problem: ListenProblem) {
      if (done) return;
      release();
      // Si alcanzó a entender algo, eso vale más que el error.
      if (heard) listeners.current.onPhrase(heard);
      else listeners.current.onProblem(problem);
    }
    function release() {
      done = true;
      clearTimeout(timer);
      clearTimeout(starter);
      instance.abort();
    }

    const timer = setTimeout(() => finish('silence'), SILENCE_MS);
    instance.lang = 'es-CO';
    instance.interimResults = true;
    instance.onresult = ({ results }) => {
      if (done) return;
      heard = Array.from(results, (result) => result[0]?.transcript ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (heard) clearTimeout(timer);
      setTranscript(heard);
    };
    instance.onerror = ({ error }) => finish(PROBLEMS.get(error) ?? 'unavailable');
    instance.onend = () => finish('silence');
    // En desarrollo, React monta, quita y vuelve a montar enseguida. Esperar un instante evita
    // encender el micrófono dos veces seguidas, que el navegador puede rechazar.
    const starter = setTimeout(() => {
      try {
        instance.start();
      } catch {
        finish('unavailable');
      }
    });
    return release;
  }, []);

  return {
    transcript,
    /** Deja de escuchar y entrega lo que se entendió. */
    stop: () => recognition.current?.stop(),
  };
}
