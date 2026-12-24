## 1. Esquema

- [x] 1.1 Crear la migración `init` con extensiones, enums, las seis tablas, restricciones e índices (decisiones 1 a 3). Verificar que `npm run db:reset` la aplica sin errores. Commit: `feat(db): add initial schema`
- [x] 1.2 Escribir `schema.test.sql` con los escenarios de `servicios`, `horario`, `citas` y las validaciones del perfil. Verificar que `npm run db:test` pasa. Commit: `test(db): cover schema constraints`

## 2. Registro y teléfono

- [x] 2.1 Crear la migración `auth_trigger` con `normalize_phone` y el trigger de teléfono. Verificar con `phone.test.sql` todos los escenarios de `clientes`. Commit: `feat(db): normalize client phones`
- [x] 2.2 Agregar a esa migración el trigger de registro. Verificar con tests: perfil creado, valores iniciales y rechazo si falta el nombre o la barbería. Commit: `feat(db): create barber profile on sign up`

## 3. Permisos

- [x] 3.1 Crear la migración `rls` con los permisos y políticas de la decisión 6. Verificar que `npm run db:reset` la aplica. Commit: `feat(db): add row level security`
- [x] 3.2 Escribir `rls.test.sql` con los escenarios de `privacidad`, la edición del perfil y la revisión del catálogo. Verificar que `npm run db:test` pasa y que falla si se desactiva RLS en una tabla. Commit: `test(db): cover data isolation`

## 4. Datos demo y tipos

- [x] 4.1 Crear `seed.sql` según la decisión 8. Verificar tras `npm run db:reset` que existen la cuenta, 3 servicios, 12 bloques de horario, 8 clientes, citas en los cuatro estados y un bloqueo. Commit: `feat(db): add demo seed`
- [x] 4.2 Regenerar los tipos con `npm run db:types`. Verificar que incluyen las seis tablas y que `npm run build` pasa. Commit: `chore(frontend): regenerate database types`
- [x] 4.3 Agregar la cuenta demo al `README.md`. Verificar que los datos coinciden con el seed. Commit: `docs: add demo account`

## 5. Registro cerrado (ajuste pedido por Yaider)

- [x] 5.1 Cerrar el registro en `config.toml` y actualizar el alcance en `CLAUDE.md`. Verificar por la API los escenarios de `cuentas`: registro rechazado, inicio de sesión correcto e incorrecto, y cambio de contraseña con 7 y 8 caracteres. Commit: `feat(auth): disable public sign up`

## 6. Cierre de la fase

- [x] 6.1 Verificar que `npm run db:reset` y `npm run db:test` pasan completos, y también `npm run lint`, `npm run build` y `npm test` en `frontend/`
- [x] 6.2 Verificar por la API: la cuenta demo inicia sesión y lee sus citas con cliente y servicio; sin sesión no se lee nada; una cuenta nueva tiene su perfil y no ve los datos demo; una cuenta sin nombre se rechaza. Borrar la cuenta de prueba
- [x] 6.3 Verificar que Studio abre y muestra el barbero demo, sus servicios, su horario y sus citas
