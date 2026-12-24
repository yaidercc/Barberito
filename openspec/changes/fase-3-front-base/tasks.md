## 1. Base

- [x] 1.1 Crear `errors.ts` y `dates.ts`. Verificar con tests cada fila de la tabla de errores y las fechas en la zona del barbero, incluido el caso del celular en otra zona. Commit: `feat(frontend): add error and date helpers`
- [x] 1.2 Crear `Button`, `TextField`, `Spinner`, `ErrorState`, `EmptyState` y `PageHeader`. Verificar con tests que el error de un campo queda asociado a él y que un botón en espera no se puede tocar. Commit: `feat(ui): add shared components`

## 2. Sesión

- [x] 2.1 Crear `features/auth/api.ts`, `AuthProvider`, `useAuth`, la configuración de React Query y el `.env` falso de los tests. Verificar con tests los cuatro estados, el reintento, y que la caché se vacía al salir o cambiar de usuario. Commit: `feat(auth): add session provider`
- [x] 2.2 Crear `LoginPage`. Verificar con tests todos los escenarios de "Pantalla de inicio de sesión". Commit: `feat(auth): add login page`

## 3. Panel

- [x] 3.1 Crear el router, `RequireAuth`, `AppLayout`, `TabBar`, las páginas de error y las cuatro pantallas con su título, y borrar `App.tsx`. Verificar con tests los escenarios de `navegacion` sobre sesión, barra, dirección inexistente y fallo inesperado. Commit: `feat(app): add protected routes and tab bar`
- [x] 3.2 Crear `useBarber`, y con él la fecha de Hoy y el perfil y "Cerrar sesión" en Ajustes. Verificar con tests los escenarios de carga, fallo, reintento y cierre de sesión. Commit: `feat(app): show barber profile and sign out`

## 4. Cierre de la fase

- [ ] 4.1 Verificar que `npm run lint`, `npm run format:check`, `npm run build` y `npm test` pasan en `frontend/`, y que `npm run db:test` sigue pasando
- [ ] 4.2 Verificar en el navegador a 390 px con la cuenta demo: entrar, recargar sin perder la sesión, recorrer las cuatro pantallas, cerrar sesión y usar el botón atrás; y sin red: entrar, abrir con la sesión vencida y cerrar sesión
- [ ] 4.3 Medir en el navegador, en Login y en el panel, que los controles tienen al menos 48 px de alto, que los textos cumplen el contraste, que el foco se ve al usar el teclado y que no hay desplazamiento horizontal
