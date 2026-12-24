## Why

La base de datos ya sabe agendar, pero la app solo muestra una página provisional. Esta fase deja lista la entrada del barbero y la estructura que usarán todas las pantallas, para que la fase 4 se dedique solo a la agenda.

## What Changes

- **Inicio de sesión** con correo y contraseña. No hay registro.
- **Sesión recordada:** el barbero no vuelve a escribir su clave cada vez que abre la app.
- **Panel con cuatro pantallas:** Hoy, Calendario, Ganancias y Ajustes, con una barra fija abajo. Sin sesión no se puede entrar.
- **Hoy** muestra la fecha. **Ajustes** muestra el nombre, la barbería y el botón de cerrar sesión. El resto del contenido llega en su fase.
- **Errores en español** para cualquier fallo, incluida la falta de conexión.

### Fuera de este cambio

- Registro y recuperación de contraseña. Si el barbero olvida la clave, la cambia el administrador.
- La agenda (fase 4), la voz (fase 5), editar los ajustes (fase 6) y las ganancias (fase 8).
- Instalar la app en el celular (fase 9).
- Las piezas compartidas que ninguna pantalla usa todavía. Se crean en la fase que las necesite.

## Capabilities

### New Capabilities

- `navegacion`: qué pantallas hay, quién puede verlas y cómo se pasa de una a otra.

### Modified Capabilities

- `cuentas`: se agregan la pantalla de inicio de sesión, la sesión recordada y cerrar sesión.
- `identidad-visual`: se agregan la facilidad de uso en el celular, las fechas y los mensajes de error.

## Impact

- **Código:** `frontend/src/` (`app/`, `features/`, `shared/`) y `frontend/vite.config.ts`. Se reemplaza la página provisional `App.tsx`.
- **Base de datos:** no cambia.
- **Dependencias:** ninguna nueva; las que se usan están instaladas desde la fase 0.
