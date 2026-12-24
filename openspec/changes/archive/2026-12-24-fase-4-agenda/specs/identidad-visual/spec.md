## MODIFIED Requirements

### Requirement: Controles fáciles de tocar y de leer
Los botones, enlaces de navegación y campos SHALL medir al menos 48 px de alto y poder usarse con teclado, con el foco visible. En la vista de semana, el alto de cada bloque representa su duración, así que puede ser menor si la misma acción está en la vista de día con un control de 48 px. El texto MUST tener un contraste mínimo de 4,5 a 1 con su fondo; en títulos y números grandes basta 3 a 1. Un botón que solo tiene ícono MUST tener nombre para lectores de pantalla.

#### Scenario: Tocar un botón
- **WHEN** se mide un botón, un campo o una opción de la barra
- **THEN** su zona táctil tiene al menos 48 px de alto

#### Scenario: Cita corta en la semana
- **WHEN** se mide una cita de 20 minutos en la vista de semana
- **THEN** tiene al menos 24 px de alto, y en la vista de día la misma cita tiene al menos 48 px

#### Scenario: Botón principal
- **WHEN** se mide el contraste del texto de un botón rojo
- **THEN** es de al menos 4,5 a 1

#### Scenario: Error en un campo
- **WHEN** un campo tiene un error
- **THEN** el mensaje aparece junto al campo y un lector de pantalla lo asocia con él

## ADDED Requirements

### Requirement: Formatos de hora, duración y plata
Las horas SHALL mostrarse en formato de 12 horas y en la zona del barbero, las duraciones en horas y minutos, y la plata en pesos sin decimales.

#### Scenario: Hora
- **WHEN** se muestra una cita de las 16:00
- **THEN** se lee "4:00 p. m."

#### Scenario: Duración
- **WHEN** se muestran 90, 60 y 45 minutos
- **THEN** se lee "1 h 30 min", "1 h" y "45 min"

#### Scenario: Plata
- **WHEN** se muestran 25000 y 1250000 pesos
- **THEN** se lee "$25.000" y "$1.250.000"

#### Scenario: Fecha corta
- **WHEN** se muestra el 18 de noviembre de 2026 dentro de un texto
- **THEN** se lee "mié 18 nov"

### Requirement: Paneles sobre la pantalla
Los formularios y detalles que se abren sobre la pantalla SHALL poder cerrarse con un botón visible, con Esc y tocando afuera. Mientras están abiertos, el foco MUST quedarse dentro, y al cerrarlos vuelve a donde estaba.

#### Scenario: Cerrar con el teclado
- **WHEN** el barbero abre un panel y presiona Esc
- **THEN** el panel se cierra y el foco vuelve al botón que lo abrió

#### Scenario: No perder lo escrito
- **WHEN** ya escribió algo en un formulario y toca afuera por error
- **THEN** el formulario sigue abierto
