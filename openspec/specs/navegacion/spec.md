# navegacion Specification

## Purpose

Define qué pantallas tiene la app, quién puede verlas y cómo se mueve el barbero entre ellas.

## Requirements

### Requirement: Panel solo con sesión
El sistema MUST mostrar las pantallas del panel solo a quien tenga una sesión activa. Sin sesión, SHALL llevar al inicio de sesión y, después de entrar, a la pantalla que se había pedido.

#### Scenario: Abrir la app sin sesión
- **WHEN** alguien sin sesión abre `/` o una pantalla del panel
- **THEN** ve el inicio de sesión y ningún dato del barbero

#### Scenario: Volver a la pantalla pedida
- **WHEN** alguien sin sesión abre `/app/calendario?vista=semana` y luego entra
- **THEN** llega a `/app/calendario?vista=semana`

#### Scenario: Abrir la app con sesión
- **WHEN** el barbero con sesión abre `/`, `/app` o `/login`
- **THEN** llega a `/app/hoy`

#### Scenario: Comprobando la sesión
- **WHEN** la app todavía no sabe si hay sesión
- **THEN** muestra un indicador de carga, y no el inicio de sesión

### Requirement: Barra de navegación
El panel SHALL mostrar una barra fija abajo con Hoy, Calendario, Ganancias y Ajustes, en ese orden, cada una con ícono y nombre. La pantalla actual MUST distinguirse a la vista y para un lector de pantalla.

#### Scenario: Cambiar de pantalla
- **WHEN** el barbero toca "Ajustes" en la barra
- **THEN** ve la pantalla Ajustes en `/app/ajustes` y esa opción queda marcada como actual

#### Scenario: Botón atrás
- **WHEN** el barbero pasa de Hoy a Calendario y usa el botón atrás del celular
- **THEN** vuelve a Hoy

#### Scenario: Contenido largo
- **WHEN** el contenido de una pantalla es más alto que el celular
- **THEN** la barra sigue visible y no tapa el final del contenido

### Requirement: Pantalla de hoy
La pantalla Hoy SHALL mostrar la fecha actual en la zona horaria del barbero.

#### Scenario: Fecha del día
- **WHEN** el barbero abre Hoy el 24 de diciembre de 2026
- **THEN** ve "Jueves, 24 de diciembre"

#### Scenario: Celular en otra zona horaria
- **WHEN** en Bogotá son las 8:00 p. m. del 24 y el celular está en una zona donde ya es 25
- **THEN** la fecha que se muestra es la del 24

### Requirement: Datos que cargan o fallan
Una pantalla que necesita datos SHALL mostrar que está cargando y, si la carga falla, el motivo y un botón para reintentar.

#### Scenario: Falla la carga
- **WHEN** no se puede cargar el perfil del barbero
- **THEN** la pantalla muestra el motivo en español y el botón "Reintentar", y la barra sigue funcionando

#### Scenario: Reintentar
- **WHEN** el barbero toca "Reintentar" y la carga funciona
- **THEN** ve el contenido de la pantalla

### Requirement: Direcciones y fallos inesperados
La app MUST NOT dejar la pantalla en blanco ante una dirección inexistente o un fallo inesperado.

#### Scenario: Dirección inexistente
- **WHEN** alguien abre `/registro` u otra dirección que no existe
- **THEN** ve "No encontramos esta página" y un enlace para ir al inicio

#### Scenario: Fallo inesperado
- **WHEN** una pantalla falla al mostrarse
- **THEN** ve "Algo salió mal" y un botón para recargar
