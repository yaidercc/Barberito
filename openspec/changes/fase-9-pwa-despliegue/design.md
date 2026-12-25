## Context

Las fases 0 a 8 están hechas y todo corre en local. No hay proyecto en la nube ni repositorio remoto.

| Situación | Consecuencia |
|---|---|
| Un proyecto nuevo en la nube no toma solo los ajustes de `config.toml` | Hay que enviarlos y comprobar que el registro quedó **cerrado**. Si no, cualquiera podría crear una cuenta |
| El perfil se crea con la cuenta y exige nombre y barbería | Una cuenta creada solo con correo y contraseña falla. Hay que enviar también esos datos |
| Supabase gratis se pausa tras una semana sin uso y no incluye copias de seguridad | Alcanza para validar, pero hay que sacar copias a mano |
| El plan gratis de Vercel es solo para uso personal, no comercial | La app es para un negocio: se publica en Netlify, cuyo plan gratis sí lo permite |
| El barbero usa Android | Se instala y se prueba con Chrome, donde funciona el reconocimiento de voz. iPhone queda con ícono y nombre, sin prueba en un equipo real |

## Goals / Non-Goals

**Goals:**
- Que el barbero use la app en su celular con datos reales.
- Que Yaider pueda publicar cambios y recuperar los datos siguiendo una guía corta.
- Que ningún dato demo ni clave secreta llegue a producción.

**Non-Goals:**
- Integración continua. Con una persona publicando, un comando basta.
- Ambiente de pruebas en la nube: para eso está el local.

## Decisions

### 1. Archivos

```
netlify.toml                      compilación, rutas y cabeceras
supabase/config.toml              + [remotes.production], comentado hasta tener el proyecto
supabase/scripts/account.mjs      crear la cuenta y cambiar la contraseña
frontend/
  vite.config.ts                  + vite-plugin-pwa (manifest y service worker)
  index.html                      título "El barberito", ícono y barra de estado de iPhone
  public/                         favicon.svg, icon-192.png, icon-512.png,
                                  icon-maskable-512.png, apple-touch-icon.png
  src/app/UpdateNotice.tsx        aviso de versión nueva
  src/features/auth/pages/LoginPage.tsx   título "El barberito"
```

### 2. App instalable

| Campo | Valor |
|---|---|
| `name` y `short_name` | `El barberito` |
| `start_url` | `/app/hoy` |
| `display` | `standalone` |
| `theme_color` y `background_color` | `#1A1918` |
| `lang` | `es-CO` |

- **Nombre:** cambia donde la app se nombra a sí misma: manifest, `<title>` y título del inicio de sesión. El texto de confirmación no tiene pie ni nombra la app (ese pie solo estaba en el mockup), así que no cambia. También cambia en el `README.md` y su banner. Los documentos internos siguen como "Barber App".
- **Ícono:** tijeras crema sobre fondo oscuro, con la franja de poste arriba. Reemplaza también al favicon, que hoy es un micrófono rojo. Los PNG se generan una vez desde el SVG y se guardan en el repo, sin agregar otra dependencia.
- **Service worker** (el programa del navegador que permite abrir sin internet): guarda solo los archivos compilados (HTML, JS, CSS e íconos). No se define ninguna regla de caché para otras direcciones (`runtimeCaching`), así que las respuestas de Supabase (datos, sesión y función `voice-interpret`) siempre van directo a la red y nunca se guardan.
- No funciona en `npm run dev`, para que en desarrollo no aparezcan versiones viejas. Se prueba con `npm run build` y `npm run preview`.

### 3. Versión nueva

Se usa el modo `prompt` del plugin: la versión nueva espera hasta que el barbero toque "Actualizar" o cierre la app por completo. La app busca versiones al abrirse y al volver a ella. El aviso va encima de la barra de navegación y no tapa los paneles abiertos.

**Alternativa descartada:** `autoUpdate`, como dice el plan. Recarga la página sola, y podría borrar una cita a medio llenar.

### 4. Supabase en producción

1. Yaider crea el proyecto en la región **East US**, cercana a Colombia, y guarda la contraseña de la base en su gestor de contraseñas.
2. `supabase login` y `supabase link`, en la terminal de Yaider.
3. `supabase db push --remote --dry-run`, revisar y luego sin `--dry-run`. Sin `--remote`, el CLI usa la base local. **Nunca** con `--include-seed`.
4. `supabase config diff`, revisar y luego `supabase config push`. El resto es igual que en local, salvo este bloque:

   ```toml
   [remotes.production]
   project_id = "<ref del proyecto>"

   [remotes.production.auth]
   enable_signup = false
   site_url = "https://elbarberito.netlify.app"
   additional_redirect_urls = ["https://elbarberito.netlify.app"]
   ```

   El sitio de Netlify se crea vacío antes de este paso, para asegurar la dirección.
5. `supabase secrets set` con una clave de Groq distinta de la local, para no compartir el cupo diario.
6. `supabase functions deploy voice-interpret`.

**Función de voz:** Supabase revisa el token antes de ejecutarla, y hay reportes de que rechaza tokens válidos en proyectos con las claves nuevas. Si pasa, se pone `verify_jwt = false` solo en esta función: el código ya comprueba que haya un usuario real, y se verifica que sin sesión responda `UNAUTHORIZED`.

### 5. Cuenta del barbero

La crea Yaider con la API de administración, desde su terminal, con `npm run account:create` (`supabase/scripts/account.mjs`). Pide la clave secreta y la contraseña sin mostrarlas ni guardarlas en el historial. Envía `name` y `shop_name`, para que se cree el perfil.

**Registro cerrado:** los registros se desactivan con la configuración, antes de crear la cuenta, y se comprueba de nuevo después de crearla. No hace falta abrirlos: la API de administración crea cuentas aunque el registro esté cerrado. Así nunca hay un momento en que un extraño pueda registrarse.

El barbero agrega sus servicios y su horario en Ajustes. Si olvida la contraseña, Yaider le pone otra con `npm run account:password`.

### 6. App en Netlify

- Se compila en el computador y se sube con `netlify-cli`, ejecutado con `npx`. No necesita repositorio remoto.
- Las dos variables públicas (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`) van en `frontend/.env.production.local`, que no se sube al repo.
- `netlify.toml` envía todas las rutas a `index.html` y evita que el navegador guarde el service worker. También impide abrir la app dentro de otra página y limita el micrófono a la app.

### 7. Quién hace cada cosa

| Paso | Quién |
|---|---|
| Crear cuentas, iniciar sesión, escribir claves y contraseñas | Yaider, en su terminal o navegador |
| Preparar archivos, simular y revisar diferencias | Claude |
| Cada cambio en producción (`db push`, `config push`, `secrets set`, `functions deploy` y publicar) | Con el OK de Yaider **en cada uno** |

Las claves secretas y las contraseñas no se pegan en la conversación.

### 8. Copias de los datos

`supabase db dump --remote --data-only` guarda los datos en un archivo. La guía recomienda hacerlo cada semana y antes de cada migración, en una carpeta **fuera del repo**, porque trae nombres y teléfonos de clientes.

### 9. Tests

- **Vitest:** el aviso aparece, actualiza al tocarlo y no recarga solo.
- **Navegador, sobre la versión compilada:** manifest e íconos, abrir sin internet, contenido de la caché y paso de una versión a otra.
- **Producción:** registro cerrado después de crear la cuenta, direcciones de Auth sin `localhost`, cuenta demo rechazada, tablas y función sin sesión, y claves secretas ausentes en los archivos publicados.
- **Celular del barbero (Android, con Chrome):** instalar, agendar por voz, y copiar y pegar la confirmación en WhatsApp.

### 10. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Netlify en vez de Vercel.** El plan permitía cualquiera de los dos, pero el gratis de Vercel no admite uso comercial.
2. **La actualización se avisa**, no se aplica sola.
3. **El favicon cambia** del micrófono a las tijeras, para que sea el mismo ícono en todas partes.
4. **La app se llama "El barberito"**, no "Barber App".
5. **La clave de la IA es `GROQ_API_KEY`.** Los docs todavía dicen `ANTHROPIC_API_KEY`, de antes de la fase 5.

## Risks / Trade-offs

- [Alguien la instala en un iPhone y la voz no funciona] → La app ya ofrece escribir o dictar con el teclado. No afecta al barbero, que usa Android.
- [Supabase pausa el proyecto si pasa una semana sin uso, por ejemplo en vacaciones] → Se reactiva desde el panel sin perder datos. Si molesta, el plan de pago no se pausa.
- [Se dañan o se borran datos sin una copia reciente] → Copia semanal a mano. El plan de pago trae copias diarias.
- [Una versión publicada sale mal] → Netlify permite volver a la anterior desde su panel. Las migraciones no se devuelven solas: por eso la copia previa.
- [El cupo gratis de Groq se acaba en el día] → La app ya lo explica y se puede agendar a mano.

## Migration Plan

Primero el sitio vacío de Netlify, luego la base, la configuración, la función, la cuenta y por último la app. Hasta que el barbero reciba la dirección, cualquier paso se puede repetir o borrar sin afectar a nadie.
