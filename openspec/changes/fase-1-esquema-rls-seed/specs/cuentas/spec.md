## MODIFIED Requirements

### Requirement: Contraseña de mínimo 8 caracteres
El sistema MUST rechazar un cambio de contraseña si la nueva tiene menos de 8 caracteres.

#### Scenario: Contraseña de 7 caracteres
- **WHEN** el barbero intenta cambiar su contraseña por una de 7 caracteres
- **THEN** el cambio se rechaza y la contraseña anterior sigue funcionando

#### Scenario: Contraseña de 8 caracteres
- **WHEN** el barbero cambia su contraseña por una de 8 caracteres
- **THEN** puede entrar con la nueva contraseña

## REMOVED Requirements

### Requirement: Acceso inmediato después del registro
**Reason**: Por ahora no hay registro: la app la usa un solo barbero, con una cuenta ya creada.
**Migration**: El acceso queda descrito en "Inicio de sesión del barbero".

## ADDED Requirements

### Requirement: Registro cerrado
El sistema MUST rechazar la creación de cuentas desde la app. La cuenta del barbero la crea el administrador.

#### Scenario: Intento de registro
- **WHEN** alguien intenta registrarse con un correo y una contraseña válidos
- **THEN** el registro se rechaza y no se crea ninguna cuenta

### Requirement: Inicio de sesión del barbero
El barbero SHALL poder entrar con su correo y su contraseña, sin confirmar el correo.

#### Scenario: Datos correctos
- **WHEN** el barbero entra con el correo y la contraseña de su cuenta
- **THEN** recibe una sesión activa

#### Scenario: Contraseña incorrecta
- **WHEN** alguien intenta entrar con una contraseña incorrecta
- **THEN** el acceso se rechaza

### Requirement: Perfil creado con la cuenta
Al crear una cuenta, el sistema SHALL crear el perfil del barbero con su nombre y el nombre de su barbería. Ambos son obligatorios y MUST tener entre 2 y 100 caracteres, sin contar espacios al inicio o al final.

#### Scenario: Cuenta con datos completos
- **WHEN** se crea una cuenta con nombre "Juan Pérez" y barbería "Barbería Cabrera"
- **THEN** existe un perfil con esos datos, asociado a la cuenta

#### Scenario: Valores iniciales del perfil
- **WHEN** se crea un perfil
- **THEN** queda con zona horaria `America/Bogota`, intervalo de agenda de 15 minutos, sin dirección y con la nota "Llega 5 minutos antes. Si no puedes venir, avísame con tiempo."

#### Scenario: Falta el nombre o la barbería
- **WHEN** se intenta crear una cuenta sin el nombre del barbero o sin el de la barbería
- **THEN** se rechaza y no queda ni la cuenta ni el perfil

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
