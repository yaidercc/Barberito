## Context

La base ya permite todo: permisos por columna en `barbers` y `services`, y `replace_working_hours` para el horario. En el front, Ajustes solo muestra el perfil y "Cerrar sesión".

Lo que condiciona el diseño:

| Situación | Consecuencia |
|---|---|
| `replace_working_hours` reemplaza la semana completa | Para cambiar un día hay que enviar también los demás |
| `useBarber` nunca vuelve a pedir el perfil (`staleTime: Infinity`) | Al guardar hay que actualizar la caché a mano |
| `useServices` solo trae los activos | Ajustes necesita otra consulta, con los desactivados |
| Un campo de hora no puede escribir "24:00" | Cerrar a las 00:00 se traduce a `24:00`, que Postgres acepta como fin del día |

## Goals / Non-Goals

**Goals:**
- Configurar una cuenta nueva en pocos toques.
- Que la conversión entre bloques y "abre, cierra, almuerzo" sea una función pura con tests.

**Non-Goals:**
- Cambios en las tablas o en las funciones SQL.
- Guardar todo Ajustes con un solo botón: cada sección se guarda por separado.

## Decisions

### 1. Archivos

```
frontend/src/
  features/
    settings/
      pages/        SettingsPage (arma las secciones)
      components/   WorkingHoursSection, DayHoursSheet, SlotIntervalSection,
                    ConfirmationSection, ConfirmationFormSheet,
                    ProfileSection, ProfileFormSheet
      hooks/        useWorkingHours, useSaveWorkingHours
      api/          working-hours.api.ts
      lib/          day-hours.ts
    services/
      components/   ServicesSection, ServiceFormSheet
      hooks/        useAllServices, useSaveService
      api/          services.api.ts (se amplía)
      lib/          service-schema.ts, service-color.ts (viene de agenda/lib)
    barber/
      hooks/        useUpdateBarber
      api/          barber.api.ts (se amplía)
  shared/ui/        SettingsCard, Switch, TextArea
```

`service-color.ts` se mueve a `services`: ahora lo usan dos features, y `services` no debe depender de `agenda`.

### 2. Datos

| Operación | Llamada | Qué se actualiza |
|---|---|---|
| Ver servicios | `services`, todos, por nombre | — |
| Crear o editar un servicio | `insert` / `update` en `services` | `services`, `slots`, `agenda` |
| Ver el horario | `working_hours`, por día y hora | — |
| Guardar el horario | RPC `replace_working_hours` | `working-hours`, `slots`, `agenda` |
| Guardar el perfil, la confirmación o el intervalo | `update` en `barbers` | `barber`, `slots` |

- Claves nuevas: `['services', 'all']` y `['working-hours']`. Invalidar `['services']` alcanza a las dos listas de servicios.
- `Barber` suma `address` y `confirmation_note`, que la fase 7 también necesita.
- Los `update` piden de vuelta la fila (`.select().single()`): si no se cambió ninguna, hay error en vez de un falso éxito. En el perfil, esa fila reemplaza la de la caché.

### 3. Horario

```ts
type DayHours = { open: string; close: string; breaks: { start: string; end: string }[] }; // "HH:mm"

toDayHours(blocks): DayHours | null                      // null: cerrado
toBlocks(weekday, hours): WorkingBlock[]
validateDayHours(hours): Errors
replaceDays(week, weekdays, hours): WorkingBlock[]       // toda la semana, lista para la RPC
```

- El barbero piensa en "abro, cierro, almuerzo", no en bloques. El espacio entre dos bloques es el almuerzo; dos bloques que se tocan se juntan en uno.
- `breaks` es una lista para no perder datos si un día tiene más de dos bloques, aunque la app solo ofrezca agregar un almuerzo.
- Se edita un día en un panel, con botones "Aplicar también a" para los demás. Así, configurar de lunes a sábado es un solo formulario y no seis.
- Al abrir un día cerrado se proponen 9:00 a. m. a 6:00 p. m.; al agregar almuerzo, 12:00 a 1:00 p. m.
- Al guardar se vuelve a leer el horario y sobre él se cambian solo los días escogidos, para no pisar con datos viejos lo que se cambió en otro dispositivo.

**Alternativa descartada:** los siete días abiertos en la pantalla, con un botón Guardar. Son hasta 28 campos de hora en un celular.

### 4. Formularios

React Hook Form y Zod, como en el inicio de sesión, con los mismos límites que la base. El panel de horario usa estado simple porque sus campos aparecen y desaparecen, y valida con `validateDayHours`.

- **Precio:** campo numérico que ignora puntos, espacios y `$`.
- **Duración:** campo numérico en minutos.
- **Nombre repetido:** se compara sin tildes ni mayúsculas con los servicios ya cargados. Es una ayuda del front, no una regla de la base.
- **Dirección vacía** se guarda como `null`. **Nota vacía**, como texto vacío, porque la columna no acepta `null`.
- **Intervalo:** tres botones; se marca el nuevo valor cuando la base responde.

### 5. Pantalla

Orden: Servicios y precios, Horario, Agenda, Confirmación para clientes, Perfil y "Cerrar sesión". Servicios y horario cargan y fallan por separado. Si falla el perfil se muestra un solo aviso con "Reintentar" en lugar de las secciones, porque casi todas lo necesitan. "Cerrar sesión" sigue disponible siempre.

### 6. Tests

- **Funciones puras:** `day-hours` (ida y vuelta, bloques que se tocan, tres bloques, medianoche y cada error) y `service-schema`.
- **Componentes:** los escenarios de los specs, simulando los `*.api.ts`.
- **Base de datos:** un caso en `clients_and_hours.test.sql` para un bloque que termina a las `24:00`.
- **En el navegador:** una cuenta nueva, sin servicios ni horario, configurada desde cero.

### 7. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **El horario se edita por día en un panel**, con "Aplicar también a". El plan ponía un interruptor por día en la misma pantalla.
2. **No se aceptan servicios con el mismo nombre**, para que la voz no los confunda. El plan no lo decía.
3. **Precio máximo de $9.999.999** en el formulario, para atajar un cero de más.
4. **La vista previa de la confirmación queda para la fase 7**, como dice el plan de fases. El documento de pantallas la ponía aquí.

## Risks / Trade-offs

- [Cerrar un día que ya tiene citas no avisa] → Las citas no cambian y siguen a la vista en la agenda de ese día.
- [Dos dispositivos que guardan el horario en el mismo instante] → Gana el último. Lo usa una sola persona.
- [Desactivar todos los servicios deja la app sin qué agendar] → El formulario ya dice "No tienes servicios activos".
