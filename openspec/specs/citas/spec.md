# citas Specification

## Purpose

Define qué guarda una cita, qué estados ocupan horario y la garantía de que un barbero nunca tenga dos citas activas a la misma hora.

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
