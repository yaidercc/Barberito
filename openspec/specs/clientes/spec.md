# clientes Specification

## Purpose

Define los datos que el barbero guarda de sus clientes y cómo se normaliza el teléfono, para no duplicarlos y poder escribirles por WhatsApp.

## Requirements

### Requirement: Datos de un cliente
El barbero SHALL poder guardar clientes con un nombre de 1 a 100 caracteres. El teléfono es opcional.

#### Scenario: Cliente sin teléfono
- **WHEN** el barbero guarda a "Carlos" sin teléfono
- **THEN** el cliente queda guardado

#### Scenario: Clientes con el mismo nombre
- **WHEN** el barbero guarda dos clientes llamados "Carlos" sin teléfono
- **THEN** ambos quedan guardados como clientes distintos

#### Scenario: Cliente sin nombre
- **WHEN** el barbero intenta guardar un cliente con el nombre vacío
- **THEN** el cliente se rechaza

### Requirement: Teléfono en formato internacional
El sistema MUST guardar el teléfono con `+` y solo dígitos, ignorando espacios, guiones, puntos y paréntesis. A un número de 10 dígitos le agrega `+57`; a uno de 12 dígitos que empieza por 57 le agrega `+`. Los que ya empiezan por `+` se aceptan si tienen de 8 a 15 dígitos. Cualquier otro se rechaza con el código `INVALID_PHONE`.

#### Scenario: Número colombiano de 10 dígitos
- **WHEN** se guarda el teléfono `300 123 4567` o `(300) 123-4567`
- **THEN** queda como `+573001234567`

#### Scenario: Número con indicativo sin el signo más
- **WHEN** se guarda el teléfono `57 300 123 4567`
- **THEN** queda como `+573001234567`

#### Scenario: Número de otro país
- **WHEN** se guarda el teléfono `+1 305 555 0100`
- **THEN** queda como `+13055550100`

#### Scenario: Teléfono vacío
- **WHEN** se guarda un cliente con el teléfono vacío o solo con espacios
- **THEN** el cliente queda sin teléfono

#### Scenario: Teléfono inválido
- **WHEN** se guarda el teléfono `12345` o `300abc4567`
- **THEN** se rechaza con el código `INVALID_PHONE`

### Requirement: Teléfono único por barbero
Un barbero MUST NOT tener dos clientes con el mismo teléfono. Dos barberos distintos sí pueden tener el mismo.

#### Scenario: Teléfono repetido con otro formato
- **WHEN** el barbero ya tiene un cliente con `+573001234567` e intenta guardar otro con `300 123 4567`
- **THEN** el segundo se rechaza

#### Scenario: Mismo cliente en dos barberías
- **WHEN** otro barbero guarda un cliente con ese mismo teléfono
- **THEN** el cliente queda guardado
