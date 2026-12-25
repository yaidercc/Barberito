## 1. Texto

- [ ] 1.1 Crear `confirmation-text.ts` y el formato de fecha sin coma en `dates.ts`. Verificar con tests los escenarios de "Contenido del texto". Commit: `feat(confirmation): build confirmation text`

## 2. Dónde se copia

- [ ] 2.1 Crear `CopyConfirmationButton` y `ManualCopy`, y agregar el botón al detalle de una cita `BOOKED`. Si falla el portapapeles, mostrar el texto en pantalla, seleccionable, para copiarlo a mano. Verificar con un test que al fallar (rechazo y `navigator.clipboard` inexistente) sale el texto completo, se selecciona al enfocarlo y no sale "Copiado". Verificar también con tests los escenarios de "Copiar la confirmación" y los nuevos del detalle, que usa el precio de la cita y que no incluye teléfono ni notas. Commit: `feat(agenda): copy confirmation from appointment`
- [ ] 2.2 Devolver `{ id, price }` al crear una cita y agregar el botón a "Cita agendada". Verificar con un test que se copia el texto de la cita recién creada. Commit: `feat(agenda): copy confirmation after booking`
- [ ] 2.3 Permitir varias acciones en los avisos (`actions`) y actualizar sus usos. Verificar que los tests que ya existen de "Deshacer" (`AppointmentSheet`, `time-off`, `ServicesSection`, `VoiceSheet` y `overlays`) pasan sin cambiar lo que comprueban; en `overlays` solo cambia cómo se crea el aviso, de `action` a `actions`. Verificar también que un aviso sin acciones se ve igual, que se cierra al tocar una acción y que un test nuevo cubre dos acciones. Commit: `refactor(ui): support several toast actions`
- [ ] 2.4 Agregar "Copiar confirmación" al aviso de la voz. Verificar con tests los escenarios de "Aviso después de agendar", incluido deshacer después de copiar y el panel con el texto si falla el portapapeles. Commit: `feat(voice): copy confirmation after booking`

## 3. Ajustes

- [ ] 3.1 Quitar la dirección de Ajustes y de `Barber`, y mostrar `ConfirmationPreview` con una cita de ejemplo. Verificar con tests los escenarios de `cuentas`. Commit: `feat(settings): preview confirmation text`

## 4. Cierre de la fase

- [ ] 4.1 Corregir en `CLAUDE.md` y `README.md` las menciones a la imagen y quitar su mockup del `README.md`. Verificar que los dos describen un texto que se copia. Commit: `docs: describe text-only confirmation`
- [ ] 4.2 Verificar que en `frontend/` pasan `npm run lint`, `npm run format:check`, `npm run build` y `npm test`
- [ ] 4.3 Verificar en el navegador a 390 px, con la cuenta demo: copiar desde los tres lugares y pegar el resultado, una cita movida, la vista previa, el texto para copiar a mano con el portapapeles bloqueado, y "Deshacer" en los cuatro avisos que ya existían. Revisar tamaños para tocar, contraste, foco con teclado y que no hay desplazamiento horizontal
- [ ] 4.4 Prueba de Yaider en un celular: copiar la confirmación y pegarla en un chat de WhatsApp, con emojis y negritas
