## Purpose

Permite que el barbero tenga la app en su celular como cualquier otra: con su ícono, a pantalla completa y siempre en la última versión.

## ADDED Requirements

### Requirement: Instalar en el celular
La app SHALL poder instalarse desde el navegador en Android y en iPhone, con nombre "El barberito" e ícono propio. Instalada, MUST abrir en Hoy, a pantalla completa y sin la barra del navegador.

#### Scenario: Instalar en Android
- **WHEN** el barbero abre la app en Chrome y escoge instalarla
- **THEN** queda en su celular con el ícono y el nombre "El barberito"

#### Scenario: Instalar en iPhone
- **WHEN** la agrega a la pantalla de inicio desde Safari
- **THEN** queda con el mismo ícono y nombre

#### Scenario: Abrir la app instalada
- **WHEN** toca el ícono con la sesión iniciada
- **THEN** ve Hoy sin la barra de direcciones, y mientras carga el fondo es oscuro

#### Scenario: Ícono recortado
- **WHEN** el celular muestra los íconos en círculo
- **THEN** el dibujo se ve completo

#### Scenario: Barras del celular
- **WHEN** usa la app instalada en un celular con barra de gestos o muesca
- **THEN** ni la franja, ni los títulos, ni la barra de navegación quedan tapados

### Requirement: Abrir sin internet
Después de la primera visita, la app SHALL abrir sin internet y decir que no hay conexión. Para eso SHALL guardar solo los archivos de la app. MUST NOT guardar respuestas del servidor de datos ni de la interpretación de voz.

#### Scenario: Abrir sin conexión
- **WHEN** abre la app instalada sin internet
- **THEN** ve el aviso de que no hay conexión y el botón "Reintentar", no el error del navegador

#### Scenario: Vuelve la conexión
- **WHEN** vuelve el internet y toca "Reintentar"
- **THEN** ve su agenda

#### Scenario: Agendar sin conexión
- **WHEN** intenta guardar una cita sin internet
- **THEN** ve que no hay conexión, la cita no queda guardada y no pierde lo que escribió

#### Scenario: Datos guardados
- **WHEN** el barbero ve su agenda, agenda por voz y luego se revisa lo que la app guarda para abrir sin internet
- **THEN** solo están los archivos de la app, sin respuestas del servidor de datos ni de la interpretación de voz

### Requirement: Versión nueva
Cuando hay una versión publicada más reciente, la app SHALL avisarlo con un botón "Actualizar". MUST NOT recargarse sola.

#### Scenario: Hay una versión nueva
- **WHEN** se publica una versión y el barbero vuelve a la app
- **THEN** ve el aviso "Hay una versión nueva" con el botón "Actualizar"

#### Scenario: Actualizar
- **WHEN** toca "Actualizar"
- **THEN** la app recarga con la versión nueva y la sesión sigue iniciada

#### Scenario: Está agendando
- **WHEN** aparece una versión nueva mientras llena una cita
- **THEN** no pierde lo que escribió

#### Scenario: No actualiza en el momento
- **WHEN** no toca "Actualizar", cierra la app por completo y la abre después
- **THEN** ve la versión nueva
