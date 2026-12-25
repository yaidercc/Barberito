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
        rows={12}
        value={text}
        onFocus={(event) => event.currentTarget.select()}
      />
    </div>
  );
}
