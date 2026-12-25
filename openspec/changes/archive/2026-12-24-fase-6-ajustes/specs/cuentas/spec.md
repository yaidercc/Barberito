## ADDED Requirements

### Requirement: Editar el perfil desde Ajustes
El barbero SHALL poder cambiar desde Ajustes su nombre y el de su barbería. Los espacios al inicio y al final no cuentan.

#### Scenario: Cambiar el nombre de la barbería
- **WHEN** cambia el nombre de la barbería y guarda
- **THEN** Ajustes muestra el nuevo nombre sin recargar la app

#### Scenario: Nombre muy corto
- **WHEN** guarda un nombre de una letra o solo con espacios
- **THEN** ve el error junto al campo y no se guarda nada

### Requirement: Datos de la confirmación desde Ajustes
El barbero SHALL poder cambiar la dirección y la nota que verán sus clientes en la confirmación. Las dos son opcionales y tienen hasta 200 caracteres.

#### Scenario: Cambiar la dirección y la nota
- **WHEN** escribe una dirección y una nota, y guarda
- **THEN** Ajustes las muestra y siguen ahí al volver a abrir la app

#### Scenario: Dejar vacíos
- **WHEN** borra la dirección y la nota, y guarda
- **THEN** quedan vacías y Ajustes indica que no hay dirección ni nota

### Requirement: Intervalo de agenda desde Ajustes
El barbero SHALL poder escoger en Ajustes cada cuánto se ofrecen horas para agendar: 15, 30 o 60 minutos. El cambio se guarda al tocar la opción.

#### Scenario: Cambiar a 30 minutos
- **WHEN** escoge 30 minutos y luego agenda en un día que abre a las 10:00
- **THEN** le ofrecen 10:00, 10:30, 11:00 y así, no 10:15

#### Scenario: Falla el cambio
- **WHEN** escoge otro intervalo sin conexión
- **THEN** ve el motivo y queda marcado el intervalo anterior

#### Scenario: Citas ya agendadas
- **WHEN** tiene una cita a las 10:15 y cambia el intervalo a 60 minutos
- **THEN** la cita no cambia
