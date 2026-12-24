## Why

Es lo que más pidió el barbero: agendar sin soltar la máquina. Toca el micrófono, dice "agéndame a Juan mañana a las 4 para corte", revisa una tarjeta y confirma con un toque.

## What Changes

- **Botón de micrófono** en todas las pantallas del panel.
- **Escuchar**: la app muestra en vivo lo que va entendiendo. Si el celular no reconoce voz, se escribe o se dicta desde el teclado y lo demás funciona igual.
- **Interpretar**: una Edge Function (código que corre en el servidor de Supabase) le pasa la frase a una IA y recibe cliente, servicio, fecha, hora y notas.
- **Confirmar**: una tarjeta muestra lo entendido, si la hora está libre y, si no, con quién se cruza y hasta 3 alternativas. Lo que falta se completa con un toque. **Nunca agenda sola.**
- **Deshacer** desde el aviso, y pasar al formulario normal, ya lleno, para editar o si la voz falla.

### Fuera de este cambio

- Otras órdenes por voz: cancelar, preguntar por la agenda o bloquear tiempo.
- Transcribir el audio en un servidor propio. Se evalúa si el ruido de la barbería lo hace necesario.
- Publicar la función en producción (fase 9). Aquí corre en local.
- Enviar la confirmación por WhatsApp desde el aviso (fase 7).

## Capabilities

### New Capabilities

- `voz`: cómo agenda el barbero hablando, desde el micrófono hasta la cita confirmada.

### Modified Capabilities

- `privacidad`: se agrega qué datos salen hacia el servicio de IA y que la frase no se guarda.

## Impact

- **Código:** `supabase/functions/voice-interpret/` y `frontend/src/features/voice/`. `AppointmentFormSheet` podrá abrirse con datos ya puestos, y `createAppointment` recibirá el origen y devolverá el id de la cita.
- **Base de datos:** sin migraciones. `create_appointment` ya acepta el origen `VOICE`.
- **Dependencias:** en la función, `zod` y `@supabase/supabase-js`. En la raíz, `deno` como dependencia de desarrollo, para sus tests.
- **Configuración:** se activa `edge_runtime` en Supabase local, que es un contenedor más.
- **Secretos:** `GROQ_API_KEY` en `supabase/functions/.env`, fuera del repo. Sin ella, la app funciona y la voz avisa que no está disponible.
- **Costo:** ninguno. Se usa el plan gratis de Groq, con un cupo diario que alcanza para el uso esperado. Si se acaba, se agenda a mano.
