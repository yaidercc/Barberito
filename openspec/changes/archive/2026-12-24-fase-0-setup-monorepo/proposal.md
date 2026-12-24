## Why

El repo solo tiene specs y mockups: no hay dónde escribir código ni una base de datos local para probarlo. Esta fase deja el entorno funcionando, para que las siguientes se dediquen a construir la app y no a configurar herramientas.

## What Changes

- **Supabase local:** configuración inicial, con login por correo sin confirmación y contraseñas de mínimo 8 caracteres.
- **App web en `frontend/`:** proyecto con React y TypeScript estricto que muestra una página provisional con la franja de poste y el título "Barber App".
- **Diseño base:** colores y tipografías del diseño, listos para usarse en todas las pantallas.
- **Conexión con Supabase:** cliente único y tipado, con un error claro si faltan las variables de entorno.
- **Calidad:** lint, formato, tests y build con un comando cada uno.
- **Librerías base** instaladas, para que las fases siguientes no tengan que agregarlas.
- **README:** guía de instalación desde cero.

### Fuera de este cambio

- Tablas, permisos (RLS), funciones SQL y datos demo (fases 1 y 2).
- Rutas, pantallas de login y registro, menú inferior y componentes compartidos (fase 3).
- Función de voz (fase 5), PWA y despliegue (fase 9).
- Crear el proyecto de Supabase en la nube o subir algo a GitHub.
- Integración continua (CI): no está en el plan del MVP.

## Capabilities

### New Capabilities

- `identidad-visual`: marca, colores, tipografía e idioma comunes a todas las pantallas.
- `cuentas`: reglas de registro e inicio de sesión con correo y contraseña. Aquí solo las que dependen de la configuración; las pantallas llegan en la fase 3.

### Modified Capabilities

Ninguna.

## Impact

- **Archivos nuevos:** `package.json` y `package-lock.json` en la raíz, `supabase/config.toml` y todo `frontend/`.
- **Archivos que cambian:** `README.md` (instalación).
- **Dependencias:** Supabase CLI en la raíz y las librerías del front. La lista con versiones está en `design.md`.
- **Tu máquina:** Docker descarga las imágenes de Supabase la primera vez. Se usan los puertos 54321 a 54324 y 5173, que hoy están libres.
