/** Rango de tiempo semiabierto [start, end): tocar el borde no es cruzarse. */
export interface Range {
  start: Date;
  end: Date;
}

export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

export function minutesBetween({ start, end }: Range): number {
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

/** La parte de un rango que cae dentro de los límites, o null si no se cruzan. */
export function clip(range: Range, bounds: Range): Range | null {
  if (!overlaps(range, bounds)) return null;
  return {
    start: range.start > bounds.start ? range.start : bounds.start,
    end: range.end < bounds.end ? range.end : bounds.end,
  };
}

/** Lo que queda de un rango después de quitarle los cortes, en orden. */
export function subtract(base: Range, cuts: Range[]): Range[] {
  return cuts.reduce<Range[]>(
    (pieces, cut) =>
      pieces.flatMap((piece) => {
        if (!overlaps(piece, cut)) return [piece];
        const rest: Range[] = [];
        if (piece.start < cut.start) rest.push({ start: piece.start, end: cut.start });
        if (cut.end < piece.end) rest.push({ start: cut.end, end: piece.end });
        return rest;
      }),
    [base],
  );
}

/** Une los rangos que se tocan o se cruzan. Recibe los rangos en cualquier orden. */
export function mergeTouching(ranges: Range[]): Range[] {
  const merged: Range[] = [];
  for (const range of [...ranges].sort((a, b) => a.start.getTime() - b.start.getTime())) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) {
      if (range.end > last.end) last.end = range.end;
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}
