## ADDED Requirements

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
