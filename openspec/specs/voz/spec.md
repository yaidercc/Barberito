# voz Specification

## Purpose

Permite que el barbero agende hablando, en medio de un corte y con un solo toque para confirmar, sin que un error al entender cree una cita equivocada.

## Requirements

### Requirement: Micrófono siempre a la mano
El panel SHALL mostrar en todas sus pantallas un botón de micrófono de al menos 64 px, llamado "Agendar por voz" para lectores de pantalla. MUST NOT impedir que se use el contenido ni tapar los avisos.

#### Scenario: Desde cualquier pantalla
- **WHEN** el barbero está en Hoy, Calendario, Ganancias o Ajustes y toca el micrófono
- **THEN** se abre el panel de voz y empieza a escuchar

#### Scenario: Final de una lista
- **WHEN** baja hasta el final de una pantalla larga
- **THEN** puede tocar todos los botones de la última fila

#### Scenario: Aviso con "Deshacer"
- **WHEN** hay un aviso en pantalla
- **THEN** se pueden tocar tanto su botón como el micrófono

### Requirement: Escuchar
Mientras escucha, el sistema SHALL mostrar en vivo lo que va entendiendo, con un ejemplo de qué decir y botones para terminar y cancelar. Al detectar silencio MUST dejar de escuchar e interpretar la frase.

#### Scenario: Frase completa
- **WHEN** el barbero dice la frase y se calla
- **THEN** la frase se interpreta sin tocar nada más

#### Scenario: Botón "Listo"
- **WHEN** hay ruido y toca "Listo" después de hablar
- **THEN** se interpreta lo que se alcanzó a entender

#### Scenario: Nadie habla
- **WHEN** pasan 8 segundos sin entender ninguna palabra
- **THEN** deja de escuchar, dice que no oyó nada y ofrece hablar otra vez o escribir

#### Scenario: Cancelar
- **WHEN** cierra el panel mientras escucha o interpreta
- **THEN** el micrófono se apaga y no aparece ningún resultado después

### Requirement: Escribir en vez de hablar
Si no se puede usar el reconocimiento de voz, el sistema SHALL ofrecer un campo de texto que siga el mismo proceso. También MUST poder escogerse a propósito.

#### Scenario: Navegador sin reconocimiento de voz
- **WHEN** el navegador no lo permite, como Firefox
- **THEN** el panel se abre directamente con el campo de texto

#### Scenario: Permiso negado
- **WHEN** el barbero niega el permiso del micrófono
- **THEN** ve que falta el permiso y el campo de texto

#### Scenario: El reconocimiento existe pero no funciona
- **WHEN** el servicio de voz falla al empezar, como en una app instalada en iPhone
- **THEN** ve el campo de texto y que puede dictar con el micrófono del teclado

#### Scenario: Frase vacía o muy larga
- **WHEN** envía un texto vacío o de más de 500 caracteres
- **THEN** ve el motivo y no se interpreta

### Requirement: Entender la frase
El sistema SHALL sacar de la frase el cliente, el servicio, la fecha, la hora y las notas. Lo que no se dijo MUST quedar como faltante, nunca inventado. En los ejemplos, hoy es miércoles 18 de noviembre de 2026 y son las 2:00 p. m. en la zona del barbero.

#### Scenario: Frase completa
- **WHEN** dice "agéndame a Juan mañana a las 4 para corte"
- **THEN** entiende Juan, Corte, jueves 19 de noviembre y 4:00 p. m.

#### Scenario: Día de la semana
- **WHEN** dice "el viernes a las cuatro y media, barba, Andrés"
- **THEN** entiende Andrés, Barba, viernes 20 de noviembre y 4:30 p. m.

#### Scenario: El mismo día de la semana
- **WHEN** dice "el miércoles a las 5" y luego "el miércoles a las 10"
- **THEN** entiende hoy a las 5:00 p. m. y el miércoles 25 a las 10:00 a. m.

#### Scenario: Horas sin a. m. ni p. m.
- **WHEN** dice una hora de 8 a 11, o de 12 a 7
- **THEN** la primera se entiende en la mañana y la segunda desde el mediodía

#### Scenario: Formas de decir la hora
- **WHEN** dice "a las 3 y cuarto", "a las 3 y media" o "al mediodía"
- **THEN** entiende 3:15 p. m., 3:30 p. m. y 12:00 p. m.

#### Scenario: Hora sin día
- **WHEN** dice "Carlos a las 4" sin decir el día
- **THEN** entiende hoy, porque las 4:00 p. m. no han pasado; si ya hubieran pasado, la fecha queda como faltante

#### Scenario: Las 8 o las 9 cuando ya pasó la mañana
- **WHEN** a las 2:00 p. m. dice "Carlos a las 8" o "hoy a las 8", sin decir si es de la mañana
- **THEN** entiende hoy a las 8:00 p. m., porque esa hora no ha llegado

#### Scenario: Las 10 o las 11 cuando ya pasaron
- **WHEN** a las 2:00 p. m. dice "Carlos a las 11" sin decir el día
- **THEN** entiende 11:00 a. m. y la fecha queda como faltante

#### Scenario: Servicio con otras palabras
- **WHEN** dice "una motilada" o "corte y barba", y tiene los servicios Corte y Corte + barba
- **THEN** entiende Corte y Corte + barba

#### Scenario: Servicio que no dijo
- **WHEN** no menciona el servicio
- **THEN** queda como faltante, salvo que solo tenga un servicio activo, que queda escogido

#### Scenario: Fecha pasada
- **WHEN** dice "ayer a las 4"
- **THEN** la fecha queda como faltante

#### Scenario: Frase que no es para agendar
- **WHEN** dice "qué calor hace hoy"
- **THEN** ve "No entendí", con lo que se oyó, y puede hablar otra vez, escribir o agendar a mano

#### Scenario: Frase ambigua
- **WHEN** algo de la frase se puede entender de varias formas
- **THEN** la tarjeta dice "Revisa que esté bien"

### Requirement: Reconocer al cliente
El sistema SHALL buscar el nombre dicho entre los clientes del barbero, sin importar tildes ni mayúsculas y comparando palabras desde su comienzo. Si puede ser más de una persona, MUST pedir que escoja.

#### Scenario: Un solo cliente
- **WHEN** dice "Andrés" y solo coincide Andrés Mejía
- **THEN** queda escogido, con su nombre completo a la vista y la opción de cambiarlo

#### Scenario: Varios clientes
- **WHEN** dice "Carlos" y tiene a Carlos Gómez y Carlos Ruiz
- **THEN** debe escoger uno o crear un cliente nuevo antes de confirmar

#### Scenario: Apellido mal transcrito
- **WHEN** se oye "Carlos Gomes" y tiene a Carlos Gómez y Carlos Ruiz
- **THEN** los ofrece a los dos, además de crear a "Carlos Gomes"

#### Scenario: Nombre contenido en otro
- **WHEN** dice "Ana" y solo tiene a Mariana López
- **THEN** no escoge a Mariana: propone crear a "Ana"

#### Scenario: Cliente nuevo
- **WHEN** ningún cliente coincide con "Pedro"
- **THEN** la tarjeta dice "Cliente nuevo: Pedro", con teléfono opcional, y se crea solo al confirmar

#### Scenario: Sin nombre
- **WHEN** la frase no dice para quién es
- **THEN** pide escoger el cliente

### Requirement: Tarjeta de confirmación
El sistema MUST NOT crear la cita hasta que el barbero confirme. Antes SHALL mostrar lo que se oyó, el cliente, el servicio con duración y precio, el día, la hora y si está libre. El nombre y la hora MUST ser lo más visible.

#### Scenario: Confirmar con un toque
- **WHEN** todo se entendió, la hora está libre y toca "Confirmar"
- **THEN** la cita se crea con origen `VOICE` y aparece en la agenda

#### Scenario: Falta un dato
- **WHEN** falta el cliente, el servicio, la fecha o la hora
- **THEN** la tarjeta lo resalta, permite completarlo ahí mismo y no deja confirmar hasta tenerlo

#### Scenario: Hora ocupada
- **WHEN** a esa hora tiene a Andrés Mejía para Barba
- **THEN** ve "Ocupado con Andrés Mejía (Barba)", hasta 3 horas libres de ese día, las más cercanas, y no puede confirmar esa hora

#### Scenario: Escoger una alternativa
- **WHEN** toca una de las horas ofrecidas
- **THEN** la hora cambia, aparece como libre y puede confirmar

#### Scenario: Tiempo bloqueado o hora pasada
- **WHEN** la hora cae en un bloqueo o ya pasó
- **THEN** ve ese motivo y las alternativas, y no puede confirmar esa hora

#### Scenario: Hora libre que no está en el intervalo
- **WHEN** pide las 4:10, está libre y su agenda va de 15 en 15 minutos
- **THEN** aparece como libre y puede confirmar

#### Scenario: Fuera de horario
- **WHEN** la hora está fuera de su horario laboral y no se cruza con nada
- **THEN** ve el aviso y las alternativas, y solo puede guardarla con "Agendar igual"

#### Scenario: Sin horas libres ese día
- **WHEN** la hora no se puede y no queda ninguna libre ese día
- **THEN** ve "No hay horas libres este día" y puede cambiar la fecha

#### Scenario: La hora se ocupó mientras confirmaba
- **WHEN** confirma y otra cita ocupó esa hora
- **THEN** la tarjeta sigue abierta con el motivo y alternativas actualizadas

#### Scenario: Doble toque
- **WHEN** toca "Confirmar" dos veces seguidas
- **THEN** se crea una sola cita

#### Scenario: Editar
- **WHEN** toca "Editar"
- **THEN** ve el formulario normal con todo lo entendido ya puesto

### Requirement: Aviso después de agendar
Después de confirmar, el sistema SHALL cerrar el panel y mostrar durante al menos 6 segundos un aviso con el cliente, el día y la hora, y los botones "Copiar confirmación" y "Deshacer".

#### Scenario: Deshacer
- **WHEN** toca "Deshacer"
- **THEN** la cita queda `CANCELLED` y su hora vuelve a estar libre

#### Scenario: Copiar la confirmación
- **WHEN** toca "Copiar confirmación" en el aviso
- **THEN** el texto de esa cita queda copiado y ve "Copiado", y todavía puede tocar "Deshacer"

#### Scenario: No se pudo copiar desde el aviso
- **WHEN** toca "Copiar confirmación" en el aviso y el navegador no permite copiar
- **THEN** se abre un panel con el texto completo, que se puede seleccionar para copiarlo a mano

#### Scenario: Aviso en un celular angosto
- **WHEN** el aviso aparece en una pantalla de 390 px
- **THEN** el mensaje y los dos botones se leen completos y se pueden tocar, igual que el micrófono

### Requirement: Cuando la voz falla
Un fallo al interpretar MUST NOT dejar al barbero sin poder agendar. La interpretación SHALL terminar, con resultado o con error, en máximo 10 segundos.

#### Scenario: Servicio no disponible
- **WHEN** el servicio de IA falla, tarda demasiado o no está configurado
- **THEN** ve "La voz no está disponible ahora" y el botón "Agendar a mano", que abre el formulario

#### Scenario: Cupo diario agotado
- **WHEN** el servicio de IA rechaza la frase porque se acabó el cupo
- **THEN** ve lo mismo que cuando no está disponible, y puede agendar a mano

#### Scenario: Sin internet
- **WHEN** no hay conexión al interpretar
- **THEN** ve el motivo, conserva la frase y puede reintentar sin repetirla

#### Scenario: Respuesta inválida del servicio de IA
- **WHEN** el servicio devuelve una fecha u hora que no existe, o un servicio que no está en la lista
- **THEN** ese dato queda como faltante y la tarjeta dice "Revisa que esté bien"
