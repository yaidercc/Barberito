## ADDED Requirements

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
