## ADDED Requirements

### Requirement: Una sola cuenta en producción
La versión publicada SHALL tener solo la cuenta del barbero, creada por el administrador. MUST NOT tener la cuenta demo ni datos de ejemplo.

#### Scenario: Cuenta demo
- **WHEN** alguien intenta entrar a la versión publicada con el correo y la contraseña de la cuenta demo
- **THEN** el acceso se rechaza

#### Scenario: Registro en producción
- **WHEN** ya existe la cuenta del barbero y alguien intenta crear otra directamente contra el servidor publicado
- **THEN** se rechaza y no se crea ninguna cuenta

#### Scenario: Direcciones permitidas
- **WHEN** se revisan las direcciones a las que el inicio de sesión de producción puede enviar al barbero
- **THEN** solo está la de la app publicada, con `https://`, y ninguna de desarrollo

#### Scenario: Cuenta recién creada
- **WHEN** el barbero entra por primera vez, sin servicios, horario ni citas
- **THEN** ninguna pantalla falla, y donde falta algo para poder agendar la app lo dice

#### Scenario: Contraseña olvidada
- **WHEN** el barbero olvida su contraseña y el administrador le pone una nueva
- **THEN** entra con la nueva y conserva todos sus datos
