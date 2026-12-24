## ADDED Requirements

### Requirement: Guardar el horario semanal
El barbero SHALL poder reemplazar todo su horario semanal en una sola operación. Un día sin bloques queda cerrado. Las horas MUST ser múltiplos de 5 minutos. Si algún bloque es inválido, el sistema MUST rechazar todo con `VALIDATION_ERROR` y conservar el horario anterior.

#### Scenario: Guardar un horario nuevo
- **WHEN** el barbero guarda lunes a viernes de 9:00 a 18:00
- **THEN** su horario queda solo con esos cinco bloques

#### Scenario: Cerrar toda la semana
- **WHEN** el barbero guarda un horario sin bloques
- **THEN** todos los días quedan cerrados

#### Scenario: Bloque inválido
- **WHEN** un bloque se cruza con otro, termina antes de empezar, usa las 10:03, tiene un día inexistente o le faltan datos
- **THEN** se rechaza todo con `VALIDATION_ERROR` y el horario anterior sigue igual

#### Scenario: Citas ya agendadas
- **WHEN** el nuevo horario deja por fuera una cita ya agendada
- **THEN** el horario se guarda y la cita no cambia

#### Scenario: Horario de otro barbero
- **WHEN** el barbero A guarda su horario
- **THEN** el horario del barbero B sigue igual
