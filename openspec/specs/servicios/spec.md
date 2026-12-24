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
