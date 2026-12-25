# agenda Specification

## Purpose

Define cómo ve el barbero sus días, con citas, huecos libres y bloqueos, para saber en segundos a quién atiende y a qué hora puede agendar.

## Requirements

### Requirement: Línea de tiempo de un día
El sistema SHALL mostrar cada día como una lista ordenada por hora, sin elementos que se crucen, con:
- las citas `BOOKED` y `DONE` que empiezan ese día en la zona del barbero, aunque estén fuera de horario;
- los bloqueos, recortados al horario laboral;
- los huecos libres de 5 minutos o más dentro del horario laboral.

Los escenarios usan un lunes con horario 10:00–12:30 y 13:30–19:00.

#### Scenario: Día sin citas
- **WHEN** no hay citas ni bloqueos
- **THEN** hay dos huecos: 10:00–12:30 (2 h 30 min) y 13:30–19:00 (5 h 30 min), y el almuerzo no aparece como libre

#### Scenario: Cita al empezar el día
- **WHEN** hay una cita de 10:00 a 10:30
- **THEN** aparece la cita y luego un hueco de 10:30 a 12:30

#### Scenario: Citas seguidas
- **WHEN** hay citas de 10:00 a 10:30 y de 10:30 a 11:00
- **THEN** aparecen seguidas, sin un hueco entre ellas

#### Scenario: Hueco muy corto
- **WHEN** una cita termina a las 10:30 y la siguiente empieza a las 10:33
- **THEN** esos 3 minutos no aparecen como libres

#### Scenario: Bloqueo que pasa del cierre
- **WHEN** hay un bloqueo de 18:00 a 21:00
- **THEN** aparece de 18:00 a 19:00 y el hueco de la tarde termina a las 18:00

#### Scenario: Cita dentro de un bloqueo
- **WHEN** hay un bloqueo de 15:00 a 17:00 y una cita de 15:30 a 16:00
- **THEN** aparecen el bloqueo de 15:00 a 15:30, la cita y el bloqueo de 16:00 a 17:00

#### Scenario: Cita fuera de horario
- **WHEN** hay una cita de 19:30 a 20:00
- **THEN** aparece después del último hueco

#### Scenario: Cita en un día cerrado
- **WHEN** el domingo está cerrado y tiene una cita a las 11:00
- **THEN** la cita aparece y el día no tiene huecos

#### Scenario: Cita de noche
- **WHEN** una cita empieza a las 7:30 p. m. en Bogotá, que ya es el día siguiente en UTC
- **THEN** aparece en el día del barbero

#### Scenario: Citas que no ocupan
- **WHEN** una cita está `CANCELLED` o `NO_SHOW`
- **THEN** no aparece y su hora queda libre

### Requirement: Contenido de la línea de tiempo
Cada cita SHALL mostrar hora, cliente, servicio, precio y el color del servicio. Las `DONE` se ven atenuadas y dicen "Hecho". Cada hueco MUST decir "Libre", con su rango y duración, y permitir agendar ahí; el tiempo libre que ya pasó MUST NOT mostrarse. Cada bloqueo dice "Bloqueado" y su motivo.

#### Scenario: Agendar en un hueco
- **WHEN** el barbero toca "Agendar" en el hueco de 3:30 a 5:00 p. m.
- **THEN** se abre el formulario con ese día y, al escoger el servicio, la primera hora disponible del hueco queda marcada

#### Scenario: Hueco que ya pasó
- **WHEN** un hueco ya terminó
- **THEN** no aparece en la lista, y las citas y bloqueos de esas horas sí

#### Scenario: Hueco en curso
- **WHEN** son las 3:20 p. m. y el hueco va de 1:30 a 7:00 p. m.
- **THEN** aparece solo lo que queda: de 3:20 a 7:00 p. m. (3 h 40 min)

#### Scenario: Cita en curso o siguiente
- **WHEN** hay una cita `BOOKED` en curso, o si no, una siguiente
- **THEN** esa cita se ve resaltada

#### Scenario: No queda nada por mostrar
- **WHEN** es un día de trabajo sin citas ni bloqueos y ya pasó la hora de cerrar
- **THEN** ve "No hay citas ni horas libres", y no que ese día no trabaja

### Requirement: Resumen de hoy
La pantalla Hoy SHALL mostrar lo ganado en el día y el siguiente cliente, además de la línea de tiempo. Lo ganado es la suma de las citas `DONE` de hoy.

#### Scenario: Siguiente cliente
- **WHEN** son las 3:48 p. m. y la próxima cita `BOOKED` es de Juan Pérez a las 4:00
- **THEN** ve su nombre, servicio, duración, la hora y "en 12 min"

#### Scenario: Sin más citas
- **WHEN** no quedan citas `BOOKED` por empezar hoy
- **THEN** ve "No tienes más citas hoy"

#### Scenario: Marcar una cita como hecha
- **WHEN** el barbero marca como hecha una cita de $25.000
- **THEN** "Ganado hoy" sube $25.000

#### Scenario: Día cerrado
- **WHEN** hoy no tiene horario ni citas
- **THEN** ve "Hoy no trabajas" y un botón para ir al calendario

### Requirement: Agenda al día
La agenda SHALL avanzar con el reloj y actualizarse después de cada cambio y al volver a la app, sin que el barbero la recargue.

#### Scenario: Pasa el tiempo
- **WHEN** pasan los minutos con la app abierta
- **THEN** cambian "en 12 min", el inicio del hueco en curso y la línea de la hora actual

#### Scenario: Cambio de día
- **WHEN** la app queda abierta y pasa la medianoche del barbero
- **THEN** Hoy muestra el nuevo día

#### Scenario: Volver a la app
- **WHEN** el barbero vuelve a la app y la agenda cambió desde otro dispositivo
- **THEN** ve los datos nuevos

### Requirement: Navegar el calendario
El Calendario SHALL tener vistas de Día, Semana y Mes, flechas para ir al periodo anterior o siguiente y un botón "Hoy". Abre en la semana actual. La vista y la fecha MUST quedar en la dirección de la página.

#### Scenario: Cambiar de semana
- **WHEN** el barbero toca la flecha siguiente en la vista de semana
- **THEN** ve la semana siguiente, de lunes a domingo

#### Scenario: Recargar
- **WHEN** recarga la página viendo el día 7 de enero
- **THEN** sigue viendo el día 7 de enero

#### Scenario: Volver a hoy
- **WHEN** está en otro mes y toca "Hoy"
- **THEN** la misma vista muestra el periodo que incluye hoy

#### Scenario: Dirección con datos inválidos
- **WHEN** la dirección trae una vista o una fecha que no existe
- **THEN** ve la semana actual

#### Scenario: Botón atrás
- **WHEN** entra al Calendario desde Hoy, cambia de semana varias veces y usa el botón atrás
- **THEN** vuelve a Hoy

### Requirement: Vista de semana
La semana SHALL mostrar una columna por día, de lunes a sábado, y el domingo solo si tiene horario o citas. Cada cita, hueco y bloqueo ocupa un espacio proporcional a su duración, y lo que está fuera del horario laboral se ve más oscuro. Todo MUST caber en 390 px de ancho.

#### Scenario: Buscar un hueco
- **WHEN** el barbero abre la semana
- **THEN** distingue en cada día lo ocupado, lo libre, lo bloqueado y el almuerzo

#### Scenario: Agendar desde la semana
- **WHEN** toca un hueco libre a la altura de las 3:20 p. m. y su intervalo de agenda es de 15 minutos
- **THEN** se abre el formulario con ese día y con las 3:15 p. m. como hora sugerida

#### Scenario: Abrir una cita
- **WHEN** toca una cita
- **THEN** ve su detalle

#### Scenario: Ver un día completo
- **WHEN** toca el encabezado de un día
- **THEN** ve la vista de ese día

#### Scenario: Hora actual
- **WHEN** la semana incluye hoy
- **THEN** una línea marca la hora actual en la columna de hoy

#### Scenario: Cita fuera de horario
- **WHEN** una cita empieza antes de abrir o termina después de cerrar
- **THEN** la semana se extiende para mostrarla completa

#### Scenario: Colores
- **WHEN** hay citas de varios servicios
- **THEN** cada una tiene el color de su servicio, y una leyenda dice qué servicio es cada color

### Requirement: Vista de mes
El mes SHALL mostrar en cada día el número, cuántas citas tiene y qué tan ocupado está: el tiempo en citas frente al total de citas y huecos.

#### Scenario: Día a medio ocupar
- **WHEN** un día tiene 4 horas en citas y 4 horas libres
- **THEN** su indicador está a la mitad

#### Scenario: Ir a un día
- **WHEN** toca un día y luego usa el botón atrás
- **THEN** ve ese día y después vuelve al mes
