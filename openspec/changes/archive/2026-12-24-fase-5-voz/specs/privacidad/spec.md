## ADDED Requirements

### Requirement: Datos mínimos al servicio de IA
Al interpretar una frase, el sistema MUST enviar al servicio de IA solo la frase, la fecha y hora actuales y los nombres de los servicios activos. MUST NOT enviar teléfonos, la lista de clientes ni las citas.

#### Scenario: Interpretar una frase
- **WHEN** el barbero dice "agéndame a Juan mañana a las 4 para corte"
- **THEN** lo que recibe el servicio de IA no incluye teléfonos, clientes guardados ni citas

### Requirement: La frase no se guarda
El sistema MUST NOT guardar ni registrar lo que el barbero dijo ni los nombres que mencionó. Solo puede registrar si se entendió, la confianza, la duración y el tipo de fallo.

#### Scenario: Registro de una frase
- **WHEN** se interpreta una frase, con éxito o con error
- **THEN** ni la frase ni el nombre del cliente aparecen en los registros o en la base de datos

### Requirement: Clave del servicio de IA protegida
La clave del servicio de IA MUST existir solo en el servidor. La interpretación MUST rechazar a quien no tenga una sesión de barbero, aunque use la clave pública de la app.

#### Scenario: Sin sesión
- **WHEN** alguien llama a la interpretación sin sesión, o solo con la clave pública de la app
- **THEN** recibe `UNAUTHORIZED` y no se consulta el servicio de IA

#### Scenario: Código del front
- **WHEN** se revisa la versión publicada del front
- **THEN** la clave no aparece en ella
