## ADDED Requirements

### Requirement: Abrir cualquier pantalla directamente
En la versión publicada, cada dirección de la app SHALL poder abrirse y recargarse directamente, siempre con conexión segura.

#### Scenario: Recargar una pantalla
- **WHEN** el barbero recarga `/app/calendario?vista=mes`
- **THEN** ve el Calendario en la vista de mes, no un error del servidor

#### Scenario: Conexión sin cifrar
- **WHEN** alguien abre la dirección con `http://`
- **THEN** llega a la misma página con `https://`
