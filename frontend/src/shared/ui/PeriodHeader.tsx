import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DateKey } from '@/shared/lib/dates';
import type { Period, PeriodView } from '@/shared/lib/period';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Tabs } from './Tabs';

const VIEW_OPTIONS: { value: PeriodView; label: string }[] = [
  { value: 'dia', label: 'Día' },
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mes' },
];

interface PeriodHeaderProps {
  /** Nombre de la pantalla. */
  heading: string;
  period: Period;
  view: PeriodView;
  today: DateKey;
  /** Se puede ver el periodo siguiente. */
  canGoNext?: boolean;
  onChange: (next: { view?: PeriodView; date?: DateKey }) => void;
}

/** Encabezado de una pantalla por periodos: título, flechas, "Hoy" y vistas de día, semana y mes. */
export function PeriodHeader({
  heading,
  period,
  view,
  today,
  canGoNext = true,
  onChange,
}: PeriodHeaderProps) {
  return (
    <>
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-muted">{heading}</h1>
          <p aria-live="polite" className="font-display text-3xl tracking-wide">
            {period.title}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <IconButton
            icon={ChevronLeft}
            label="Anterior"
            onClick={() => onChange({ date: period.previous })}
          />
          <Button variant="secondary" onClick={() => onChange({ date: today })}>
            Hoy
          </Button>
          <IconButton
            icon={ChevronRight}
            label="Siguiente"
            disabled={!canGoNext}
            onClick={() => onChange({ date: period.next })}
          />
        </div>
      </header>
      <Tabs
        label="Vista"
        options={VIEW_OPTIONS}
        value={view}
        onChange={(value) => onChange({ view: value })}
      />
    </>
  );
}
