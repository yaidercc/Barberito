## 1. App instalable

- [x] 1.1 Cambiar "Barber App" por "El barberito" en el título de la página y en el inicio de sesión. Verificar con un test el título del inicio de sesión, y que "Barber App" ya no aparece en `frontend/index.html` ni en `frontend/src/`. Commit: `feat(brand): rename app to El barberito`
- [x] 1.2 Dibujar el ícono en SVG, generar los PNG y reemplazar el favicon. Verificar a la vista el ícono a 48 px, y el recortado en círculo sin perder el dibujo. Commit: `feat(pwa): add app icons`
- [x] 1.3 Agregar `vite-plugin-pwa` con el manifest (`name` y `short_name`: "El barberito") y el service worker, y las etiquetas de iPhone en `index.html`. Verificar sobre la versión compilada que Chrome la reconoce como instalable, que abre sin internet con el aviso y "Reintentar", y que, después de ver la agenda y agendar por voz, en la caché solo hay archivos de la app: ninguna respuesta de Supabase ni de la función de voz. Commit: `feat(pwa): make app installable`
- [x] 1.4 Crear `UpdateNotice`. Verificar con tests los escenarios de "Versión nueva", y en el navegador el paso real de una versión a otra con un formulario a medio llenar. Commit: `feat(pwa): notify new version`

## 2. Pulido

- [ ] 2.1 Revisar todas las pantallas y paneles a 390 px: foco con teclado, nombres para lectores de pantalla, contraste, tamaños para tocar y errores sin conexión. Corregir lo que no cumpla `identidad-visual`, con un commit `fix(<feature>): …` por corrección. Si algo exige cambiar un comportamiento, preguntar antes
- [ ] 2.2 Recorrer la app con una cuenta local recién creada, sin servicios, horario ni citas, y borrarla al final. Verificar el escenario "Cuenta recién creada" y corregir lo que falle, con su test

## 3. Preparar la publicación

- [ ] 3.1 Crear `netlify.toml` y agregar `[remotes.production]` a `config.toml`, con el registro cerrado, y `site_url` y `additional_redirect_urls` en `https://elbarberito.netlify.app`. Verificar que la configuración local sigue igual. Commit: `chore(deploy): add production config`
- [ ] 3.2 Escribir en el `README.md` la guía de publicación: primera vez, publicar cambios, crear la cuenta, cambiar la contraseña, copia de los datos, volver a una versión anterior e instalar en Android y iPhone. Verificar en local los comandos de crear la cuenta y cambiar la contraseña. Commit: `docs: add deployment guide`
- [ ] 3.3 Verificar que pasan `npm run lint`, `npm run format:check`, `npm run build` y `npm test` en `frontend/`, y `npm run db:test`, `npm run fn:test` y `npm run fn:check` en la raíz

## 4. Publicar (cada paso con el OK de Yaider)

- [ ] 4.1 Yaider crea el sitio vacío `elbarberito` en Netlify y el proyecto de Supabase, y lo enlaza. Aplicar las migraciones, después de revisar la simulación. Verificar que están las cinco y que no hay datos demo
- [ ] 4.2 Completar `[remotes.production]` con el identificador del proyecto, y enviar la configuración después de revisar las diferencias. Verificar contra el servidor que `site_url` y las URLs de redirección tienen solo `https://elbarberito.netlify.app`, que el registro se rechaza y que sin sesión no se lee ninguna tabla ni se ejecuta ninguna función
- [ ] 4.3 Yaider guarda la clave de Groq. Publicar la función de voz. Verificar que sin sesión responde `UNAUTHORIZED`
- [ ] 4.4 Yaider crea la cuenta del barbero. Verificar que existe una sola cuenta, con su perfil, que la cuenta demo no entra y que los registros nuevos siguen desactivados: un intento de registro se rechaza
- [ ] 4.5 Publicar la app en `https://elbarberito.netlify.app`. Verificar que se puede recargar cualquier pantalla, que `http://` lleva a `https://`, que los archivos publicados no tienen claves secretas y que una frase real se interpreta bien
- [ ] 4.6 Sacar la primera copia de los datos, fuera del repo. Verificar que incluye el perfil del barbero

## 5. Cierre de la fase

- [ ] 5.1 Prueba de Yaider en un Android, con Chrome: instalar la app, entrar, abrirla sin internet y agendar por voz
- [ ] 5.2 Prueba de Yaider en el mismo celular: copiar la confirmación y pegarla en un chat de WhatsApp, con emojis y negritas (pendiente de la fase 7)
- [ ] 5.3 Actualizar el estado del proyecto en el `README.md`. Commit: `docs: mark app as deployed`

**Hecho cuando:** el barbero instala la app en su celular, agenda por voz y le manda la confirmación a un cliente, en producción.
