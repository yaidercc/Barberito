# cuentas Specification

## Purpose

Define cómo el barbero crea su cuenta y entra a la app con correo y contraseña, y qué condiciones debe cumplir su contraseña.

## Requirements

### Requirement: Contraseña de mínimo 8 caracteres
El sistema MUST rechazar el registro de una cuenta cuya contraseña tenga menos de 8 caracteres.

#### Scenario: Contraseña de 7 caracteres
- **WHEN** alguien se registra con una contraseña de 7 caracteres
- **THEN** el registro se rechaza y la cuenta no se crea

#### Scenario: Contraseña de 8 caracteres
- **WHEN** alguien se registra con un correo nuevo y una contraseña de 8 caracteres
- **THEN** la cuenta se crea

### Requirement: Acceso inmediato después del registro
El sistema SHALL dejar entrar al barbero apenas se registra, sin pedirle que confirme su correo.

#### Scenario: Registro exitoso
- **WHEN** el barbero se registra con datos válidos
- **THEN** recibe una sesión activa en la misma respuesta

#### Scenario: Entrar después
- **WHEN** el barbero cierra sesión y vuelve a entrar con el mismo correo y contraseña, sin haber confirmado el correo
- **THEN** recibe una sesión activa
