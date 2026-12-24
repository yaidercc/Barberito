## 1. Supabase local

- [x] 1.1 Crear `package.json` en la raíz con Supabase CLI y los scripts `db:*`. Verificar que `npx supabase --version` responde. Commit: `chore: add supabase cli`
- [ ] 1.2 Ejecutar `supabase init` y ajustar `config.toml` según la decisión 2 del diseño. Verificar que `npm run db:start` levanta sin errores. Commit: `chore(supabase): init local project`
- [ ] 1.3 Probar los escenarios del spec `cuentas` contra la API local: 7 caracteres se rechaza, 8 crea la cuenta y devuelve sesión, y se puede volver a entrar. Verificar las cuatro respuestas y borrar la cuenta de prueba

## 2. Proyecto del front

- [x] 2.1 Crear el proyecto de Vite con React y TypeScript en `frontend/`, con las versiones del diseño, modo estricto y alias `@/`, sin los archivos de ejemplo. Verificar que `npm run build` pasa. Commit: `chore(frontend): scaffold vite app`
- [x] 2.2 Configurar ESLint y Prettier. Verificar que `npm run lint` y `npm run format:check` pasan. Commit: `chore(frontend): add eslint and prettier`
- [x] 2.3 Configurar Vitest con jsdom y Testing Library. Verificar con un test mínimo que `npm test` corre. Commit: `test(frontend): set up vitest`
- [x] 2.4 Instalar las librerías de datos, rutas, formularios, fechas e íconos. Verificar que `npm ls` no reporta conflictos y que ningún paquete rechaza la versión de Node. Commit: `chore(frontend): add base libraries`

## 3. Identidad visual

- [x] 3.1 Agregar Tailwind v4 con todos los tokens del diseño, y las fuentes y `lang="es"` en `index.html`. Verificar que el build incluye los colores usados. Commit: `feat(frontend): add design tokens`
- [ ] 3.2 Crear `BarberStripe` y la página provisional con el título "Barber App". Verificar con un test que el título aparece y que la franja está oculta para lectores de pantalla. Commit: `feat(frontend): add placeholder home page`

## 4. Conexión con Supabase

- [ ] 4.1 Generar `database.ts` con `npm run db:types`. Verificar que exporta `Database` y que el build pasa. Commit: `chore(frontend): generate database types`
- [ ] 4.2 Crear `env.ts`, `supabase.ts` y `.env.example`. Verificar con tests: variables válidas, URL faltante, clave faltante y URL inválida. Commit: `feat(frontend): add typed supabase client`

## 5. Documentación

- [ ] 5.1 Agregar al `README.md` los requisitos, la instalación desde cero y los comandos. Verificar siguiendo los pasos en un clon limpio. Commit: `docs: add setup guide`

## 6. Cierre de la fase

- [ ] 6.1 Verificar que pasan `npm run lint`, `npm run format:check`, `npm run build` y `npm test` en `frontend/`, y `npm run db:start` en la raíz
- [ ] 6.2 Abrir `npm run dev` en un navegador a 390 px y verificar los escenarios de `identidad-visual`: franja, tema oscuro, título en Bebas Neue y sin desplazamiento horizontal
- [ ] 6.3 Verificar que git no incluye `.env.local`, `node_modules/` ni claves
