# herramientas_api

API de productos con Express 5, PostgreSQL y Prisma ORM 7.10.1. Usa Bun para instalar dependencias, ejecutar el servidor y correr las pruebas.

## Preparación

1. Instala las dependencias. También se genera Prisma Client:

   ```bash
   bun install
   ```

2. Si todavía no existe `.env`, copia `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Edita `.env` con tu usuario, contraseña, puerto y nombre de base de datos reales. Por ejemplo:

   ```dotenv
   PORT=3000
   DATABASE_URL="postgresql://TU_USUARIO:TU_PASSWORD@localhost:5432/herramientas_db?schema=public"
   ```

   PostgreSQL debe estar instalado e iniciado. La base indicada en la URL puede no existir todavía: Prisma la crea al arrancar si tu usuario tiene permiso `CREATEDB` o es superusuario. Si tu usuario no puede crear bases, créala una vez desde DBeaver con un usuario autorizado. Si la contraseña contiene caracteres especiales, codifícalos para una URL. No subas `.env` al repositorio.

3. Inicia el servidor:

   ```bash
   bun run dev
   ```

   Tanto `bun run dev` como `bun run start` ejecutan primero `db:deploy`. Este comando comprueba la base y, si falta, la crea usando la conexión de mantenimiento `postgres` del mismo servidor. Después ejecuta `prisma migrate deploy` para aplicar las migraciones pendientes, incluida la tabla `Producto`, y arranca la API. Si falla la preparación o la migración, el servidor no arranca. Las migraciones ya aplicadas no se vuelven a ejecutar.

   Para ejecutar sin reinicio automático, usa `bun run start`. El servidor comprueba la conexión con PostgreSQL antes de escuchar peticiones. Si ejecutas `node index.js` directamente, debes haber preparado la base con `bun run db:deploy`.

## Rutas

La dirección predeterminada es `http://localhost:3000`.

| Método | Ruta | Función |
| --- | --- | --- |
| GET | `/` | Mensaje del servidor |
| GET | `/health` | Comprueba la conexión con PostgreSQL |
| GET | `/api/productos` | Lista productos ordenados por id |
| GET | `/api/productos/:id` | Obtiene un producto |
| POST | `/api/productos` | Crea un producto |
| PUT | `/api/productos/:id` | Actualiza un producto; requiere nombre y precio |
| PATCH | `/api/productos/:id` | Actualiza solo los campos enviados |
| DELETE | `/api/productos/:id` | Elimina un producto; devuelve 204 sin cuerpo |

Para crear un producto:

```bash
curl -X POST http://localhost:3000/api/productos \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Martillo","description":"Martillo de acero","precio":"12.50","stock":10}'
```

`nombre` y `precio` son obligatorios al crear. `stock` vale 0 y `activo` vale true por defecto. `description` es opcional y admite null. El nombre `description` conserva el campo original del modelo.

El precio debe estar entre 0 y 99999999.99 y tener como máximo dos decimales. Se puede enviar como texto o número; la respuesta lo devuelve como texto para conservar la precisión decimal. `stock` debe ser un entero no negativo y `activo` un booleano. Los ids son enteros positivos.

Los errores responden con `{ "error": "mensaje" }`: 400 para datos inválidos, 404 si no existe el producto o la ruta, y 503 cuando la base no está disponible o necesita migraciones.

## Comandos de desarrollo

```bash
bun run db:validate
bun run db:generate
bun run db:prepare
bun run db:migrate --name nombre_del_cambio
bun run db:studio
bun test
bun check
```

`db:prepare` crea la base si no existe. `db:migrate` crea y aplica una nueva migración en desarrollo cuando modificas el esquema. `db:deploy` prepara la base y aplica las migraciones ya incluidas. Usa los comandos locales del proyecto para conservar Prisma CLI y Prisma Client en la misma versión.

Las pruebas HTTP usan un cliente de base de datos simulado: comprueban rutas, validación y manejo de errores sin modificar tu PostgreSQL. Para comprobar tu conexión real, inicia el servidor y consulta `/health` y `/api/productos`.

## Estructura

- `index.js`: conexión inicial, arranque y cierre del servidor.
- `scripts/prepare-database.js`: creación de la base si todavía no existe.
- `src/app.js`: configuración de Express y rutas generales.
- `src/config/database.js`: Prisma Client y adaptador de PostgreSQL.
- `src/routes/productos.js`: rutas de productos.
- `src/controllers/productos.js`: operaciones sobre los productos.
- `src/validators/producto.js`: validación de entradas.
- `src/middleware/errorHandler.js`: respuestas de error.
- `src/models/prisma/schema.prisma`: modelo de datos.
- `src/models/prisma/migrations`: historial de cambios de la base.
- `prisma.config.ts`: ubicación del esquema, migraciones y URL de conexión.
