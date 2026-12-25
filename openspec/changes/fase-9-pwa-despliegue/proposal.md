## Why

La app funciona, pero solo en el computador de Yaider. El barbero necesita abrirla desde su celular, como cualquier otra app, con sus datos reales y sin depender de ese computador.

## What Changes

- **La app se llama El barberito** en el celular, en la pestaña del navegador y en el inicio de sesión.
- **App instalable:** ícono propio, pantalla completa y abre en Hoy.
- **Abre aunque no haya internet:** la app carga y dice que no hay conexión, en vez de mostrar el error del navegador. Los datos siguen necesitando internet.
- **Caché solo de la app:** el service worker guarda únicamente los archivos de la app, nunca las respuestas de Supabase ni de la función de voz.
- **Aviso de versión nueva** con un botón para actualizar, sin recargar sola mientras el barbero escribe.
- **Pulido:** revisión de accesibilidad y de lo que se ve sin datos o con errores en todas las pantallas, incluida una cuenta recién creada.
- **Publicación:** base de datos y función de voz en Supabase, y la app en Netlify, en `https://elbarberito.netlify.app`.
- **Cuenta real del barbero**, sin datos demo.
- **Registro cerrado en producción:** los registros nuevos quedan desactivados en Supabase Auth, y se comprueba después de crear la cuenta del barbero.
- **Direcciones de Supabase Auth:** `site_url` y las URLs de redirección usan `https://elbarberito.netlify.app`, sin `localhost`.
- **Guía de operación** en el `README.md`: publicar cambios, cambiar la contraseña y sacar una copia de los datos.

### Fuera de este cambio

- Ver o agendar citas sin internet.
- Notificaciones y recordatorios.
- Tiendas de apps (Play Store y App Store).
- Dominio propio: se usa la dirección gratis de Netlify.
- Publicar automáticamente con cada commit.
- Recuperar la contraseña desde la app: la cambia Yaider.
- Copias de seguridad automáticas y planes de pago.

## Capabilities

### New Capabilities

- `instalacion`: cómo se instala la app en el celular, qué pasa al abrirla sin internet y cómo se actualiza.

### Modified Capabilities

- `cuentas`: en producción solo existe la cuenta del barbero, no la demo.
- `identidad-visual`: la app pasa a llamarse "El barberito".
- `navegacion`: cualquier pantalla se puede abrir o recargar directamente en la app publicada.

## Impact

- **Código:** `frontend/` (configuración de Vite, íconos y aviso de versión nueva) y correcciones que salgan de la revisión.
- **Configuración:** `supabase/config.toml` con los valores de producción y `netlify.toml`.
- **Base de datos:** sin migraciones nuevas. Se aplican en producción las que ya existen.
- **Dependencias:** `vite-plugin-pwa`, solo para compilar.
- **Cuentas externas:** Yaider necesita una en Supabase, otra en Netlify y una clave de Groq para producción.
