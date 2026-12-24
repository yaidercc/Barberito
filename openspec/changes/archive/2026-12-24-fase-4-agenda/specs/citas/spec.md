## ADDED Requirements

### Requirement: Formulario para agendar
El barbero SHALL poder agendar desde Hoy o el Calendario escogiendo cliente, servicio activo, fecha, hora y notas opcionales. El formulario MUST ofrecer solo las horas en las que cabe el servicio, y también permitir escribir otra hora.

#### Scenario: Agendar
- **WHEN** escoge cliente, servicio y hora, y guarda
- **THEN** ve "Cita agendada" con el cliente, el día y la hora, y la cita aparece en la agenda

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
Al tocar una cita, el barbero SHALL ver cliente, teléfono, servicio, fecha, hora, precio y notas. Una cita `BOOKED` se puede marcar como hecha o no asistió, mover o cancelar. Una cita `DONE` se puede devolver a agendada.

#### Scenario: Marcar como hecha desde la lista
- **WHEN** toca el botón ✓ de una cita `BOOKED` en la línea de tiempo
- **THEN** queda `DONE` sin abrir el detalle

#### Scenario: Mover una cita
- **WHEN** escoge "Mover"
- **THEN** ve el formulario con el cliente fijo y los datos actuales, y las horas ofrecidas incluyen la que ya ocupa

#### Scenario: Una acción falla
- **WHEN** no se puede cambiar el estado
- **THEN** ve el motivo en español y la cita se muestra con su estado real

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
