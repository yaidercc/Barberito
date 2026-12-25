## 1. Base

- [x] 1.1 Ampliar `Barber` con `address` y `confirmation_note`, y crear `updateBarber` y `useUpdateBarber`. Verificar con un test que al guardar cambia el perfil en la caché y se vuelven a pedir las horas libres. Commit: `feat(barber): update profile`
- [x] 1.2 Crear `SettingsCard`, `Switch` y `TextArea`. Verificar con tests su nombre accesible, su error asociado y el uso con teclado. Commit: `feat(ui): add switch, text area and settings card`

## 2. Servicios

- [ ] 2.1 Mover `service-color.ts` a `services/lib`. Verificar que `npm run lint`, `npm run build` y `npm test` pasan sin otros cambios. Commit: `refactor(services): own service colors`
- [ ] 2.2 Crear `service-schema.ts`, `useAllServices`, `useSaveService`, `ServicesSection` y `ServiceFormSheet` para agregar y editar. Verificar con tests los escenarios de "Administrar servicios desde Ajustes". Commit: `feat(services): add and edit services`
- [ ] 2.3 Agregar desactivar con "Deshacer" y activar. Verificar con tests los escenarios de "Desactivar y activar desde Ajustes". Commit: `feat(services): deactivate and restore services`

## 3. Horario

- [ ] 3.1 Crear `day-hours.ts`. Verificar con tests la conversión de ida y vuelta, bloques que se tocan, tres bloques, medianoche y cada error. Agregar a `clients_and_hours.test.sql` un bloque que termina a las `24:00`. Commit: `feat(settings): convert blocks to day hours`
- [ ] 3.2 Crear `working-hours.api.ts`, sus hooks, `WorkingHoursSection` y `DayHoursSheet`. Verificar con tests los escenarios de "Editar el horario desde Ajustes" y "Aplicar un horario a varios días". Commit: `feat(settings): edit weekly schedule`

## 4. Perfil y preferencias

- [ ] 4.1 Crear `SlotIntervalSection`. Verificar con tests los escenarios "Cambiar a 30 minutos" y "Falla el cambio". Commit: `feat(settings): choose slot interval`
- [ ] 4.2 Crear `ConfirmationSection` y `ConfirmationFormSheet`. Verificar con tests los escenarios de "Datos de la confirmación desde Ajustes". Commit: `feat(settings): edit address and confirmation note`
- [ ] 4.3 Crear `ProfileSection` y `ProfileFormSheet`, y dejar `SettingsPage` con las secciones en el orden del diseño. Verificar con tests los escenarios de "Editar el perfil desde Ajustes" y que se puede cerrar sesión aunque todo falle. Commit: `feat(settings): edit profile`

## 5. Cierre de la fase

- [ ] 5.1 Verificar que `npm run db:reset`, `npm run db:test`, y en `frontend/` `npm run lint`, `npm run format:check`, `npm run build` y `npm test` pasan
- [ ] 5.2 Verificar en el navegador a 390 px, con una cuenta local nueva sin servicios ni horario, el "Hecho cuando" de la fase: crear servicios, configurar de lunes a sábado con almuerzo, y ver que Hoy, el Calendario, el formulario y la voz lo reflejan de inmediato
- [ ] 5.3 Verificar en el navegador con la cuenta demo: subir un precio no cambia las citas existentes, desactivar y deshacer, cerrar un día con citas, cambiar el intervalo, y cambiar la dirección, la nota y el perfil
- [ ] 5.4 Medir los tamaños para tocar, el contraste, el foco con teclado y que no hay desplazamiento horizontal en Ajustes y sus paneles. Recargar los datos demo al final
