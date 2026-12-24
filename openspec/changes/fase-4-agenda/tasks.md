## 1. Base

- [x] 1.1 Crear una migración que reemplace `available_slots` según la decisión 4. Verificar en `available_slots.test.sql` los escenarios nuevos de `disponibilidad`, y que los anteriores siguen pasando. Commit: `feat(db): use appointment duration when moving`
- [x] 1.2 Crear `intervals.ts` y `money.ts`, y ampliar `dates.ts`. Verificar con tests los formatos de `identidad-visual` y las conversiones de zona horaria. Commit: `feat(frontend): add interval, money and time helpers`
- [x] 1.3 Crear `Sheet`, `Toast`, `Tabs`, `Chip`, `IconButton`, `useNow` y `useDebouncedValue`. Verificar con tests el cierre de paneles, que no se pierde lo escrito, el aviso con "Deshacer" y el cambio de minuto. Commit: `feat(ui): add sheet, toast and tabs`

## 2. Agenda

- [x] 2.1 Crear `buildAgenda`. Verificar con tests todos los escenarios de "Línea de tiempo de un día", el hueco en curso, el resumen y un rango de 7 días. Commit: `feat(agenda): build free/busy timeline`
- [x] 2.2 Crear los archivos de `api/` y `useAgenda`. Verificar con tests que el rango local se pide en UTC y que un cambio actualiza la agenda. Commit: `feat(agenda): load agenda data`
- [ ] 2.3 Crear `DayTimeline` con sus filas y la pantalla Hoy completa. Verificar con tests los escenarios de "Contenido de la línea de tiempo", "Resumen de hoy" y "Agenda al día". Commit: `feat(today): show next client and day timeline`

## 3. Citas

- [x] 3.1 Crear `useServices`, `useClientSearch` y `ClientPicker`. Verificar con tests los escenarios de "Escoger el cliente en el formulario". Commit: `feat(clients): add client picker`
- [x] 3.2 Crear `SlotPicker` y `AppointmentFormSheet` para agendar, y abrirlo desde los huecos. Verificar con tests los escenarios de "Formulario para agendar". Commit: `feat(agenda): add booking form`
- [ ] 3.3 Crear `AppointmentSheet` con sus acciones, el botón ✓ y "Deshacer". Verificar con tests los escenarios de "Detalle y acciones de una cita" y "Deshacer un cambio de estado". Commit: `feat(agenda): add appointment actions with undo`
- [x] 3.4 Agregar "Mover" al formulario. Verificar con tests que envía el servicio solo si cambió y que ofrece la hora actual de la cita. Commit: `feat(agenda): reschedule appointments`

## 4. Calendario

- [ ] 4.1 Crear `CalendarPage` con pestañas, flechas, "Hoy", la vista en la dirección y la vista de día. Verificar con tests los escenarios de "Navegar el calendario". Commit: `feat(calendar): add day view and navigation`
- [ ] 4.2 Crear `week-layout` y `WeekView`. Verificar con tests los escenarios de "Vista de semana". Commit: `feat(calendar): add week view`
- [ ] 4.3 Crear `MonthView`. Verificar con tests los escenarios de "Vista de mes" y meses que empiezan en lunes y en domingo. Commit: `feat(calendar): add month view`
- [ ] 4.4 Crear `TimeOffFormSheet` y `TimeOffSheet`. Verificar con tests los escenarios de "Bloquear tiempo desde la app". Commit: `feat(agenda): block and unblock time`

## 5. Cierre de la fase

- [ ] 5.1 Verificar que `npm run db:reset`, `npm run db:test`, y en `frontend/` `npm run lint`, `npm run format:check`, `npm run build` y `npm test` pasan
- [ ] 5.2 Verificar en el navegador a 390 px, con la cuenta demo y la versión de producción: Hoy con siguiente cliente y huecos; agendar tocando un hueco; una hora ocupada da "Ese horario ya no está disponible"; marcar "Hecho" sube "Ganado hoy"; cancelar y deshacer; mover; agendar fuera de horario; bloquear y quitar el bloqueo; y las tres vistas del calendario
- [ ] 5.3 Medir en el navegador los tamaños para tocar, el contraste, el foco con teclado y que no hay desplazamiento horizontal en todas las pantallas y paneles. Recargar los datos demo al final
