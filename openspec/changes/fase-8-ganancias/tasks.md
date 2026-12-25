## 1. Piezas compartidas

- [x] 1.1 Mover `getPeriod` a `shared/lib/period.ts` y los parámetros de la dirección a `usePeriodParams`, y sacar `PeriodHeader` de `CalendarPage`. Verificar que los tests del Calendario pasan sin cambiar lo que comprueban. Commit: `refactor(calendar): share period navigation`
- [x] 1.2 Agregar `formatShortMoney` a `money.ts`. Verificar con tests los valores del escenario "Valores abreviados" y el paso de `k` a `M`. Commit: `feat(money): add short format`

## 2. Cuentas

- [x] 2.1 Crear `summarize.ts` con `summarize` y `groupByWeek`. Verificar con tests los escenarios de "Qué cuenta como ganancia", "Datos del periodo" y las semanas de un mes, con meses de 28, 29, 30 y 31 días. Commit: `feat(earnings): summarize done appointments`
- [ ] 2.2 Crear `compare.ts` con `comparableEnd` y `changePercent`. Verificar con tests los escenarios de "Comparación con el periodo anterior". Commit: `feat(earnings): compare with previous period`

## 3. Pantalla

- [ ] 3.1 Crear `earnings.api.ts` y `useEarnings`, e invalidar las ganancias desde `useAgendaRefresh`. Verificar con tests que se pide cada periodo por separado, que marcar una cita como hecha actualiza el total y que un fallo del periodo anterior no tapa el actual. Commit: `feat(earnings): load earnings`
- [ ] 3.2 Armar `EarningsPage` con el encabezado, `EarningsTotal` y `EarningsStats`. Verificar con tests los escenarios de "Escoger el periodo", el periodo vacío y el error con "Reintentar". Commit: `feat(earnings): show totals by period`
- [ ] 3.3 Crear `EarningsBars` para la semana y el mes. Verificar con tests los escenarios de "Barras del periodo". Commit: `feat(earnings): add period bars`

## 4. Cierre de la fase

- [ ] 4.1 Verificar que en `frontend/` pasan `npm run lint`, `npm run format:check`, `npm run build` y `npm test`
- [ ] 4.2 Verificar que los totales de día, semana y mes coinciden con una consulta SQL directa en la base local. Pedir permiso a Yaider antes de recargar los datos demo, porque borra lo que haya
- [ ] 4.3 Verificar en el navegador a 390 px: las tres vistas, periodos anteriores, uno vacío, marcar y deshacer una cita, y que el Calendario sigue igual. Revisar tamaños para tocar, contraste, foco con teclado y que no hay desplazamiento horizontal
