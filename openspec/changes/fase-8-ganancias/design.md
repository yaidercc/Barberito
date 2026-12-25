## Context

Hoy `EarningsPage` es solo un texto. El Calendario ya resuelve periodos (`getPeriod`), la vista y la fecha en la dirección (`useCalendarParams`) y el encabezado con flechas.

| Situación | Consecuencia |
|---|---|
| La API de Supabase entrega máximo 1.000 filas y no avisa si recorta | Pedir dos meses juntos puede pasar de ese límite y mostrar menos plata de la real. Se pide cada periodo por separado |
| El periodo actual casi siempre va a la mitad | Compararlo con el anterior completo diría "▼ 70 %" todos los martes |
| En 390 px, 31 barras miden unos 10 px cada una | No cabe el valor de cada día, y no hay cursor para consultarlo |
| Los cambios de estado pasan todos por `useAgendaRefresh` | Basta con invalidar ahí también las ganancias |

## Goals / Non-Goals

**Goals:**
- Que todas las cuentas estén en funciones puras con tests, fáciles de pasar a un backend.
- Reutilizar la navegación del Calendario, no copiarla.

**Non-Goals:**
- Una función SQL para el resumen. Con cientos de filas por periodo, sumar en el front es inmediato.
- Una librería de gráficas para 7 barras.

## Decisions

### 1. Archivos

```
frontend/src/
  features/earnings/
    pages/        EarningsPage
    components/   EarningsTotal, EarningsBars, EarningsStats
    hooks/        useEarnings
    api/          earnings.api.ts
    lib/          summarize.ts, compare.ts
  shared/
    lib/          period.ts        (viene de calendar/lib/calendar-period.ts)
                  money.ts         (+ formatShortMoney)
    hooks/        usePeriodParams  (viene de calendar/hooks/useCalendarParams)
    ui/           PeriodHeader     (sale de CalendarPage: título, flechas, "Hoy" y pestañas)
```

Mover esas piezas va en un commit propio, sin cambiar el comportamiento: los tests del Calendario deben pasar sin tocar lo que comprueban. `PeriodHeader` recibe si se puede avanzar; el Calendario siempre puede.

### 2. Datos

```ts
type EarningsRow = Pick<Tables<'appointments'>, 'starts_at' | 'price' | 'status'>; // DONE y NO_SHOW

fetchEarnings(range: Range): Promise<EarningsRow[]>

summarize(rows, { from, to, timezone }): {
  total: number; services: number; averageTicket: number | null; noShows: number;
  bestDay: { date: DateKey; total: number } | null;
  days: { date: DateKey; total: number }[];        // todos, incluidos los que van en 0
}
groupByWeek(days): { from: DateKey; to: DateKey; total: number }[]
comparableEnd(view, period, now, timezone): Date   // hasta dónde contar el periodo anterior
changePercent(current, previous): number | null    // null si previous es 0
```

- Son dos consultas, el periodo y el anterior, con la clave `['earnings', from, to]`. Al ir hacia atrás, el periodo anterior ya está en caché.
- Solo se piden tres columnas: ni clientes ni notas.
- La pantalla depende solo de la consulta del periodo. Si falla la otra, no hay comparación.
- `useAgendaRefresh` invalida también `['earnings']`.

### 3. Comparación

Si el periodo está en curso, el anterior se cuenta hasta el mismo punto: ayer a esta hora, la semana pasada el mismo día a esta hora, o el mes pasado el mismo número de día a esta hora. Si ese mes no tiene ese día, se cuenta completo.

El texto dice el sentido con palabras y flecha, no solo con color: "▲ 25 % más que la semana pasada a esta altura" o "▼ 8 % menos que la semana anterior".

**Alternativa descartada:** comparar siempre con el periodo completo, como dice el plan. Al inicio de cada semana y de cada mes diría que va perdiendo.

### 4. Pantalla

- Encabezado igual al del Calendario: "Ganancias" pequeño, el periodo grande, flechas, "Hoy" y pestañas.
- Total en dorado, comparación, barras y las cuatro tarjetas, en el orden del mockup.
- **Barras:** una lista (`<ol>`) con columnas de alto proporcional al valor más alto. Cada una tiene su valor completo para lectores de pantalla.
- **Colores:** la más alta en dorado y la actual en rojo. Si son la misma, dorado, y su nombre en negrita indica que es la actual. Las demás van en `#8F877B`, porque el gris del mockup (`#3A3631`) casi no se distingue de la tarjeta.
- **Valor abreviado:** hasta tres cifras con `k` o `M`.

### 5. Tests

- **Funciones puras:** semana con días en 0, cita de las 8 p. m., meses de 28, 29, 30 y 31 días, semanas cortadas por el mes, empate, comparación en curso y terminada, mes anterior más corto, anterior en 0 y abreviaturas.
- **Componentes:** los escenarios de la pantalla, simulando `earnings.api.ts`.
- **Contra la base:** los totales de día, semana y mes deben coincidir con una consulta SQL directa.

### 6. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **El periodo en curso se compara hasta la misma altura**, no con el anterior completo.
2. **El Mes muestra barras por semana.** El plan pedía una por día; en el celular no se podría leer cuánto vale cada una.
3. **El Día no tiene barras ni "Día más fuerte"**: sería una sola barra.
4. **No se puede avanzar a periodos futuros.**
5. **El porcentaje va sin decimales**, como en el mockup. El contrato decía uno.
6. **La dirección usa `?vista=` y `?fecha=`**, igual que el Calendario, en vez de `?periodo=`.
7. **El mockup tiene un error:** dice que el día más fuerte es el viernes, pero la barra más alta es la del sábado. Manda la barra más alta.

## Risks / Trade-offs

- [Una cita que no se marca como "Hecho" no suma] → Es la regla del producto. El mensaje del periodo vacío lo explica.
- [Más de 1.000 citas hechas o fallidas en un mes] → Serían más de 32 al día todos los días. No aplica a un solo barbero.
- [Una cita que se hizo ayer pero se marca hoy] → Cuenta en el día de la cita, no en el que se marcó.
