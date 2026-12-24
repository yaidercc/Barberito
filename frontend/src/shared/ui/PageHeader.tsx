/** Título de una pantalla del panel, con un texto opcional encima. */
export function PageHeader({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="text-muted">{eyebrow}</p>}
      <h1 className="font-display text-5xl tracking-wide">{title}</h1>
    </header>
  );
}
