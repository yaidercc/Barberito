# confirmacion Specification

## Purpose
Permite que el barbero copie un texto con los datos de una cita y lo pegue en el chat del cliente, para que tenga clara la hora y llegue a tiempo.

## Requirements

### Requirement: Copiar la confirmación
"Copiar confirmación" SHALL copiar el texto completo al portapapeles y mostrar el aviso "Copiado", que un lector de pantalla también anuncia. MUST NOT abrir otra app ni enviar nada: el barbero pega el texto donde quiera.

#### Scenario: Copiar
- **WHEN** toca "Copiar confirmación"
- **THEN** ve "Copiado", sigue en la misma pantalla y al pegar en un chat sale el texto completo, con tildes, emojis y saltos de línea

#### Scenario: Cliente sin teléfono
- **WHEN** el cliente no tiene teléfono guardado
- **THEN** puede copiar la confirmación igual

#### Scenario: No se pudo copiar
- **WHEN** el navegador no permite copiar
- **THEN** ve "No se pudo copiar. Cópialo a mano:" con el texto completo en pantalla, que se puede seleccionar, y no ve "Copiado"

#### Scenario: Cita movida
- **WHEN** mueve una cita de las 4:00 a las 5:00 p. m. y copia su confirmación desde el detalle
- **THEN** el texto dice 5:00 p. m.

### Requirement: Contenido del texto
El texto SHALL incluir saludo, barbería, día, hora, servicio, precio de la cita y nota, con el día y la hora en la zona del barbero. El saludo MUST usar solo el primer nombre, con la primera letra en mayúscula. Si no hay nota, se omite sin dejar espacios de más.

#### Scenario: Datos completos
- **WHEN** Carlos Gómez tiene cita el sábado 26 de diciembre de 2026 a las 16:00 para "Corte + barba" por $35.000
- **THEN** el texto es exactamente:
  ```
  ¡Hola Carlos! 💈
  Tu cita en *Barbería Cabrera* quedó agendada:

  📅 *Sábado 26 de diciembre*
  🕓 *4:00 p. m.*
  ✂️ Corte + barba · $35.000

  Llega 5 minutos antes. Si no puedes venir, avísame con tiempo.
  ```

#### Scenario: Sin nota
- **WHEN** el barbero dejó la nota vacía
- **THEN** el texto termina en la línea del servicio

#### Scenario: Cita de noche
- **WHEN** la cita es a las 7:30 p. m. en Bogotá, que en UTC ya es el día siguiente
- **THEN** el texto muestra el día de Bogotá y "7:30 p. m."

#### Scenario: Nombre en minúsculas
- **WHEN** el cliente está guardado como "carlos andrés gómez"
- **THEN** el saludo es "¡Hola Carlos!"

#### Scenario: El precio del servicio cambió
- **WHEN** el servicio subió de precio después de agendar
- **THEN** el texto muestra el precio de la cita

### Requirement: Privacidad de la confirmación
El texto MUST NOT incluir el teléfono del cliente, las notas de la cita, la dirección de la barbería ni datos de otros clientes.

#### Scenario: Cita con teléfono y notas
- **WHEN** copia la confirmación de un cliente con teléfono y una cita con notas
- **THEN** ni el teléfono ni las notas aparecen en el texto
