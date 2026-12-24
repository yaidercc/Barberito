## 1. Edge Function

- [x] 1.1 Activar `edge_runtime`, agregar `deno` a la raíz con el comando `npm run fn:test`, y crear `functions/.env.example` y `deno.json`. Verificar que `supabase start` sirve la función y lee `functions/.env`, y que `.env` sigue fuera del repo. Commit: `chore(voice): set up edge function`
- [x] 1.2 Crear `draft.ts` y `prompt.ts`. Verificar con tests las reglas fijas de la decisión 4, el calendario de 14 días en la zona del barbero (también de noche, cuando en UTC ya es otro día) y que las instrucciones no llevan clientes ni teléfonos. Commit: `feat(voice): build prompt and validate draft`
- [x] 1.3 Crear `interpret.ts`, `handler.ts` e `index.ts`. Verificar con tests los códigos 400, 401 y 503, el tiempo límite, el cupo agotado (429), una respuesta cortada y que el registro no contiene la frase. Commit: `feat(voice): interpret phrases with Groq`
- [x] 1.4 Verificar contra la función local: sin sesión y solo con la clave pública da 401; con sesión y sin `GROQ_API_KEY` da 503
- [ ] 1.5 Crear `phrases.eval.ts` con unas 25 frases, incluidas las del spec, y correrlo contra Groq, sin pasar de 10 frases por minuto. **Necesita la `GROQ_API_KEY` de Yaider.** Verificar la meta de la decisión 9, confirmar en la respuesta de Groq el cupo diario real y anotar en el resumen los aciertos y el tiempo por frase. Commit: `test(voice): add phrase evaluation`

## 2. Reglas del front

- [ ] 2.1 Crear `match-clients.ts` y `check-slot.ts`. Verificar con tests los escenarios de "Reconocer al cliente" y los de hora libre, ocupada, bloqueada, pasada y fuera de horario. Commit: `feat(voice): match clients and check slots`
- [ ] 2.2 Crear `useSpeechRecognition`. Verificar con una API falsa: texto en vivo, silencio, "Listo", 8 segundos sin palabras, cada error de la decisión 7 y que se apaga al cerrar. Commit: `feat(voice): add speech recognition hook`
- [ ] 2.3 Hacer que `createAppointment` reciba el origen y devuelva el id, y que `AppointmentFormSheet` acepte datos iniciales. Verificar que los tests de la fase 4 siguen pasando y que el formulario se abre lleno. Commit: `feat(agenda): prefill booking form`

## 3. Panel de voz

- [ ] 3.1 Crear `VoiceButton` y `VoiceSheet` con escuchar, escribir, interpretar y errores. Verificar con tests los escenarios de "Escuchar", "Escribir en vez de hablar" y "Cuando la voz falla". Commit: `feat(voice): add voice sheet`
- [ ] 3.2 Crear `DraftCard` con cliente, servicio, fecha, hora, estado y alternativas. Verificar con tests los escenarios de "Tarjeta de confirmación" y "Reconocer al cliente". Commit: `feat(voice): add draft card`
- [ ] 3.3 Conectar confirmar, "Agendar igual", editar, agendar a mano y el aviso con "Deshacer". Verificar con tests el doble toque, la hora que se ocupa al confirmar y deshacer. Commit: `feat(voice): confirm and undo voice bookings`
- [ ] 3.4 Poner el botón en `AppLayout` y ajustar el espacio del final y el aviso. Verificar los escenarios de "Micrófono siempre a la mano". Commit: `feat(voice): show mic button in every screen`

## 4. Cierre de la fase

- [ ] 4.1 Verificar que `npm run db:reset`, `npm run db:test`, `npm run fn:test`, y en `frontend/` `npm run lint`, `npm run format:check`, `npm run build` y `npm test` pasan, y que la clave no aparece en `frontend/dist`
- [ ] 4.2 Verificar en el navegador a 390 px, con la versión de producción, la función local y la voz simulada: "Agéndame a Andrés mañana a las 4 para barba" se confirma y queda con origen `VOICE`; "Carlos a las 11" pide escoger entre los dos y marca que falta el servicio; una hora ocupada dice con quién y da 3 alternativas; deshacer; editar; sin clave ofrece agendar a mano; y sin reconocimiento de voz sale el campo de texto
- [ ] 4.3 Medir tamaños para tocar, contraste, foco con teclado y desplazamiento horizontal en cada estado del panel, y que el botón y el aviso no tapan nada. Recargar los datos demo al final
- [ ] 4.4 Prueba de Yaider hablando de verdad, en Chrome del computador, con frases propias y ruido de fondo. La prueba en el Android del barbero necesita HTTPS y queda para la fase 9
