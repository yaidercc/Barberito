## MODIFIED Requirements

### Requirement: Aviso después de agendar
Después de confirmar, el sistema SHALL cerrar el panel y mostrar durante al menos 6 segundos un aviso con el cliente, el día y la hora, y los botones "Copiar confirmación" y "Deshacer".

#### Scenario: Deshacer
- **WHEN** toca "Deshacer"
- **THEN** la cita queda `CANCELLED` y su hora vuelve a estar libre

#### Scenario: Copiar la confirmación
- **WHEN** toca "Copiar confirmación" en el aviso
- **THEN** el texto de esa cita queda copiado y ve "Copiado", y todavía puede tocar "Deshacer"

#### Scenario: No se pudo copiar desde el aviso
- **WHEN** toca "Copiar confirmación" en el aviso y el navegador no permite copiar
- **THEN** se abre un panel con el texto completo, que se puede seleccionar para copiarlo a mano

#### Scenario: Aviso en un celular angosto
- **WHEN** el aviso aparece en una pantalla de 390 px
- **THEN** el mensaje y los dos botones se leen completos y se pueden tocar, igual que el micrófono
