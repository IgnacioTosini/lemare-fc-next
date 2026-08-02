# Despliegue de Lemare FC

## Variables de entorno

Partir de `.env.production.example` y guardar los valores en el gestor de secretos del proveedor. No subir el archivo real al repositorio.

- `ADMIN_ACCESS_KEY`: clave privada que se escribe en el login.
- `ADMIN_SESSION_SECRET`: secreto aleatorio independiente, de al menos 32 caracteres, para firmar sesiones.
- `YOUTUBE_API_KEY`: debe existir solo en el servidor. No usar el prefijo `NEXT_PUBLIC_`.
- Las carpetas de Cloudinary deben conservar `lemare-fc/players` para imágenes y `lemare-fc/players/videos` para videos.

Validar antes de desplegar:

```bash
npm run check:env
npm run db:status
npm run test:all
npm run build
```

Para los E2E se recomienda una base separada. Definir `E2E_DATABASE_URL` con esa conexión, aplicar allí `npm run db:deploy` y luego ejecutar `npm run test:e2e`. Si se usa una URL ya levantada, `E2E_BASE_URL` evita iniciar otro servidor.

## Base de datos

Crear una base PostgreSQL con respaldo automático y conexión TLS. En cada despliegue ejecutar una sola vez, antes de promover la aplicación:

```bash
npm run db:deploy
```

`prisma migrate deploy` aplica únicamente las migraciones versionadas y no borra datos existentes. Probar primero las restauraciones de backup en un entorno separado.

## Docker

El build necesita consultar la base para las páginas prerenderizadas. BuildKit monta el entorno como secreto sin copiarlo a la imagen:

```bash
docker build --secret id=env,src=.env.production -t lemare-fc .
docker build --target migrate -t lemare-fc-migrate .
docker run --rm --env-file .env.production lemare-fc-migrate
docker run --env-file .env.production -p 3000:3000 lemare-fc
```

El proveedor debe comprobar `GET /api/health`. Una respuesta `503` indica que PostgreSQL no está disponible.

## Rotación y verificación

Rotar `ADMIN_ACCESS_KEY`, `ADMIN_SESSION_SECRET`, credenciales de PostgreSQL y Cloudinary ante cualquier exposición. Cambiar `ADMIN_SESSION_SECRET` invalida inmediatamente todas las sesiones administrativas.

Después de desplegar verificar login, creación y eliminación de un registro de prueba, carga de Cloudinary, multimedia de YouTube, `/robots.txt`, `/sitemap.xml` y `/api/health`.
