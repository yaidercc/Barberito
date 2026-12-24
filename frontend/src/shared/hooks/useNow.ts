import { useEffect, useState } from 'react';

const MINUTE_MS = 60_000;

/** La hora actual. Cambia al empezar cada minuto y al volver a la app. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      setNow(new Date());
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(tick, MINUTE_MS - (Date.now() % MINUTE_MS));
    }
    // Con la app en segundo plano, el celular pausa los temporizadores.
    function handleVisibility() {
      if (document.visibilityState === 'visible') tick();
    }

    schedule();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return now;
}
