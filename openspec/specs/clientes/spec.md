# clientes Specification

## Purpose

Define los datos que el barbero guarda de sus clientes, cómo los busca o registra al agendar y cómo se normaliza el teléfono, para no duplicarlos y poder escribirles por WhatsApp.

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

### Requirement: Cliente al agendar
Al agendar, el barbero SHALL indicar un cliente existente o el nombre de uno, con teléfono opcional. Si indica ambos, se usa el existente.

#### Scenario: Cliente existente
- **WHEN** el barbero agenda con un cliente que ya tiene guardado
- **THEN** la cita queda con ese cliente y no se crea otro

#### Scenario: Cliente nuevo con teléfono
- **WHEN** el barbero agenda con el nombre "Pedro" y un teléfono que no tiene guardado
- **THEN** se crea el cliente y la cita queda con él

#### Scenario: Teléfono ya guardado
- **WHEN** el barbero agenda con un nombre y un teléfono que ya tiene otro cliente suyo, escrito en cualquier formato
- **THEN** se usa ese cliente, se actualiza su nombre y no se crea otro

#### Scenario: Cliente nuevo sin teléfono
- **WHEN** el barbero agenda solo con un nombre
- **THEN** se crea un cliente nuevo sin teléfono, aunque ya exista otro con el mismo nombre

#### Scenario: Sin cliente
- **WHEN** el barbero agenda sin cliente y sin nombre, o con un nombre en blanco
- **THEN** se rechaza con `CLIENT_REQUIRED`

#### Scenario: Cliente de otro barbero
- **WHEN** el barbero agenda con un cliente que no existe o es de otro barbero
- **THEN** se rechaza con `NOT_FOUND`

#### Scenario: Teléfono inválido
- **WHEN** el barbero agenda con un teléfono que no se puede normalizar
- **THEN** se rechaza con `INVALID_PHONE`

### Requirement: Buscar clientes
El barbero SHALL poder buscar entre sus clientes por una parte del nombre, sin importar tildes ni mayúsculas, o por una parte del teléfono. Cada resultado incluye nombre, teléfono, número de citas no canceladas y fecha de la última cita `DONE`. Se devuelven máximo 20: primero los de visita más reciente, luego los que no tienen visitas, por nombre.

#### Scenario: Nombre sin tilde
- **WHEN** el barbero busca "mejia"
- **THEN** encuentra a "Andrés Mejía"

#### Scenario: Varios con el mismo nombre
- **WHEN** el barbero busca "carlos" y tiene a Carlos Gómez y Carlos Ruiz
- **THEN** encuentra a los dos

#### Scenario: Por teléfono
- **WHEN** el barbero busca `300 123`
- **THEN** encuentra al cliente con teléfono `+573001234567`

#### Scenario: Búsqueda vacía
- **WHEN** el barbero busca sin escribir nada
- **THEN** recibe hasta 20 clientes, empezando por los de visita más reciente

#### Scenario: Símbolos en la búsqueda
- **WHEN** el barbero busca `%` o `_`
- **THEN** no encuentra clientes, salvo que su nombre tenga ese símbolo

#### Scenario: Clientes ajenos
- **WHEN** otro barbero tiene un cliente que coincide
- **THEN** no aparece en los resultados

### Requirement: Escoger el cliente en el formulario
Al agendar, el barbero SHALL buscar entre sus clientes mientras escribe, o crear uno nuevo con el nombre escrito y un teléfono opcional. Los clientes existentes MUST aparecer antes que la opción de crear.

#### Scenario: Escoger uno existente
- **WHEN** escribe "carlos" y tiene a Carlos Gómez y Carlos Ruiz
- **THEN** ve a los dos, con el teléfono de cada uno si lo tiene, y puede escoger uno

#### Scenario: Antes de escribir
- **WHEN** abre el buscador sin escribir nada
- **THEN** ve los clientes de visita más reciente

#### Scenario: Cliente nuevo
- **WHEN** escribe "Pedro", escoge crearlo y guarda la cita
- **THEN** la cita queda con el cliente nuevo Pedro

#### Scenario: Teléfono que ya es de otro cliente
- **WHEN** crea un cliente "Pedro" con el teléfono de Carlos Gómez
- **THEN** antes de guardar ve que ese teléfono es de Carlos Gómez, que se usará ese cliente y que su nombre cambiará a Pedro, y puede escoger a Carlos Gómez sin cambiarle el nombre

#### Scenario: Teléfono inválido
- **WHEN** guarda un cliente nuevo con el teléfono `12345`
- **THEN** ve el motivo junto al teléfono y la cita no se guarda
