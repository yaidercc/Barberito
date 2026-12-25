# servicios Specification

## Purpose

Define los servicios que ofrece el barbero, con la duración y el precio que se usan para agendar y calcular ganancias.

## Requirements

### Requirement: Datos de un servicio
El barbero SHALL poder crear y editar servicios. El sistema MUST validar:
- nombre de 2 a 80 caracteres;
- duración promedio de 5 a 480 minutos, en múltiplos de 5; si no se indica, 30 minutos;
- precio entero en pesos colombianos, de 0 en adelante;
- color entre rojo, azul, dorado, verde y morado.

#### Scenario: Crear un servicio
- **WHEN** el barbero crea "Corte" de 30 minutos a $25.000 sin escoger color
- **THEN** el servicio queda guardado, activo y con color rojo

#### Scenario: Servicio sin duración indicada
- **WHEN** el barbero crea un servicio sin indicar la duración
- **THEN** queda con 30 minutos

#### Scenario: Ajustar la duración promedio
- **WHEN** el barbero cambia la duración de "Corte" de 30 a 40 minutos
- **THEN** el servicio queda con 40 minutos

#### Scenario: Duración inválida
- **WHEN** el barbero intenta guardar una duración de 0, 32 o 485 minutos
- **THEN** el servicio se rechaza

#### Scenario: Precio negativo
- **WHEN** el barbero intenta guardar un precio negativo
- **THEN** el servicio se rechaza

### Requirement: Desactivar servicios
El barbero SHALL poder desactivar un servicio en vez de borrarlo, y las citas que lo usan MUST conservarse.

#### Scenario: Desactivar un servicio con citas
- **WHEN** el barbero desactiva un servicio que tiene citas
- **THEN** el servicio queda inactivo y sus citas siguen igual

### Requirement: Cambios que no afectan citas existentes
Cambiar el precio o la duración de un servicio MUST NOT modificar las citas ya creadas.

#### Scenario: Subir el precio
- **WHEN** el barbero sube "Corte" de $25.000 a $30.000 y ya existe una cita de $25.000
- **THEN** esa cita sigue valiendo $25.000 y terminando a la misma hora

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
