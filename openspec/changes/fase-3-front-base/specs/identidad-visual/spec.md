## ADDED Requirements

### Requirement: Controles fáciles de tocar y de leer
Los botones, enlaces de navegación y campos SHALL medir al menos 48 px de alto y poder usarse con teclado, con el foco visible. El texto MUST tener un contraste mínimo de 4,5 a 1 con su fondo; en títulos y números grandes basta 3 a 1. Un botón que solo tiene ícono MUST tener nombre para lectores de pantalla.

#### Scenario: Tocar un botón
- **WHEN** se mide un botón, un campo o una opción de la barra
- **THEN** su zona táctil tiene al menos 48 px de alto

#### Scenario: Botón principal
- **WHEN** se mide el contraste del texto de un botón rojo
- **THEN** es de al menos 4,5 a 1

#### Scenario: Error en un campo
- **WHEN** un campo tiene un error
- **THEN** el mensaje aparece junto al campo y un lector de pantalla lo asocia con él

### Requirement: Fechas en español
Las fechas SHALL mostrarse en español y en la zona horaria del barbero, con la primera letra en mayúscula cuando van solas como encabezado.

#### Scenario: Fecha larga
- **WHEN** se muestra el 22 de diciembre de 2026 como encabezado
- **THEN** se lee "Martes, 22 de diciembre"

### Requirement: Mensajes de error en español
La app SHALL explicar cada error en español y MUST NOT mostrar textos técnicos.

#### Scenario: Regla de la agenda
- **WHEN** una operación se rechaza con un código propio, como `SLOT_TAKEN`
- **THEN** se muestra el mensaje en español que envía la base de datos

#### Scenario: Cruce detectado al guardar
- **WHEN** la base de datos rechaza una cita por cruzarse con otra, sin un código propio
- **THEN** se muestra "Ese horario ya no está disponible"

#### Scenario: Sin permiso
- **WHEN** la base de datos rechaza una operación por falta de permiso
- **THEN** se muestra "No tienes permiso"

#### Scenario: Sin conexión
- **WHEN** no se puede llegar al servidor
- **THEN** se muestra "Sin conexión. Revisa tu internet e intenta de nuevo"

#### Scenario: Error desconocido
- **WHEN** ocurre un error que la app no reconoce
- **THEN** se muestra "Algo salió mal, intenta de nuevo"
