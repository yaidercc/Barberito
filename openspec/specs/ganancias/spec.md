# ganancias Specification

## Purpose
Le dice al barbero cuánto ganó en el día, la semana o el mes, y si va mejor o peor que antes, sin que tenga que sumar nada.

## Requirements

### Requirement: Qué cuenta como ganancia
Las ganancias SHALL ser la suma del precio de las citas `DONE`, con el precio guardado en cada cita. Cada cita MUST contar en el día en que empieza, en la zona horaria del barbero. Las citas `BOOKED`, `NO_SHOW` y `CANCELLED` no suman.

#### Scenario: Solo citas hechas
- **WHEN** en el día hay una cita `DONE` de $25.000, una `BOOKED` de $35.000, una `NO_SHOW` y una `CANCELLED`
- **THEN** el total es $25.000

#### Scenario: Cita de noche
- **WHEN** una cita hecha empieza el lunes a las 8:00 p. m. en Bogotá, que en UTC ya es martes
- **THEN** suma en el lunes

#### Scenario: Cambia el precio del servicio
- **WHEN** el barbero sube el precio de un servicio
- **THEN** lo ganado antes no cambia

#### Scenario: Igual que en Hoy
- **WHEN** compara "Ganado hoy" de la pantalla Hoy con la vista de Día de hoy
- **THEN** es el mismo valor

#### Scenario: Datos de otro barbero
- **WHEN** otro barbero tiene citas hechas en las mismas fechas
- **THEN** no suman

### Requirement: Escoger el periodo
La pantalla SHALL tener vistas de Día, Semana y Mes, flechas para cambiar de periodo y un botón "Hoy". Abre en la semana actual. La semana va de lunes a domingo. La vista y la fecha MUST quedar en la dirección de la página, y MUST NOT poder verse periodos futuros.

#### Scenario: Abrir la pantalla
- **WHEN** el barbero abre Ganancias el viernes 25 de diciembre de 2026
- **THEN** ve la semana del 21 al 27 de diciembre

#### Scenario: Periodo anterior
- **WHEN** toca la flecha anterior en la vista de Mes
- **THEN** ve el mes anterior completo, tenga 28, 29, 30 o 31 días

#### Scenario: Periodo actual
- **WHEN** ve el periodo que incluye hoy
- **THEN** la flecha siguiente no se puede usar

#### Scenario: Recargar
- **WHEN** recarga la página viendo un mes anterior
- **THEN** sigue viendo ese mes

#### Scenario: Dirección con datos inválidos
- **WHEN** la dirección trae una vista o una fecha que no existe, o una fecha futura
- **THEN** ve el periodo actual

#### Scenario: Botón atrás
- **WHEN** entra desde Hoy, cambia de periodo varias veces y usa el botón atrás
- **THEN** vuelve a Hoy

### Requirement: Comparación con el periodo anterior
La pantalla SHALL decir qué porcentaje subió o bajó el total frente al periodo anterior, redondeado y sin decimales. Si el periodo está en curso, MUST comparar con el anterior solo hasta el mismo día y la misma hora. El sentido MUST entenderse sin depender del color.

#### Scenario: Semana terminada
- **WHEN** ve una semana pasada con $560.000 y la anterior a esa tuvo $500.000
- **THEN** ve que ganó 12 % más que la semana anterior

#### Scenario: Semana en curso
- **WHEN** es martes a las 3:00 p. m., lleva $100.000, y la semana pasada tenía $80.000 hasta el martes a las 3:00 p. m. y terminó en $500.000
- **THEN** ve que va 25 % por encima de la semana pasada a esta altura, y no 80 % por debajo

#### Scenario: Mes anterior más corto
- **WHEN** es 31 de marzo y se compara con febrero
- **THEN** se compara con todo febrero

#### Scenario: Igual
- **WHEN** los dos totales son iguales
- **THEN** ve que va igual que el periodo anterior

#### Scenario: Sin ganancias antes
- **WHEN** el periodo anterior tiene $0 para comparar
- **THEN** no ve ninguna comparación

#### Scenario: Falla el periodo anterior
- **WHEN** carga el periodo que se ve, pero no el anterior
- **THEN** ve el total y los demás datos, sin comparación

### Requirement: Barras del periodo
La Semana SHALL mostrar una barra por día y el Mes una por semana, cada una con su valor abreviado y con alto proporcional a lo ganado, desde cero. El domingo sale solo si tuvo ganancias. La barra de hoy o de la semana actual y la más alta MUST distinguirse. El Día no lleva barras.

#### Scenario: Días sin ganancias
- **WHEN** el miércoles no tuvo citas hechas
- **THEN** el miércoles aparece en su lugar, sin barra

#### Scenario: Semanas de un mes
- **WHEN** ve diciembre de 2026, que empieza un martes
- **THEN** ve las semanas 1 – 6, 7 – 13, 14 – 20, 21 – 27 y 28 – 31, y su suma es el total del mes

#### Scenario: Valores abreviados
- **WHEN** las barras valen 125000, 27500, 1250000 y 800 pesos
- **THEN** dicen "125k", "27,5k", "1,25M" y "800"

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla recorre las barras
- **THEN** anuncia cada día o semana con su valor completo en pesos

#### Scenario: Celular de 390 px
- **WHEN** ve las 7 barras de una semana o las 6 de un mes en 390 px
- **THEN** los valores se leen completos, sin montarse

### Requirement: Datos del periodo
La pantalla SHALL mostrar cuántos servicios hizo, el ticket promedio (total dividido entre servicios, redondeado al peso), el día más fuerte y cuántas citas quedaron `NO_SHOW`. En la vista de Día no aparece el día más fuerte.

#### Scenario: Semana con ventas
- **WHEN** hizo 3 servicios por $25.000, $15.000 y $35.000, y una persona no asistió
- **THEN** ve 3 servicios, ticket promedio de $25.000 y 1 en "No asistieron"

#### Scenario: Día más fuerte
- **WHEN** el viernes 18 de diciembre fue el día con más ganancias
- **THEN** en la Semana ve "Viernes" y en el Mes "vie 18 dic"

#### Scenario: Empate
- **WHEN** dos días tienen el mismo valor más alto
- **THEN** ve el primero de los dos

#### Scenario: Periodo sin citas hechas
- **WHEN** no hay citas `DONE` en el periodo
- **THEN** ve $0, un mensaje que explica que cuentan las citas marcadas como "Hecho", y una raya en ticket promedio y día más fuerte

### Requirement: Ganancias al día
Los números SHALL actualizarse al cambiar el estado de una cita y al volver a la app, sin recargar.

#### Scenario: Marcar una cita como hecha
- **WHEN** marca como hecha una cita de $25.000 y abre Ganancias
- **THEN** el total ya la incluye

#### Scenario: Deshacer
- **WHEN** deshace esa cita
- **THEN** el total vuelve al valor anterior

#### Scenario: No carga
- **WHEN** no se pueden cargar los datos del periodo
- **THEN** ve el motivo y el botón "Reintentar", y puede cambiar de periodo
