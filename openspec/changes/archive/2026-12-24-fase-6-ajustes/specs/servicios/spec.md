## ADDED Requirements

### Requirement: Administrar servicios desde Ajustes
El barbero SHALL poder ver, agregar y editar sus servicios en Ajustes. La lista muestra color, nombre, duración y precio, con los desactivados aparte. El formulario MUST pedir nombre y precio, proponer 30 minutos y color rojo, y aceptar precios de $0 a $9.999.999. Cada color se identifica también por su nombre.

#### Scenario: Primer servicio
- **WHEN** no tiene servicios y abre Ajustes
- **THEN** ve que todavía no tiene servicios y el botón para agregar uno

#### Scenario: Agregar un servicio
- **WHEN** agrega "Cejas" de 10 minutos a $8.000 y guarda
- **THEN** aparece en la lista y ya se puede escoger al agendar, sin recargar la app

#### Scenario: Editar un servicio
- **WHEN** cambia el precio de "Corte" a $30.000 y guarda
- **THEN** la lista y el formulario para agendar muestran $30.000

#### Scenario: Precio con puntos
- **WHEN** escribe el precio como "25000" o "25.000"
- **THEN** en ambos casos se guarda $25.000

#### Scenario: Datos inválidos
- **WHEN** guarda sin nombre, sin precio o con una duración de 32 minutos
- **THEN** ve junto a cada campo qué debe corregir y no se guarda nada

#### Scenario: Nombre repetido
- **WHEN** ya tiene "Corte", activo o desactivado, y guarda otro servicio llamado "corte"
- **THEN** ve "Ya tienes un servicio con ese nombre" y no se guarda, para que la voz no los confunda

#### Scenario: Falla al guardar
- **WHEN** guarda sin conexión
- **THEN** ve el motivo y el formulario conserva lo escrito

### Requirement: Desactivar y activar desde Ajustes
El barbero SHALL poder desactivar un servicio, deshacerlo desde el aviso y volver a activarlo cuando quiera.

#### Scenario: Desactivar
- **WHEN** desactiva "Barba"
- **THEN** pasa a los desactivados y ya no se ofrece al agendar

#### Scenario: Deshacer
- **WHEN** desactiva "Barba" y toca "Deshacer" en el aviso
- **THEN** "Barba" vuelve a estar activo

#### Scenario: Volver a activar
- **WHEN** abre un servicio desactivado y toca "Activar"
- **THEN** vuelve a la lista principal y se puede agendar

#### Scenario: Cambios sin guardar
- **WHEN** cambia un dato del servicio y todavía no lo guarda
- **THEN** no se ofrece desactivarlo ni activarlo, para no perder lo escrito
