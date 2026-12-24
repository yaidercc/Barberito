# horario Specification

## Purpose

Define cuándo trabaja el barbero: su horario semanal por bloques y los ratos puntuales que bloquea.

## Requirements

### Requirement: Horario semanal por bloques
El sistema SHALL guardar el horario como bloques por día de la semana, del lunes (1) al domingo (7). Un día puede tener varios bloques; uno sin bloques está cerrado. Cada bloque MUST empezar antes de terminar y no cruzarse con otro bloque del mismo barbero en el mismo día.

#### Scenario: Día con almuerzo
- **WHEN** el lunes tiene los bloques 10:00–12:30 y 13:30–19:00
- **THEN** ambos quedan guardados y el espacio entre ellos no es horario laboral

#### Scenario: Bloques que se tocan
- **WHEN** un día tiene los bloques 10:00–12:00 y 12:00–14:00
- **THEN** ambos se aceptan, porque tocarse no es cruzarse

#### Scenario: Bloques que se cruzan
- **WHEN** se intenta guardar 12:00–14:00 en un día que ya tiene 10:00–12:30
- **THEN** el bloque se rechaza

#### Scenario: Bloque al revés
- **WHEN** se intenta guardar un bloque que empieza a las 14:00 y termina a las 10:00
- **THEN** el bloque se rechaza

#### Scenario: Día inexistente
- **WHEN** se intenta guardar un bloque para el día 0 o el día 8
- **THEN** el bloque se rechaza

### Requirement: Bloqueos de tiempo
El barbero SHALL poder crear, cambiar y borrar bloqueos con inicio, fin y un motivo opcional de hasta 200 caracteres. El inicio MUST ser anterior al fin.

#### Scenario: Bloquear la tarde
- **WHEN** el barbero bloquea hoy de 4:00 p. m. a 7:00 p. m. con motivo "Cita médica"
- **THEN** el bloqueo queda guardado

#### Scenario: Bloqueo sobre una cita
- **WHEN** el barbero crea un bloqueo en un rango donde ya tiene una cita
- **THEN** el bloqueo se guarda y la cita no se cancela

#### Scenario: Bloqueo al revés
- **WHEN** el barbero intenta crear un bloqueo que termina antes de empezar
- **THEN** el bloqueo se rechaza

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

### Requirement: Bloquear tiempo desde la app
El barbero SHALL poder bloquear un rato o varios días desde el Calendario, con inicio, fin y motivo opcional, y quitar un bloqueo tocándolo. Si hay citas `BOOKED` dentro del bloqueo, MUST ver cuáles son.

#### Scenario: Bloquear una tarde
- **WHEN** bloquea hoy de 4:00 a 7:00 p. m.
- **THEN** la agenda muestra ese rato como bloqueado y ya no como libre

#### Scenario: Bloqueo con citas dentro
- **WHEN** guarda un bloqueo donde tiene dos citas agendadas
- **THEN** el bloqueo se guarda y ve esas dos citas con cliente y hora, con el aviso de que no se cancelaron

#### Scenario: Fin antes del inicio
- **WHEN** escribe un fin igual o anterior al inicio
- **THEN** ve el error junto al campo y no se guarda nada

#### Scenario: Quitar un bloqueo
- **WHEN** toca un bloqueo y escoge "Quitar bloqueo"
- **THEN** ese rato vuelve a estar libre, y puede deshacerlo desde el aviso
