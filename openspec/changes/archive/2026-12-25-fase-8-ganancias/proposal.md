## Why

El barbero no sabe cuánto hizo en la semana o en el mes sin sumar a mano. La app ya tiene cada cita hecha con su precio: solo falta mostrar la cuenta.

## What Changes

- **Pantalla Ganancias** con vistas de Día, Semana y Mes, y flechas para ver periodos anteriores.
- **Total** del periodo y cuánto subió o bajó frente al anterior. Si el periodo va en curso, se compara con el anterior hasta la misma altura.
- **Barras** por día en la semana y por semana en el mes.
- **Cuatro datos:** servicios, ticket promedio, día más fuerte y cuántos no asistieron.
- Los números se actualizan solos al marcar una cita como hecha o deshacerla.

### Fuera de este cambio

- Gastos, propinas, descuentos, métodos de pago y ventas de productos.
- Exportar o compartir las ganancias, y ponerse metas.
- Desglose por servicio o por cliente.
- Rangos de fechas escogidos a mano y vista de año.
- Plata esperada de las citas que todavía no se hacen.
- Tocar una barra para abrir ese día o esa semana.

## Capabilities

### New Capabilities

- `ganancias`: qué cuenta como ganancia, cómo se resume por día, semana y mes, y cómo se compara con el periodo anterior.

### Modified Capabilities

Ninguna.

## Impact

- **Código:** `frontend/src/features/earnings/`. El cálculo de periodos y la navegación del Calendario pasan a `shared/`, para usarlos en las dos pantallas sin cambiar cómo funciona el Calendario.
- **Base de datos:** sin migraciones. Se leen las citas con los permisos que ya existen.
- **Dependencias:** ninguna nueva. Las barras se hacen con HTML y CSS.
