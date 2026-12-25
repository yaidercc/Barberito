import { TextArea } from '@/shared/ui/TextArea';

/** Salida cuando el navegador no deja copiar: el texto a la vista, que se selecciona al tocarlo. */
export function ManualCopy({ text }: { text: string }) {
  return (
    <div>
      <p role="alert" className="mb-3 font-semibold">
        No se pudo copiar. Cópialo a mano:
      </p>
      <TextArea
        label="Texto de la confirmación"
        readOnly
        rows={visibleLines(text)}
        value={text}
        onFocus={(event) => event.currentTarget.select()}
      />
    </div>
  );
}

/** Líneas que ocupa en un celular de 390 px, donde caben unas 30 letras, para verlo todo sin bajar. */
function visibleLines(text: string): number {
  return text
    .split('\n')
    .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / 30)), 0);
}
