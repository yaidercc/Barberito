# identidad-visual Specification

## Purpose

Define la marca, los colores, la tipografía, el idioma, los controles y los mensajes de error comunes a todas las pantallas, para que la app se vea como una sola y se lea bien en el celular.

## Requirements

### Requirement: Franja de poste de barbero
Toda pantalla SHALL mostrar en el borde superior una franja diagonal de 6 px de alto con los colores del poste de barbero, en el orden rojo, crema, azul y crema.

#### Scenario: Abrir la app
- **WHEN** el barbero abre la app
- **THEN** ve la franja de poste a todo el ancho, en el borde superior de la pantalla

#### Scenario: La franja es decorativa
- **WHEN** un lector de pantalla recorre la página
- **THEN** no anuncia la franja

### Requirement: Tema oscuro de la marca
La app SHALL usar fondo oscuro (`#1A1918`) y texto principal crema (`#F3EBDD`), sin depender del tema claro u oscuro del dispositivo.

#### Scenario: Celular en tema claro
- **WHEN** el barbero abre la app en un celular configurado en tema claro
- **THEN** la app se ve con fondo oscuro y texto crema

### Requirement: Tipografía de la marca
Los títulos SHALL mostrarse en Bebas Neue y el resto del texto en Inter. Si las fuentes no cargan, el texto MUST seguir siendo legible con una fuente del sistema.

#### Scenario: Título de la página inicial
- **WHEN** la página inicial termina de cargar con conexión
- **THEN** el título "Barber App" se muestra en Bebas Neue

#### Scenario: Las fuentes no cargan
- **WHEN** las fuentes externas no están disponibles
- **THEN** los textos se muestran con una fuente del sistema

### Requirement: Uso en celular
La app SHALL poder usarse en pantallas desde 390 px de ancho sin desplazamiento horizontal.

#### Scenario: Celular de 390 px
- **WHEN** la app se abre en una pantalla de 390 px de ancho
- **THEN** todo el contenido cabe a lo ancho, sin desplazamiento horizontal

### Requirement: Idioma español
La app SHALL mostrar sus textos en español y declarar el español como idioma de la página.

#### Scenario: Idioma declarado
- **WHEN** el navegador o un lector de pantalla consulta el idioma de la página
- **THEN** recibe español

### Requirement: Controles fáciles de tocar y de leer
Los botones, enlaces de navegación y campos SHALL medir al menos 48 px de alto y poder usarse con teclado, con el foco visible. En la vista de semana, el alto de cada bloque representa su duración, así que puede ser menor si la misma acción está en la vista de día con un control de 48 px. El texto MUST tener un contraste mínimo de 4,5 a 1 con su fondo; en títulos y números grandes basta 3 a 1. Un botón que solo tiene ícono MUST tener nombre para lectores de pantalla.

#### Scenario: Tocar un botón
- **WHEN** se mide un botón, un campo o una opción de la barra
- **THEN** su zona táctil tiene al menos 48 px de alto

#### Scenario: Cita corta en la semana
- **WHEN** se mide una cita de 20 minutos en la vista de semana
- **THEN** tiene al menos 24 px de alto, y en la vista de día la misma cita tiene al menos 48 px

#### Scenario: Botón principal
- **WHEN** se mide el contraste del texto de un botón rojo
- **THEN** es de al menos 4,5 a 1

#### Scenario: Error en un campo
- **WHEN** un campo tiene un error
- **THEN** el mensaje aparece junto al campo y un lector de pantalla lo asocia con él

### Requirement: Fechas en español
Las fechas SHALL mostrarse en español y en la zona horaria del barbero, con la primera letra en mayúscula cuando van solas como encabezado.

#### Scenario: Fecha larga
- **WHEN** se muestra el 22 de diciembre de 2026 como encabezado
- **THEN** se lee "Martes, 22 de diciembre"

### Requirement: Mensajes de error en español
La app SHALL explicar cada error en español y MUST NOT mostrar textos técnicos.

#### Scenario: Regla de la agenda
- **WHEN** una operación se rechaza con un código propio, como `SLOT_TAKEN`
- **THEN** se muestra el mensaje en español que envía la base de datos

#### Scenario: Cruce detectado al guardar
- **WHEN** la base de datos rechaza una cita por cruzarse con otra, sin un código propio
- **THEN** se muestra "Ese horario ya no está disponible"

#### Scenario: Sin permiso
- **WHEN** la base de datos rechaza una operación por falta de permiso
- **THEN** se muestra "No tienes permiso"

#### Scenario: Sin conexión
- **WHEN** no se puede llegar al servidor
- **THEN** se muestra "Sin conexión. Revisa tu internet e intenta de nuevo"

#### Scenario: Error desconocido
- **WHEN** ocurre un error que la app no reconoce
- **THEN** se muestra "Algo salió mal, intenta de nuevo"

### Requirement: Formatos de hora, duración y plata
Las horas SHALL mostrarse en formato de 12 horas y en la zona del barbero, las duraciones en horas y minutos, y la plata en pesos sin decimales.

#### Scenario: Hora
- **WHEN** se muestra una cita de las 16:00
- **THEN** se lee "4:00 p. m."

#### Scenario: Duración
- **WHEN** se muestran 90, 60 y 45 minutos
- **THEN** se lee "1 h 30 min", "1 h" y "45 min"

#### Scenario: Plata
- **WHEN** se muestran 25000 y 1250000 pesos
- **THEN** se lee "$25.000" y "$1.250.000"

#### Scenario: Fecha corta
- **WHEN** se muestra el 18 de noviembre de 2026 dentro de un texto
- **THEN** se lee "mié 18 nov"

### Requirement: Paneles sobre la pantalla
Los formularios y detalles que se abren sobre la pantalla SHALL poder cerrarse con un botón visible, con Esc y tocando afuera. Mientras están abiertos, el foco MUST quedarse dentro, y al cerrarlos vuelve a donde estaba.

#### Scenario: Cerrar con el teclado
- **WHEN** el barbero abre un panel y presiona Esc
- **THEN** el panel se cierra y el foco vuelve al botón que lo abrió

#### Scenario: No perder lo escrito
- **WHEN** ya escribió algo en un formulario y toca afuera por error
- **THEN** el formulario sigue abierto
