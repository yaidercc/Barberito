## MODIFIED Requirements

### Requirement: Tipografía de la marca
Los títulos SHALL mostrarse en Bebas Neue y el resto del texto en Inter. Si las fuentes no cargan, el texto MUST seguir siendo legible con una fuente del sistema.

#### Scenario: Título de la página inicial
- **WHEN** la página inicial termina de cargar con conexión
- **THEN** el título "El barberito" se muestra en Bebas Neue

#### Scenario: Las fuentes no cargan
- **WHEN** las fuentes externas no están disponibles
- **THEN** los textos se muestran con una fuente del sistema

## ADDED Requirements

### Requirement: Nombre de la app
La app SHALL llamarse "El barberito" en todos los lugares donde muestra su propio nombre: la pestaña del navegador, el inicio de sesión y el celular donde se instala. El nombre de la app MUST NOT aparecer en la confirmación para el cliente, que lleva el de la barbería.

#### Scenario: Pestaña del navegador
- **WHEN** alguien abre la app en el navegador
- **THEN** la pestaña dice "El barberito"

#### Scenario: Inicio de sesión
- **WHEN** alguien ve el inicio de sesión
- **THEN** el título dice "El barberito"

#### Scenario: Confirmación de una cita
- **WHEN** el barbero copia la confirmación de una cita
- **THEN** el texto nombra la barbería, y no la app
