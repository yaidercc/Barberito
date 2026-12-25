## MODIFIED Requirements

### Requirement: Contenido de la línea de tiempo
Cada cita SHALL mostrar hora, cliente, servicio, precio y el color del servicio. Las `DONE` se ven atenuadas y dicen "Hecho". Cada hueco MUST decir "Libre", con su rango y duración, y permitir agendar ahí; el tiempo libre que ya pasó MUST NOT mostrarse. Cada bloqueo dice "Bloqueado" y su motivo.

#### Scenario: Agendar en un hueco
- **WHEN** el barbero toca "Agendar" en el hueco de 3:30 a 5:00 p. m.
- **THEN** se abre el formulario con ese día y, al escoger el servicio, la primera hora disponible del hueco queda marcada

#### Scenario: Hueco que ya pasó
- **WHEN** un hueco ya terminó
- **THEN** no aparece en la lista, y las citas y bloqueos de esas horas sí

#### Scenario: Hueco en curso
- **WHEN** son las 3:20 p. m. y el hueco va de 1:30 a 7:00 p. m.
- **THEN** aparece solo lo que queda: de 3:20 a 7:00 p. m. (3 h 40 min)

#### Scenario: Cita en curso o siguiente
- **WHEN** hay una cita `BOOKED` en curso, o si no, una siguiente
- **THEN** esa cita se ve resaltada

#### Scenario: No queda nada por mostrar
- **WHEN** es un día de trabajo sin citas ni bloqueos y ya pasó la hora de cerrar
- **THEN** ve "No hay citas ni horas libres", y no que ese día no trabaja

### Requirement: Agenda al día
La agenda SHALL avanzar con el reloj y actualizarse después de cada cambio y al volver a la app, sin que el barbero la recargue.

#### Scenario: Pasa el tiempo
- **WHEN** pasan los minutos con la app abierta
- **THEN** cambian "en 12 min", el inicio del hueco en curso y la línea de la hora actual

#### Scenario: Cambio de día
- **WHEN** la app queda abierta y pasa la medianoche del barbero
- **THEN** Hoy muestra el nuevo día

#### Scenario: Volver a la app
- **WHEN** el barbero vuelve a la app y la agenda cambió desde otro dispositivo
- **THEN** ve los datos nuevos
