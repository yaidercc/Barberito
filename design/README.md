# Diseño

Mockups del MVP (pantallas de 390 × 844 px y la imagen de confirmación de 1080 × 1350 px).

| Archivo | Pantalla |
|---|---|
| `screens/01-hoy.png` | Hoy (panel del barbero) |
| `screens/02-calendario.png` | Calendario, vista semana |
| `screens/03-ganancias.png` | Ganancias |
| `screens/04-ajustes.png` | Ajustes |
| `screens/05-reserva-cliente.png` | Reserva pública del cliente — **NO va en el MVP** (fase futura; no construirla) |
| `screens/06-confirmacion.png` | Imagen de confirmación que el barbero le manda al cliente por WhatsApp |

- Los `.png` son para mirarlos. Los `.html` son la fuente (se abren en el navegador y sirven para copiar medidas y colores).
- Los datos (nombres, precios, cifras) son **de ejemplo**.
- En los PNG los títulos salen en Inter porque se generaron sin acceso a Google Fonts. **En la app van en Bebas Neue** (ver `docs/06-frontend.md`).
- Diferencias a propósito entre mockup y MVP (manda `docs/06-frontend.md`):
  - **Hoy** y **Calendario** deben mostrar también los **huecos libres** (en el mockup solo se ven las citas).
  - El botón del **micrófono** sí va y es P0.
  - El bloque **"Bot de WhatsApp"** de Ajustes **no** va en el MVP. En su lugar va "Confirmación para clientes" (dirección y nota).
  - La pantalla `05-reserva-cliente` es de una fase futura: **no se construye**.
