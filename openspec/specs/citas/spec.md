# citas Specification

## Purpose

Define qué guarda una cita, cómo se agenda, se mueve y cambia de estado, y la garantía de que un barbero nunca tenga dos citas activas a la misma hora.

## Requirements

### Requirement: Datos de una cita
Cada cita SHALL tener cliente, servicio, inicio, fin, precio, estado y origen, y puede tener notas de hasta 300 caracteres. El inicio MUST ser anterior al fin y el precio no puede ser negativo. Una cita nueva queda `BOOKED` si no se indica otro estado.

#### Scenario: Cita al revés
- **WHEN** se intenta guardar una cita que termina antes de empezar
- **THEN** la cita se rechaza

#### Scenario: Estados y orígenes válidos
- **WHEN** se guarda una cita
- **THEN** su estado es `BOOKED`, `DONE`, `NO_SHOW` o `CANCELLED`, y su origen es `PANEL`, `VOICE`, `LINK` o `WHATSAPP`

### Requirement: Citas sin cruces
El sistema MUST rechazar una cita que se cruce con otra del mismo barbero cuando ambas estén en `BOOKED` o `DONE`, incluso si se guardan al mismo tiempo. Las citas `CANCELLED` y `NO_SHOW` no ocupan horario.

#### Scenario: Dos citas a la misma hora
- **WHEN** existe una cita de 3:00 a 3:30 p. m. y se intenta guardar otra de 3:15 a 3:45 p. m.
- **THEN** la segunda se rechaza

#### Scenario: Citas seguidas
- **WHEN** una cita termina a las 3:30 p. m. y otra empieza a las 3:30 p. m.
- **THEN** ambas se aceptan

#### Scenario: Hueco liberado
- **WHEN** la cita de 3:00 p. m. está en `CANCELLED` o `NO_SHOW` y se guarda otra a esa hora
- **THEN** la nueva cita se acepta

#### Scenario: Reactivar sobre un hueco ocupado
- **WHEN** una cita cancelada vuelve a `BOOKED` y su hora ya la ocupa otra cita activa
- **THEN** el cambio se rechaza

#### Scenario: Dos barberos a la misma hora
- **WHEN** dos barberos distintos tienen una cita a la misma hora
- **THEN** ambas se aceptan

### Requirement: Cita coherente con su barbero
El cliente y el servicio de una cita MUST pertenecer al mismo barbero que la cita.

#### Scenario: Cliente de otro barbero
- **WHEN** se intenta guardar una cita del barbero A con un cliente o un servicio del barbero B
- **THEN** la cita se rechaza

### Requirement: Historial protegido
El sistema MUST impedir que se borre un cliente o un servicio que tenga citas.

#### Scenario: Borrar un cliente con citas
- **WHEN** se intenta borrar un cliente que tiene al menos una cita
- **THEN** el borrado se rechaza y la cita se conserva

### Requirement: Agendar una cita
El barbero SHALL poder agendar una cita con un servicio, una hora de inicio, un cliente y notas opcionales. El sistema MUST calcular la hora final con la duración del servicio y copiar su precio; quien agenda no puede indicar ninguno de los dos. La cita queda `BOOKED`, con origen `PANEL` o `VOICE`, y la hora de inicio se guarda sin segundos.

#### Scenario: Agendar en un hueco libre
- **WHEN** el barbero agenda "Corte + barba" (45 minutos, $35.000) a las 4:00 p. m.
- **THEN** la cita queda `BOOKED` de 4:00 a 4:45 p. m. por $35.000

#### Scenario: Agendar por voz
- **WHEN** la cita se agenda con origen `VOICE`
- **THEN** queda guardada con ese origen

#### Scenario: Origen reservado
- **WHEN** se intenta agendar con origen `LINK` o `WHATSAPP`
- **THEN** se rechaza con `VALIDATION_ERROR`

#### Scenario: Servicio desactivado
- **WHEN** el servicio está desactivado, no existe o es de otro barbero
- **THEN** se rechaza con `SERVICE_INACTIVE`

#### Scenario: Notas muy largas
- **WHEN** las notas pasan de 300 caracteres
- **THEN** se rechaza con `VALIDATION_ERROR`

### Requirement: Motivos de rechazo de un horario
Al agendar o mover una cita, el sistema MUST revisar el horario en este orden y rechazar con el primer motivo que encuentre:

1. `IN_THE_PAST`: empieza hace más de 5 minutos.
2. `OUTSIDE_WORKING_HOURS`: no cabe completa en el horario laboral.
3. `TIME_OFF_CONFLICT`: se cruza con un bloqueo.
4. `SLOT_TAKEN`: se cruza con una cita `BOOKED` o `DONE`.

Cada rechazo SHALL incluir un mensaje en español que se le pueda mostrar al barbero. Un rechazo MUST NOT dejar cambios a medias.

#### Scenario: Hora pasada
- **WHEN** el barbero agenda una cita que empezó hace 10 minutos
- **THEN** se rechaza con `IN_THE_PAST`

#### Scenario: Cliente que acaba de llegar
- **WHEN** el barbero agenda una cita que empezó hace 3 minutos, en un hueco libre
- **THEN** la cita queda agendada

#### Scenario: Cita que se mete en el almuerzo
- **WHEN** el horario de la mañana termina a las 12:30 y el barbero agenda 45 minutos a las 12:00
- **THEN** se rechaza con `OUTSIDE_WORKING_HOURS`

#### Scenario: Hora bloqueada
- **WHEN** el barbero agenda dentro de un bloqueo
- **THEN** se rechaza con `TIME_OFF_CONFLICT`

#### Scenario: Hora ocupada
- **WHEN** el barbero agenda a una hora que se cruza con otra cita
- **THEN** se rechaza con `SLOT_TAKEN` y el mensaje "Ese horario ya no está disponible"

#### Scenario: Dos solicitudes al mismo tiempo
- **WHEN** llegan a la vez dos solicitudes para el mismo hueco
- **THEN** una queda agendada y la otra se rechaza con `SLOT_TAKEN`

#### Scenario: Rechazo sin rastro
- **WHEN** se rechaza una cita que traía un cliente nuevo
- **THEN** no queda ni la cita ni el cliente

### Requirement: Agendar fuera de horario con permiso
El sistema SHALL aceptar una cita fuera del horario laboral si el barbero lo permite de forma explícita. Ese permiso MUST NOT saltarse los bloqueos, las citas existentes ni las horas pasadas.

#### Scenario: Cita nocturna permitida
- **WHEN** el barbero agenda a las 8:00 p. m. y permite agendar fuera de horario
- **THEN** la cita queda agendada

#### Scenario: Fuera de horario y ocupado
- **WHEN** el barbero permite agendar fuera de horario y ya tiene una cita a esa hora
- **THEN** se rechaza con `SLOT_TAKEN`

### Requirement: Mover una cita
El barbero SHALL poder cambiar la hora, el servicio o las notas de una cita `BOOKED`. La cita MUST NOT chocar consigo misma.

#### Scenario: Cambiar la hora
- **WHEN** el barbero mueve una cita a un hueco libre
- **THEN** cambia la hora de inicio y la final, y conserva su duración y su precio, aunque el servicio haya cambiado después de agendarla

#### Scenario: Correr la cita unos minutos
- **WHEN** el barbero mueve una cita de 30 minutos de 4:00 a 4:15 p. m. y no hay otra que choque
- **THEN** la cita se mueve

#### Scenario: Cambiar el servicio
- **WHEN** el barbero cambia el servicio de la cita
- **THEN** la hora final y el precio se toman del nuevo servicio, que debe estar activo

#### Scenario: Cambiar el servicio con el cliente en la silla
- **WHEN** la cita empezó hace 20 minutos y el barbero cambia solo el servicio
- **THEN** no se rechaza por estar en el pasado, y sí si la nueva duración choca con otra cita, un bloqueo o el horario

#### Scenario: Cambiar solo las notas
- **WHEN** el barbero cambia solo las notas
- **THEN** no se revisa el horario; si no indica notas se conservan, y si las manda vacías se borran

#### Scenario: Mover a una hora no disponible
- **WHEN** el barbero mueve la cita a una hora pasada, fuera de horario sin permiso, bloqueada u ocupada
- **THEN** se rechaza con el mismo código que al agendar y la cita queda como estaba

#### Scenario: Cita que ya no está agendada
- **WHEN** la cita está `DONE`, `NO_SHOW` o `CANCELLED`
- **THEN** se rechaza con `INVALID_STATUS_TRANSITION`

### Requirement: Cambiar el estado de una cita
El sistema SHALL permitir solo estos cambios y rechazar cualquier otro con `INVALID_STATUS_TRANSITION`:

- de `BOOKED` a `DONE`, `NO_SHOW` o `CANCELLED`;
- de `DONE`, `NO_SHOW` o `CANCELLED` a `BOOKED`, para deshacer.

#### Scenario: Marcar como hecha
- **WHEN** el barbero marca una cita `BOOKED` como `DONE`
- **THEN** la cita queda `DONE`, con la misma hora y precio

#### Scenario: Cambio no permitido
- **WHEN** el barbero intenta pasar una cita de `DONE` a `CANCELLED`, o al estado que ya tiene
- **THEN** se rechaza con `INVALID_STATUS_TRANSITION`

#### Scenario: Deshacer con el hueco libre
- **WHEN** el barbero deshace una cita `CANCELLED` o `NO_SHOW` y nadie ocupó su hora
- **THEN** la cita vuelve a `BOOKED`, aunque su hora ya haya pasado

#### Scenario: Deshacer con el hueco ocupado
- **WHEN** el barbero deshace una cita `CANCELLED` o `NO_SHOW` y otra ya ocupó su hora
- **THEN** se rechaza con `SLOT_TAKEN`

### Requirement: Operaciones solo sobre citas propias
El sistema MUST rechazar con `NOT_FOUND` mover o cambiar de estado una cita que no existe o es de otro barbero.

#### Scenario: Cita de otro barbero
- **WHEN** el barbero A intenta mover o cambiar el estado de una cita del barbero B
- **THEN** se rechaza con `NOT_FOUND` y la cita de B queda igual

### Requirement: Formulario para agendar
El barbero SHALL poder agendar desde Hoy o el Calendario escogiendo cliente, servicio activo, fecha, hora y notas opcionales. El formulario MUST ofrecer solo las horas en las que cabe el servicio, y también permitir escribir otra hora.

#### Scenario: Agendar
- **WHEN** escoge cliente, servicio y hora, y guarda
- **THEN** ve "Cita agendada" con el cliente, el día y la hora, y la cita aparece en la agenda

#### Scenario: Copiar la confirmación al terminar
- **WHEN** en "Cita agendada" toca "Copiar confirmación"
- **THEN** el texto de esa cita queda copiado y ve "Copiado"

#### Scenario: Cambiar el servicio o la fecha
- **WHEN** ya escogió una hora y cambia a un servicio o una fecha en que esa hora no cabe
- **THEN** la hora deja de estar escogida y ve las horas disponibles

#### Scenario: Sin horas disponibles
- **WHEN** el servicio no cabe en ningún hueco de ese día
- **THEN** ve "No hay horas libres este día" y puede cambiar la fecha o escribir otra hora

#### Scenario: Fuera de horario
- **WHEN** guarda una hora fuera de su horario laboral
- **THEN** ve la pregunta "¿Agendar igual fuera de horario?" y la cita solo se guarda si acepta

#### Scenario: La hora se ocupó
- **WHEN** guarda y otra cita ocupó esa hora mientras tanto
- **THEN** ve "Ese horario ya no está disponible", las horas se actualizan y conserva lo que había escrito

#### Scenario: Datos sin llenar
- **WHEN** guarda sin cliente, servicio u hora
- **THEN** ve qué falta y no se envía nada

#### Scenario: Doble toque
- **WHEN** toca guardar dos veces seguidas
- **THEN** se crea una sola cita

#### Scenario: Sin servicios
- **WHEN** no tiene servicios activos
- **THEN** ve "No tienes servicios activos" en vez de una lista vacía

### Requirement: Detalle y acciones de una cita
Al tocar una cita, el barbero SHALL ver cliente, teléfono, servicio, fecha, hora, precio y notas. Una cita `BOOKED` se puede marcar como hecha o no asistió, mover o cancelar, y se puede copiar su confirmación. Una cita `DONE` se puede devolver a agendada.

#### Scenario: Marcar como hecha desde la lista
- **WHEN** toca el botón ✓ de una cita `BOOKED` en la línea de tiempo
- **THEN** queda `DONE` sin abrir el detalle

#### Scenario: Mover una cita
- **WHEN** escoge "Mover"
- **THEN** ve el formulario con el cliente fijo y los datos actuales, y las horas ofrecidas incluyen la que ya ocupa

#### Scenario: Una acción falla
- **WHEN** no se puede cambiar el estado
- **THEN** ve el motivo en español y la cita se muestra con su estado real

#### Scenario: Copiar la confirmación desde el detalle
- **WHEN** toca "Copiar confirmación" en una cita `BOOKED`
- **THEN** el texto de esa cita queda copiado y ve "Copiado"

#### Scenario: Cita ya hecha
- **WHEN** abre el detalle de una cita `DONE`
- **THEN** no ve "Copiar confirmación"

### Requirement: Deshacer un cambio de estado
Después de marcar una cita como hecha, no asistió o cancelada, el barbero SHALL ver un aviso con el botón "Deshacer" durante al menos 6 segundos.

#### Scenario: Deshacer
- **WHEN** cancela una cita y toca "Deshacer"
- **THEN** la cita vuelve a estar `BOOKED` en su hora

#### Scenario: El hueco ya se ocupó
- **WHEN** toca "Deshacer" y otra cita ya ocupa esa hora
- **THEN** ve "Ese horario ya no está disponible"

#### Scenario: Lector de pantalla
- **WHEN** aparece el aviso
- **THEN** un lector de pantalla lo anuncia sin mover el foco
