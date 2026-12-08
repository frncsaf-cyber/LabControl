# LabControl

Aplicación web para administrar el inventario y controlar el préstamo de laptops, proyectores, cables, herramientas y otros recursos de los laboratorios universitarios.

Proyecto integrador — Curso de desarrollo de aplicaciones para internet Avanzado III (UBAM).

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express |
| Base de datos | MySQL (conector `mysql2`) |
| Autenticación | JWT + contraseñas con bcrypt |
| Frontend | HTML / CSS / JavaScript (sin framework), servido por el mismo Express |
| Pruebas | Pruebas automatizadas con `node:test` |
| Arquitectura | Monolito modular cliente-servidor por capas (`db` → `routes` → `app`) |

## Instalación y ejecución

Requisitos: **Node.js LTS** (https://nodejs.org) y **MySQL** encendido (MySQL Server, XAMPP, WAMP, etc.).

```bash
npm install
cp .env.example .env     # en Windows: copy .env.example .env
```

Abre `.env` y pon tus datos de MySQL (usuario y contraseña). No hace falta crear la base ni las tablas: el programa crea la base `labcontrol` y las tablas solo al arrancar.

```bash
npm run seed             # carga usuarios y equipos de ejemplo
npm start
```

Abre http://localhost:3000

> Si `npm run seed` o `npm start` dicen `ER_ACCESS_DENIED_ERROR`, el usuario o contraseña de `.env` no coinciden con tu MySQL. Si dicen `ECONNREFUSED`, MySQL no está encendido o el puerto es otro (XAMPP a veces usa 3307).

### Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@labcontrol.test | admin123 |
| Docente | docente@labcontrol.test | docente123 |
| Encargado de laboratorio | encargado@labcontrol.test | encargado123 |
| Alumno | alumno@labcontrol.test | alumno123 |

El registro público (pestaña "Registrarme") crea siempre cuentas de **alumno**. Los demás roles los crea el administrador en la sección Usuarios.

> Antes de subir a producción cambia `JWT_SECRET` en `.env`. El archivo `.env` y la base de datos están en `.gitignore` y no se suben a GitHub.

## Pruebas

```bash
npm test
```

Usan las credenciales de tu `.env` pero crean una base temporal (`labcontrol_test_…`) que borran al terminar. Verifican el flujo completo (solicitar → autorizar → entregar → devolver), los permisos por rol, las reglas de negocio y el historial.

## Roles y permisos

| Operación | Alumno | Docente | Encargado | Admin |
|---|:-:|:-:|:-:|:-:|
| Ver catálogo y disponibilidad | ✔ | ✔ | ✔ | ✔ |
| Solicitar préstamo | ✔ | ✔ | | |
| Ver solicitudes | solo las suyas | todas | todas | todas |
| Autorizar / rechazar solicitudes | | ✔ (no las suyas) | | ✔ |
| Entregar y recibir equipos | | | ✔ | ✔ |
| Cancelar solicitud | la suya | la suya | | cualquiera |
| Crear/editar equipos, marcar reparado, dar de baja | | | | ✔ |
| Gestionar usuarios | | | | ✔ |
| Historial e indicadores | | ✔ | ✔ | ✔ |

## Reglas de negocio

1. Solo se pueden solicitar equipos en estado `DISPONIBLE`.
2. Cada usuario puede tener máximo **2 préstamos activos** (pendientes, autorizados o entregados) y no puede repetir el mismo equipo.
3. El plazo máximo de préstamo es de **7 días**; la fecha de devolución no puede estar en el pasado.
4. Al autorizar, el equipo pasa a `RESERVADO` para que nadie más lo pida; al entregarlo pasa a `PRESTADO`.
5. Nadie puede autorizar su propia solicitud.
6. Si el equipo regresa dañado, se exigen notas y queda en `DANADO` hasta que el administrador lo marque como reparado.
7. Todo movimiento (solicitud, autorización, entrega, devolución, cambios de inventario y usuarios) queda en el historial.
8. Los préstamos entregados cuya fecha de devolución ya pasó se marcan como `VENCIDO`.

## Flujo de estados de un préstamo

```mermaid
stateDiagram-v2
  [*] --> PENDIENTE
  PENDIENTE --> AUTORIZADO: Docente autoriza
  PENDIENTE --> RECHAZADO: Docente rechaza
  PENDIENTE --> CANCELADO: Solicitante cancela
  AUTORIZADO --> ENTREGADO: Encargado entrega
  AUTORIZADO --> CANCELADO: Solicitante cancela
  ENTREGADO --> DEVUELTO: Encargado recibe
```

## API (resumen)

Todas las rutas van bajo `/api` y, salvo registro y login, requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Registro de alumno e inicio de sesión |
| GET | `/auth/me` | Usuario actual |
| GET/POST/PATCH | `/users` | Gestión de usuarios (admin) |
| GET/POST/PATCH | `/equipment` | Catálogo (crear/editar solo admin) |
| GET/POST | `/loans` | Listar y solicitar préstamos |
| POST | `/loans/:id/authorize`, `/reject`, `/cancel`, `/deliver`, `/return` | Cambios de estado |
| GET | `/movements` | Historial de movimientos |
| GET | `/reports/summary` | Indicadores |

## Estructura

```
src/db.js        Conexión a MySQL, esquema de tablas y bitácora de movimientos
src/auth.js      JWT y control de roles
src/routes.js    Endpoints y reglas de negocio
src/app.js       Aplicación Express
src/server.js    Arranque del servidor
src/seed.js      Datos de ejemplo
public/          Frontend (index.html, app.js, styles.css)
test/            Pruebas automatizadas
docs/            Esquema Prisma de referencia
```

## Pendientes / mejoras

- Migrar la capa de datos a **Prisma** (el esquema de referencia está en `docs/prisma-schema-referencia.prisma`, adaptado a MySQL y sin probar).
- Notificaciones por correo de préstamos vencidos.
## Despliegue con Docker

Si prefieres ejecutar LabControl utilizando contenedores Docker (con Docker Compose), puedes levantar toda la aplicación junto con la base de datos MySQL ejecutando:

```bash
docker compose up --build
```

Esto levantará el servidor de base de datos MySQL y la aplicación web expuesta en el puerto `3000` (`http://localhost:3000`).

