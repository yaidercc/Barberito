## ADDED Requirements

### Requirement: Nota de la confirmación desde Ajustes
El barbero SHALL poder cambiar la nota que verán sus clientes en la confirmación. Es opcional y tiene hasta 200 caracteres. Mientras la edita, SHALL ver una vista previa del texto con una cita de ejemplo. Ajustes MUST NOT pedir la dirección, porque la confirmación no la incluye.

#### Scenario: Cambiar la nota
- **WHEN** escribe una nota y guarda
- **THEN** Ajustes la muestra y sigue ahí al volver a abrir la app

#### Scenario: Dejar vacía
- **WHEN** borra la nota y guarda
- **THEN** queda vacía y Ajustes indica que no hay nota

#### Scenario: Vista previa
- **WHEN** cambia la nota sin guardar
- **THEN** la vista previa muestra la nota nueva y la guardada no cambia

#### Scenario: Vista previa sin datos reales
- **WHEN** ve la vista previa
- **THEN** el cliente, la hora y el servicio son un ejemplo, identificado como tal, y no una cita real

#### Scenario: Dirección ya guardada
- **WHEN** el barbero tenía una dirección guardada y cambia la nota
- **THEN** la dirección no aparece en Ajustes y su valor en la base de datos no cambia

## REMOVED Requirements

### Requirement: Datos de la confirmación desde Ajustes
**Reason**: La confirmación ya no incluye la dirección, así que Ajustes no debe pedirla.
**Migration**: La nota se edita según "Nota de la confirmación desde Ajustes". Las direcciones guardadas se conservan en la base de datos.
