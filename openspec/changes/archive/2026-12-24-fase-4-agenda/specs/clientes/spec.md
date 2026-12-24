## ADDED Requirements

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
