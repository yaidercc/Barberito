# privacidad Specification

## Purpose

Garantiza que los datos de cada barbero, incluidos los nombres y teléfonos de sus clientes, solo los pueda ver y cambiar ese barbero.

## Requirements

### Requirement: Cada barbero solo accede a sus datos
El sistema MUST limitar a cada barbero a su propio perfil, servicios, horario, bloqueos, clientes y citas, tanto al leer como al escribir.

#### Scenario: Leer datos de otro barbero
- **WHEN** el barbero A consulta perfiles, servicios, horario, bloqueos, clientes o citas
- **THEN** solo recibe los suyos y ninguno del barbero B

#### Scenario: Cambiar datos de otro barbero
- **WHEN** el barbero A intenta modificar o borrar un registro del barbero B
- **THEN** el registro de B queda igual

#### Scenario: Crear datos a nombre de otro barbero
- **WHEN** el barbero A intenta crear un servicio, un cliente o un bloqueo a nombre del barbero B
- **THEN** la operación se rechaza

### Requirement: Sin sesión no hay acceso
El sistema MUST negar a quien no ha iniciado sesión la lectura y la escritura de todos los datos, y la ejecución de las funciones de la app.

#### Scenario: Consulta sin sesión
- **WHEN** alguien sin sesión consulta cualquier tabla
- **THEN** la consulta se rechaza por falta de permisos

#### Scenario: Función sin sesión
- **WHEN** alguien sin sesión intenta ejecutar una función de la app
- **THEN** la ejecución se rechaza por falta de permisos

### Requirement: Escritura directa limitada
El sistema MUST impedir que el barbero cree, cambie o borre citas y bloques de horario escribiendo directamente en los datos. También MUST impedir que borre su perfil, sus servicios y sus clientes.

#### Scenario: Crear una cita directamente
- **WHEN** el barbero intenta insertar, modificar o borrar una cita directamente
- **THEN** la operación se rechaza por falta de permisos

#### Scenario: Cambiar el horario directamente
- **WHEN** el barbero intenta insertar, modificar o borrar un bloque de horario directamente
- **THEN** la operación se rechaza por falta de permisos

#### Scenario: Borrar un servicio o un cliente
- **WHEN** el barbero intenta borrar un servicio o un cliente
- **THEN** la operación se rechaza por falta de permisos

### Requirement: Borrado completo de la cuenta
Al eliminar la cuenta de un barbero, el sistema SHALL eliminar también su perfil, servicios, horario, bloqueos, clientes y citas, sin tocar los de otros barberos.

#### Scenario: Eliminar una cuenta con citas
- **WHEN** se elimina la cuenta de un barbero que tiene clientes y citas
- **THEN** desaparecen todos sus datos y los de los demás barberos siguen igual
