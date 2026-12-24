## ADDED Requirements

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
