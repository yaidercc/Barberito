## ADDED Requirements

### Requirement: Editar el horario desde Ajustes
Ajustes SHALL mostrar los siete días, de lunes a domingo, con su horario y su almuerzo, o "Cerrado". Al tocar un día, el barbero puede abrirlo o cerrarlo, cambiar la hora de abrir y de cerrar, y agregar o quitar el almuerzo. Las horas MUST ir de 5 en 5 minutos, y el almuerzo MUST quedar dentro del horario del día.

#### Scenario: Ver el horario
- **WHEN** el lunes tiene los bloques 10:00–12:30 y 13:30–19:00, y el domingo no tiene ninguno
- **THEN** el lunes muestra 10:00 a. m. – 7:00 p. m. y almuerzo 12:30 – 1:30 p. m., y el domingo dice "Cerrado"

#### Scenario: Agregar almuerzo
- **WHEN** el martes trabaja de 9:00 a. m. a 6:00 p. m., agrega almuerzo de 12:00 a 1:00 p. m. y guarda
- **THEN** la agenda del martes ya no muestra libre de 12:00 a 1:00 p. m.

#### Scenario: Quitar el almuerzo
- **WHEN** quita el almuerzo de un día y guarda
- **THEN** ese día queda con un solo bloque, de la hora de abrir a la de cerrar

#### Scenario: Cerrar un día
- **WHEN** marca el sábado como cerrado y guarda
- **THEN** el sábado dice "Cerrado", la agenda no muestra huecos ese día y los demás días no cambian

#### Scenario: Cerrar a medianoche
- **WHEN** escribe 12:00 a. m. como hora de cerrar
- **THEN** el día queda abierto hasta el final de ese mismo día

#### Scenario: Horas inválidas
- **WHEN** la hora de cerrar no es posterior a la de abrir, falta una hora o usa las 10:03
- **THEN** ve el error junto al campo y no se guarda nada

#### Scenario: Almuerzo fuera del horario
- **WHEN** el almuerzo empieza al abrir o antes, termina al cerrar o después, o termina antes de empezar
- **THEN** ve el error junto al almuerzo y no se guarda nada

#### Scenario: Falla al guardar
- **WHEN** guarda sin conexión
- **THEN** ve el motivo, lo escrito se conserva y el horario anterior sigue igual

### Requirement: Aplicar un horario a varios días
Al editar un día, el barbero SHALL poder escoger otros días para que queden con el mismo horario, y guardarlos todos de una vez.

#### Scenario: Configurar la semana desde cero
- **WHEN** una cuenta sin horario abre el lunes, pone 10:00 a. m. a 7:00 p. m. con almuerzo, marca de martes a sábado y guarda
- **THEN** de lunes a sábado quedan con ese horario, el domingo sigue cerrado y la agenda muestra los huecos

#### Scenario: Sin escoger otros días
- **WHEN** cambia el lunes y no marca otros días
- **THEN** solo cambia el lunes
