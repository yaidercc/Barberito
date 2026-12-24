## Context

El front tiene los colores de la marca, la franja de poste, la validación del `.env` y el cliente de Supabase, que todavía nadie usa. Todas las librerías de esta fase ya están instaladas. El registro está cerrado en Supabase desde la fase 1.

Comprobado contra el Supabase local antes de diseñar:

| Situación | Qué pasa |
|---|---|
| Consulta sin red | `supabase-js` reintenta solo y falla a los 7 s, con `status: 0` |
| Abrir sin red con el token vencido | Tarda 25 s y avisa "sin sesión", aunque la sesión sigue guardada |
| Cerrar sesión sin red (`scope: 'local'`) | Borra la sesión del dispositivo, aunque devuelve un error |
| Texto crema sobre el botón rojo | Contraste 3,86: no llega al mínimo de 4,5. En blanco es 4,57 |

## Goals / Non-Goals

**Goals:**
- Que las fases 4 a 8 solo agreguen pantallas, sin tocar sesión, rutas ni manejo de errores.
- Que cambiar Supabase por otro backend toque solo los archivos `*.api.ts` y `shared/lib/`.

**Non-Goals:**
- Una biblioteca de componentes. Solo se crea lo que usa una pantalla de esta fase.

## Decisions

### 1. Archivos

```
frontend/src/
  main.tsx
  app/
    router.tsx            rutas
    providers.tsx         franja, React Query y sesión
    AppLayout.tsx         pantalla actual y barra
    TabBar.tsx
    NotFoundPage.tsx, ErrorPage.tsx
  features/
    auth/
      api/auth.api.ts     getSessionUserId, onSessionChange, signIn, signOut
      components/RequireAuth.tsx
      context/            AuthProvider.tsx, auth-context.ts
      hooks/useAuth.ts
      pages/LoginPage.tsx
    barber/               api/barber.api.ts, hooks/useBarber.ts
    today/pages/TodayPage.tsx
    calendar/pages/CalendarPage.tsx
    earnings/pages/EarningsPage.tsx
    settings/pages/SettingsPage.tsx
  shared/
    lib/                  errors.ts, dates.ts, query-client.ts, query-keys.ts
    ui/                   Button, TextField, Spinner, ErrorState, EmptyState, PageHeader
```

Todas las features usan las mismas carpetas: `pages/`, `components/`, `hooks/`, `context/`, `api/` y `lib/` (funciones puras). Solo se crean las que tengan archivos.

`App.tsx` y su test se borran: eran provisionales. La franja va en `providers.tsx`, para que salga en todas las pantallas, incluidas las de carga y error.

### 2. Rutas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/`, `/app` | Redirigen a `/app/hoy` | — |
| `/login` | Inicio de sesión | Con sesión, redirige |
| `/app/hoy`, `/app/calendario`, `/app/ganancias`, `/app/ajustes` | Panel | `RequireAuth` |
| `*` | No encontrada | Público |

`RequireAuth` guarda la ruta pedida en el estado de la navegación, no en la URL. Así un enlace externo no puede decidir a dónde se llega después de entrar.

`TabBar` usa `NavLink`, que pone `aria-current="page"` en la opción actual.

### 3. Sesión

`AuthProvider` tiene cuatro estados: `loading`, `signed-in`, `signed-out` y `error` (no se pudo comprobar).

- Al abrir llama `getSession()`, que sí distingue "no hay sesión" de "no hay red". El evento inicial de `onAuthStateChange` no los distingue, así que se ignora; los demás eventos sí actualizan el estado.
- En `loading` y `error`, `AuthProvider` muestra la carga o `ErrorState` con "Reintentar" en vez de la app. Así las pantallas solo distinguen si hay sesión o no. También reintenta cuando el navegador avisa que volvió la conexión.
- Si `navigator.onLine` es `false` mientras comprueba, el aviso sale de inmediato, sin esperar los 25 s.
- Quien cierra sesión a propósito y vuelve a entrar llega a Hoy, no a Ajustes.
- Al cerrar sesión o cambiar de usuario se vacía la caché de React Query.
- `signOut` usa `scope: 'local'`. El valor por defecto cierra la sesión en todos los dispositivos. Su error se ignora, porque la sesión local ya se borró.

### 4. Datos

Componente → hook → `<feature>.api.ts` → `supabase`. `auth.api.ts` es el único que usa `supabase.auth`.

```ts
useBarber(): UseQueryResult<Barber, AppError>  // Pick de id, name, shop_name, timezone, slot_interval_min
```

El perfil casi no cambia, así que se guarda en caché durante toda la sesión. React Query va con `retry: false`: `supabase-js` ya reintenta las lecturas, y sumar los dos haría esperar unos 30 s antes de ver el error. También lleva `networkMode: 'always'`: por defecto deja las consultas en pausa sin red, y la pantalla se quedaría cargando para siempre.

### 5. Errores

```ts
class AppError extends Error { code: string }
toAppError(error: unknown, status?: number): AppError
unwrap<T>(response: { data: T; error: unknown; status: number }): T  // lanza AppError
```

| Origen | `code` | Mensaje |
|---|---|---|
| `P0001` | El de `message` | El de `details` |
| `23P01` | `SLOT_TAKEN` | Ese horario ya no está disponible |
| `42501` | `UNAUTHORIZED` | No tienes permiso |
| `PGRST116` (no hay fila) | `NOT_FOUND` | No encontramos ese registro |
| Auth `invalid_credentials` | `INVALID_CREDENTIALS` | Correo o contraseña incorrectos |
| Auth `over_request_rate_limit` | `TOO_MANY_ATTEMPTS` | Demasiados intentos. Espera un momento e intenta de nuevo |
| `status` 0 | `NETWORK` | Sin conexión. Revisa tu internet e intenta de nuevo |
| Otro | `UNKNOWN` | Algo salió mal, intenta de nuevo |

La falta de red se detecta por el `status` y no por el texto, que cambia en cada navegador.

### 6. Pantallas

- **Login:** título "Barber App" y formulario con `react-hook-form` y `zod`. Los campos llevan `autocomplete="username"` y `autocomplete="current-password"`. La contraseña solo se valida como obligatoria: el mínimo de 8 aplica al cambiarla.
- **Hoy:** fecha y un estado vacío "Aquí verás tus citas del día".
- **Calendario y Ganancias:** título y un estado vacío.
- **Ajustes:** nombre, barbería y "Cerrar sesión".

Contraste: texto **blanco** en los botones rojos, borde `faint` en los campos (`line` casi no se ve sobre el fondo) y `muted` en vez de `faint` para texto pequeño sobre tarjetas.

### 7. Tests

Con Vitest y Testing Library, simulando los `*.api.ts`: `errors`, `dates`, sesión y rutas, login, y barra. `vite.config.ts` define un `.env` falso para los tests, para que nunca lleguen a una base real ni dependan de `.env.local`.

Lo que depende de Supabase o del navegador (entrar de verdad, recargar, quedarse sin red, medidas a 390 px) se verifica en el navegador con la cuenta demo.

### 8. Diferencias con la documentación de partida

Para que Yaider las apruebe o las cambie:

1. **Sin registro**, como ya decidió: no hay `/registro` ni el error `EMAIL_TAKEN`.
2. **Las piezas compartidas se crean cuando se usen.** El plan pedía aquí Sheet, Tabs, Badge, Toast, Card, Skeleton, `money`, `phone` e `intervals`, pero ninguna pantalla de esta fase los usa. Pasan a la fase 4, que es su primer uso, salvo `phone`, que va con WhatsApp en la 7. La fase 4 queda más grande a cambio de no adivinar cómo deben ser.
3. **Sin botón de micrófono todavía.** El plan pedía uno sin función, y un botón que no hace nada confunde. Llega en la fase 5.
4. **Dos mensajes nuevos:** sin conexión y demasiados intentos. Antes caían en "Algo salió mal".
5. **Cerrar sesión solo afecta a ese dispositivo.**

## Risks / Trade-offs

- [Si el barbero olvida la clave, no puede recuperarla solo] → Aceptado en el MVP: hay una sola cuenta y la cambia el administrador.
- [Las rutas protegidas del front se pueden saltar con las herramientas del navegador] → Solo se vería una pantalla vacía. Los datos los protege RLS.
- [Cambiar un color o un tamaño puede romper el contraste o los 48 px sin que un test lo note] → Se miden en el navegador al cerrar la fase.
