## MODIFIED Requirements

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

## ADDED Requirements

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
