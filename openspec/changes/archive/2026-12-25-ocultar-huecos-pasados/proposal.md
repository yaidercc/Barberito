## Why

En la lista del día, los huecos que ya pasaron salían apagados y sin botón. No sirven para agendar y confunden: "Libre · 10:00 – 10:47" parece un dato importante y solo es el tiempo que ya se fue.

## What Changes

- La lista de Hoy y la vista de Día del Calendario ya no muestran los huecos que pasaron. Un hueco en curso empieza en la hora actual.
- Las citas y los bloqueos que ya pasaron se siguen viendo.
- Si a un día de trabajo no le queda nada que mostrar, dice "No hay citas ni horas libres".

### Fuera de este cambio

- La vista de Semana, que ya los ocultaba, y la ocupación del Mes, que sigue contando el día completo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `agenda`: la línea de tiempo no muestra los huecos que ya pasaron.

## Impact

- **Código:** `DayTimeline` y `FreeRow`, en `frontend/src/features/agenda/components/`. Sin cambios en datos ni dependencias.
