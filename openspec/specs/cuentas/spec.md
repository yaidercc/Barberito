# cuentas Specification

## Purpose

Define cómo entra y sale el barbero de la app con su correo y contraseña, cuánto dura su sesión, quién puede crear cuentas y qué datos tiene su perfil.

## Requirements

### Requirement: Contraseña de mínimo 8 caracteres
El sistema MUST rechazar un cambio de contraseña si la nueva tiene menos de 8 caracteres.

#### Scenario: Contraseña de 7 caracteres
- **WHEN** el barbero intenta cambiar su contraseña por una de 7 caracteres
- **THEN** el cambio se rechaza y la contraseña anterior sigue funcionando

#### Scenario: Contraseña de 8 caracteres
- **WHEN** el barbero cambia su contraseña por una de 8 caracteres
- **THEN** puede entrar con la nueva contraseña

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

### Requirement: Pantalla de inicio de sesión
La pantalla de inicio de sesión SHALL pedir el correo y la contraseña, y MUST NOT ofrecer crear una cuenta. Al entrar bien, el barbero llega a Hoy o a la pantalla que había pedido.

#### Scenario: Entrar
- **WHEN** el barbero escribe el correo y la contraseña de su cuenta y toca "Entrar"
- **THEN** llega a Hoy

#### Scenario: Datos incorrectos
- **WHEN** el correo o la contraseña no son correctos
- **THEN** ve "Correo o contraseña incorrectos", sin que se indique cuál falló, y el correo escrito se conserva

#### Scenario: Campos sin llenar
- **WHEN** toca "Entrar" sin contraseña o con un correo mal escrito
- **THEN** ve junto a cada campo qué debe corregir y no se envía nada

#### Scenario: Doble toque
- **WHEN** toca "Entrar" dos veces seguidas
- **THEN** se envía una sola solicitud y el botón indica que está entrando

#### Scenario: Sin conexión
- **WHEN** intenta entrar sin internet
- **THEN** ve "Sin conexión. Revisa tu internet e intenta de nuevo"

#### Scenario: Demasiados intentos
- **WHEN** el servidor rechaza el intento porque hubo demasiados seguidos
- **THEN** ve "Demasiados intentos. Espera un momento e intenta de nuevo"

#### Scenario: Gestor de contraseñas
- **WHEN** el celular tiene guardados el correo y la contraseña
- **THEN** puede reconocer los campos y ofrecer llenarlos

### Requirement: Sesión recordada
La app SHALL mantener la sesión al cerrarla y volver a abrirla, sin pedir de nuevo la contraseña.

#### Scenario: Volver a abrir la app
- **WHEN** el barbero entró antes, cierra la app y la abre de nuevo con conexión
- **THEN** llega a Hoy sin escribir su contraseña

#### Scenario: Abrir sin conexión con la sesión por renovar
- **WHEN** la app necesita renovar la sesión guardada y no hay internet
- **THEN** ve el aviso de que no hay conexión y el botón "Reintentar", no el inicio de sesión, y la sesión se conserva

#### Scenario: Sesión que ya no es válida
- **WHEN** el servidor rechaza la sesión guardada
- **THEN** la app muestra el inicio de sesión

### Requirement: Cerrar sesión
El barbero SHALL poder cerrar sesión desde Ajustes, donde también ve su nombre y el de su barbería. Cerrar sesión MUST quitar del dispositivo la sesión y los datos ya cargados, y solo afecta a ese dispositivo.

#### Scenario: Cerrar sesión
- **WHEN** el barbero toca "Cerrar sesión"
- **THEN** ve el inicio de sesión, y con el botón atrás no vuelve a ver sus datos

#### Scenario: Cerrar sesión sin conexión
- **WHEN** toca "Cerrar sesión" sin internet
- **THEN** la sesión se cierra en ese dispositivo

#### Scenario: Otro dispositivo
- **WHEN** cierra sesión en el computador y tiene la app abierta en el celular
- **THEN** en el celular sigue con su sesión

#### Scenario: Entra otra cuenta
- **WHEN** alguien cierra sesión y entra con otra cuenta en el mismo dispositivo
- **THEN** no ve ningún dato de la cuenta anterior

### Requirement: Editar el perfil desde Ajustes
El barbero SHALL poder cambiar desde Ajustes su nombre y el de su barbería. Los espacios al inicio y al final no cuentan.

#### Scenario: Cambiar el nombre de la barbería
- **WHEN** cambia el nombre de la barbería y guarda
- **THEN** Ajustes muestra el nuevo nombre sin recargar la app

#### Scenario: Nombre muy corto
- **WHEN** guarda un nombre de una letra o solo con espacios
- **THEN** ve el error junto al campo y no se guarda nada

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

### Requirement: Nota de la confirmación desde Ajustes
El barbero SHALL poder cambiar la nota que verán sus clientes en la confirmación. Es opcional y tiene hasta 200 caracteres. Mientras la edita, SHALL ver una vista previa del texto con una cita de ejemplo. Ajustes MUST NOT pedir la dirección, porque la confirmación no la incluye.

#### Scenario: Cambiar la nota
- **WHEN** escribe una nota y guarda
- **THEN** Ajustes la muestra y sigue ahí al volver a abrir la app

#### Scenario: Dejar vacía
- **WHEN** borra la nota y guarda
- **THEN** queda vacía y Ajustes indica que no hay nota

#### Scenario: Vista previa
- **WHEN** cambia la nota sin guardar
- **THEN** la vista previa muestra la nota nueva y la guardada no cambia

#### Scenario: Vista previa sin datos reales
- **WHEN** ve la vista previa
- **THEN** el cliente, la hora y el servicio son un ejemplo, identificado como tal, y no una cita real

#### Scenario: Dirección ya guardada
- **WHEN** el barbero tenía una dirección guardada y cambia la nota
- **THEN** la dirección no aparece en Ajustes y su valor en la base de datos no cambia
