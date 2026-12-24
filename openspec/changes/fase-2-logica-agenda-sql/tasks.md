## 1. Horas libres

- [x] 1.1 Crear la migración `scheduling_functions` con `_raise_app_error`, `_working_ranges`, `_compute_slots` y `available_slots`, con sus permisos y comentarios. Verificar con `available_slots.test.sql` todos los escenarios de `disponibilidad`. Commit: `feat(db): compute available slots`

## 2. Citas

- [x] 2.1 Agregar `_slot_rejection` y `create_appointment`. Verificar con `create_appointment.test.sql` los escenarios de agendar, rechazos, permiso fuera de horario y cliente al agendar. Commit: `feat(db): add create_appointment`
- [x] 2.2 Agregar `reschedule_appointment`. Verificar con `change_appointment.test.sql` los escenarios de mover. Commit: `feat(db): add reschedule_appointment`
- [ ] 2.3 Agregar `set_appointment_status`. Verificar en el mismo archivo las 16 combinaciones de estados y el hueco ocupado. Commit: `feat(db): add set_appointment_status`

## 3. Clientes y horario

- [ ] 3.1 Agregar `search_clients`. Verificar con `clients_and_hours.test.sql` los escenarios de búsqueda. Commit: `feat(db): add client search`
- [ ] 3.2 Agregar `replace_working_hours`. Verificar en el mismo archivo los escenarios de guardar el horario. Commit: `feat(db): add replace_working_hours`

## 4. Tipos

- [ ] 4.1 Regenerar los tipos con `npm run db:types`. Verificar que incluyen las seis funciones públicas y que `npm run build` pasa. Commit: `chore(frontend): regenerate database types`

## 5. Cierre de la fase

- [ ] 5.1 Verificar que `npm run db:reset` y `npm run db:test` pasan completos, y también `npm run lint`, `npm run build` y `npm test` en `frontend/`
- [ ] 5.2 Verificar por la API con la cuenta demo: horas libres, agendar, mover, cancelar, deshacer y buscar; que los errores llegan con código y mensaje; que la cita creada se puede pedir con su cliente y servicio; y que sin sesión ninguna función se ejecuta
- [ ] 5.3 Verificar con dos solicitudes simultáneas para el mismo hueco que una queda agendada y la otra recibe `SLOT_TAKEN`. Recargar los datos demo al final
