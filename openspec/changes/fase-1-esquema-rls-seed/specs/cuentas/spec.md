## MODIFIED Requirements

### Requirement: Contraseña de mínimo 8 caracteres
El sistema MUST rechazar el registro de una cuenta cuya contraseña tenga menos de 8 caracteres.

#### Scenario: Contraseña de 7 caracteres
- **WHEN** alguien se registra con una contraseña de 7 caracteres
- **THEN** el registro se rechaza y la cuenta no se crea

#### Scenario: Contraseña de 8 caracteres
- **WHEN** alguien se registra con un correo nuevo, una contraseña de 8 caracteres, su nombre y el nombre de su barbería
- **THEN** la cuenta se crea

## ADDED Requirements

### Requirement: Perfil creado al registrarse
Al registrarse, el sistema SHALL crear el perfil del barbero con su nombre y el nombre de su barbería. Ambos son obligatorios y MUST tener entre 2 y 100 caracteres, sin contar espacios al inicio o al final.

#### Scenario: Registro con datos completos
- **WHEN** alguien se registra con nombre "Juan Pérez" y barbería "Barbería Cabrera"
- **THEN** existe un perfil con esos datos, asociado a su cuenta

#### Scenario: Valores iniciales del perfil
- **WHEN** se crea un perfil
- **THEN** queda con zona horaria `America/Bogota`, intervalo de agenda de 15 minutos, sin dirección y con la nota "Llega 5 minutos antes. Si no puedes venir, avísame con tiempo."

#### Scenario: Falta el nombre o la barbería
- **WHEN** alguien se registra sin su nombre o sin el nombre de la barbería
- **THEN** el registro se rechaza y no queda ni la cuenta ni el perfil

### Requirement: Edición del perfil
El barbero SHALL poder cambiar su nombre, el nombre de la barbería, la dirección, la nota de confirmación y el intervalo de agenda. El sistema MUST aceptar solo intervalos de 15, 30 o 60 minutos, y direcciones y notas de hasta 200 caracteres.

#### Scenario: Cambiar la dirección
- **WHEN** el barbero cambia la dirección de su barbería
- **THEN** la nueva dirección queda guardada en su perfil

#### Scenario: Intervalo no permitido
- **WHEN** el barbero intenta guardar un intervalo de 20 minutos
- **THEN** el cambio se rechaza

#### Scenario: Datos que no se pueden cambiar
- **WHEN** el barbero intenta cambiar el identificador, la zona horaria o la fecha de creación de su perfil
- **THEN** el cambio se rechaza
