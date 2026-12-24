# disponibilidad Specification

## Purpose

Calcula a qué horas cabe un servicio en un día, para que el formulario y la voz ofrezcan solo horas que se pueden agendar.

## Requirements

### Requirement: Horas libres para un servicio
El sistema SHALL devolver, en orden, las horas de un día en las que el servicio cabe completo dentro del horario laboral. Las horas candidatas empiezan al inicio de cada bloque y avanzan según el intervalo de agenda del barbero. El día y las horas se interpretan en la zona horaria del barbero.

Los escenarios usan un lunes con horario 10:00–12:30 y 13:30–19:00 e intervalo de 15 minutos, salvo que digan otra cosa.

#### Scenario: Día sin citas
- **WHEN** se piden horas para un servicio de 30 minutos
- **THEN** la primera es 10:00, la última de la mañana es 12:00, la primera de la tarde es 13:30 y la última es 18:30

#### Scenario: Servicio más largo
- **WHEN** se piden horas para un servicio de 45 minutos
- **THEN** la última de la mañana es 11:45, porque a las 12:00 no alcanza a terminar antes del almuerzo

#### Scenario: Día cerrado
- **WHEN** se piden horas para un domingo sin horario
- **THEN** no hay ninguna

#### Scenario: Intervalo de 30 minutos
- **WHEN** el intervalo de agenda es de 30 minutos
- **THEN** las horas ofrecidas son 10:00, 10:30, 11:00 y así, y en la tarde 13:30, 14:00 y así

#### Scenario: Bloques seguidos
- **WHEN** el horario es 10:00–12:00 y 12:00–14:00, y se piden horas para 30 minutos
- **THEN** 11:45 aparece, porque el barbero trabaja sin pausa entre los dos bloques

### Requirement: Horas ocupadas excluidas
El sistema MUST excluir las horas que se crucen con una cita `BOOKED` o `DONE`, o con un bloqueo de tiempo. Tocar el borde no es cruzarse.

#### Scenario: Cita en la mañana
- **WHEN** hay una cita `BOOKED` de 11:00 a 11:30 y se piden horas para 30 minutos
- **THEN** no aparecen 10:45, 11:00 ni 11:15, y sí 10:30 y 11:30

#### Scenario: Cita cancelada
- **WHEN** la cita de 11:00 está `CANCELLED`
- **THEN** 11:00 aparece

#### Scenario: Horas para mover una cita
- **WHEN** se piden horas para mover la cita de 11:00 a 11:30
- **THEN** 10:45, 11:00 y 11:15 aparecen, porque la cita no choca consigo misma

#### Scenario: Bloqueo parcial
- **WHEN** hay un bloqueo de 15:00 a 17:00 y se piden horas para 30 minutos
- **THEN** aparecen 14:30 y 17:00, y ninguna entre 14:45 y 16:45

#### Scenario: Bloqueo de todo el día
- **WHEN** un bloqueo cubre el día completo
- **THEN** no hay ninguna hora

#### Scenario: Cita fuera de horario
- **WHEN** hay una cita de 20:00 a 20:30
- **THEN** las horas ofrecidas no cambian

### Requirement: Sin horas pasadas
El sistema MUST excluir las horas anteriores al momento actual. No hay límite de días hacia adelante.

#### Scenario: Consulta a mitad del día
- **WHEN** son las 14:07 y se piden horas para hoy
- **THEN** la primera es 14:15

#### Scenario: Día pasado
- **WHEN** se piden horas para ayer
- **THEN** no hay ninguna

### Requirement: Solo servicios activos propios
El sistema MUST rechazar con `SERVICE_INACTIVE` la consulta de horas para un servicio desactivado, inexistente o de otro barbero. La única excepción es mover una cita propia sin cambiarle el servicio.

#### Scenario: Servicio desactivado
- **WHEN** se piden horas para un servicio desactivado o de otro barbero
- **THEN** se rechaza con `SERVICE_INACTIVE`

#### Scenario: Mover una cita de un servicio desactivado
- **WHEN** se piden horas para mover una cita propia cuyo servicio se desactivó después de agendarla
- **THEN** se reciben las horas libres

#### Scenario: Cambiar a un servicio desactivado
- **WHEN** se piden horas para mover una cita y pasarla a otro servicio que está desactivado
- **THEN** se rechaza con `SERVICE_INACTIVE`

### Requirement: Duración al mover una cita
Al pedir horas para mover una cita sin cambiarle el servicio, el sistema MUST usar la duración de la cita y no la actual del servicio, porque es la que conserva al moverse.

#### Scenario: El servicio ahora dura más
- **WHEN** una cita se agendó de 30 minutos, el servicio pasó a durar 60 y se piden horas para moverla
- **THEN** se ofrecen las horas en las que caben 30 minutos

#### Scenario: Se cambia el servicio
- **WHEN** se piden horas para mover la cita y pasarla a un servicio de 45 minutos
- **THEN** se ofrecen las horas en las que caben 45 minutos

#### Scenario: Cita de otro barbero
- **WHEN** se indica una cita que es de otro barbero
- **THEN** no cambia nada: se usa la duración del servicio y se exige que esté activo
