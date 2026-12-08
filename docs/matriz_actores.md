# Matriz de actores y responsabilidades — LabControl

## 1. Contexto

Documento correspondiente a la **Fase 2** del proyecto integrador (Curso de Desarrollo de Aplicaciones para Internet Avanzado III).  
Se construye a partir del análisis aprobado en `docs/ANALISIS_PROBLEMA.md` y del comportamiento implementado en el sistema.

**Sistema:** LabControl — aplicación web para administrar el inventario y controlar el préstamo de recursos de laboratorios universitarios (laptops, proyectores, cables, herramientas, etc.).

---

## 2. Actores identificados

### 2.1 Actores principales

| Actor | Tipo | Descripción |
|---|---|---|
| Alumno | Principal (humano) | Usuario que consulta el catálogo y solicita préstamos de equipos para actividades académicas. Se registra de forma pública en el sistema. |
| Docente | Principal (humano) | Usuario que puede solicitar préstamos y, además, autorizar o rechazar solicitudes de otros usuarios. |
| Encargado de laboratorio | Principal (humano) | Usuario responsable de la operación física del laboratorio: entrega equipos autorizados y registra su devolución (con o sin daños). |
| Administrador | Principal (humano) | Usuario con control total del sistema: gestiona catálogo, usuarios, estados excepcionales y puede intervenir en el flujo de préstamos. |

### 2.2 Actores secundarios

| Actor | Tipo | Descripción |
|---|---|---|
| Sistema LabControl (backend/API) | Secundario (sistema) | Aplica reglas de negocio, valida permisos JWT/rol, ejecuta transiciones de estado, registra la bitácora y calcula indicadores (p. ej. préstamos vencidos). |
| Base de datos MySQL | Secundario (sistema) | Persiste usuarios, equipos, préstamos y movimientos; garantiza integridad mediante restricciones y transacciones. |
| Visitante no autenticado | Secundario (humano) | Persona que aún no inicia sesión; solo puede registrarse como alumno o iniciar sesión. |

---

## 3. Responsabilidades, operaciones y permisos por actor

### 3.1 Alumno

**Responsabilidad general:** Solicitar equipos disponibles y dar seguimiento a sus propias solicitudes.

| Operación | Permiso | Condiciones / reglas |
|---|---|---|
| Registrarse en el sistema | Público (sin autenticación) | El registro público crea únicamente cuentas con rol `ALUMNO`. |
| Iniciar sesión | Público (con credenciales válidas) | La cuenta debe existir y estar activa. |
| Ver su perfil (`/auth/me`) | Autenticado | Solo su propia información de sesión. |
| Consultar catálogo de equipos | Autenticado | Puede filtrar por estado, categoría y texto. |
| Consultar disponibilidad | Autenticado | Ve el estado actual del equipo (`DISPONIBLE`, `RESERVADO`, `PRESTADO`, `DANADO`, `BAJA`). |
| Crear solicitud de préstamo | `ALUMNO`, `DOCENTE` | Equipo debe estar `DISPONIBLE`; motivo y fecha obligatorios; plazo máximo 7 días; fecha no pasada; máximo 2 préstamos activos; no repetir el mismo equipo en activo. |
| Ver solicitudes/préstamos | Autenticado | El alumno **solo ve sus propias** solicitudes. |
| Cancelar solicitud propia | Dueño de la solicitud (o `ADMIN`) | Solo si el préstamo está en `PENDIENTE` o `AUTORIZADO`. Si estaba `AUTORIZADO`, el equipo vuelve a `DISPONIBLE`. |

### 3.2 Docente

**Responsabilidad general:** Solicitar equipos y evaluar solicitudes de préstamo de terceros.

| Operación | Permiso | Condiciones / reglas |
|---|---|---|
| Todo lo de consulta de catálogo/disponibilidad | Autenticado | Igual que cualquier usuario autenticado. |
| Crear solicitud de préstamo | `ALUMNO`, `DOCENTE` | Mismas reglas que el alumno. |
| Ver solicitudes/préstamos | Autenticado | Puede ver **todas** las solicitudes (no solo las propias). |
| Autorizar solicitud | `DOCENTE`, `ADMIN` | Solo solicitudes `PENDIENTE`; **no puede autorizar su propia solicitud**; el equipo debe seguir `DISPONIBLE` al momento de autorizar (validación con bloqueo en transacción); el equipo pasa a `RESERVADO`. |
| Rechazar solicitud | `DOCENTE`, `ADMIN` | Solo solicitudes `PENDIENTE`; puede incluir notas/motivo. |
| Cancelar solicitud propia | Dueño de la solicitud (o `ADMIN`) | Solo `PENDIENTE` o `AUTORIZADO`. |
| Consultar historial de movimientos | `ADMIN`, `ENCARGADO`, `DOCENTE` | Acceso de lectura a la bitácora. |
| Consultar reportes/indicadores | `ADMIN`, `ENCARGADO`, `DOCENTE` | Acceso a resumen estadístico. |

### 3.3 Encargado de laboratorio

**Responsabilidad general:** Ejecutar la entrega y recepción física de los equipos.

| Operación | Permiso | Condiciones / reglas |
|---|---|---|
| Consultar catálogo/disponibilidad | Autenticado | Lectura. |
| Ver solicitudes/préstamos | Autenticado | Puede ver todas las solicitudes. |
| Entregar equipo | `ENCARGADO`, `ADMIN` | Solo préstamos `AUTORIZADO`; el préstamo pasa a `ENTREGADO` y el equipo a `PRESTADO`. |
| Recibir equipo (devolución) | `ENCARGADO`, `ADMIN` | Solo préstamos `ENTREGADO`; debe indicar si hubo daño; si hay daño, las notas son obligatorias. |
| Marcar devolución sin daño | `ENCARGADO`, `ADMIN` | Préstamo pasa a `DEVUELTO`; equipo vuelve a `DISPONIBLE`. |
| Marcar devolución con daño | `ENCARGADO`, `ADMIN` | Préstamo pasa a `DEVUELTO` con `return_damaged=1`; equipo pasa a `DANADO`; notas obligatorias. |
| Consultar historial de movimientos | `ADMIN`, `ENCARGADO`, `DOCENTE` | Lectura. |
| Consultar reportes/indicadores | `ADMIN`, `ENCARGADO`, `DOCENTE` | Lectura. |

### 3.4 Administrador

**Responsabilidad general:** Administrar la configuración, el inventario, los usuarios y supervisar la operación completa.

| Operación | Permiso | Condiciones / reglas |
|---|---|---|
| Todo lo de consulta | Autenticado / roles de lectura | Acceso completo de lectura. |
| Crear usuarios (cualquier rol) | `ADMIN` | Puede asignar roles `ALUMNO`, `DOCENTE`, `ENCARGADO`, `ADMIN`. |
| Listar usuarios | `ADMIN` | Ve todos los usuarios. |
| Modificar usuario (rol/activo) | `ADMIN` | No puede modificar su propio usuario; rol debe ser válido. |
| Crear equipo | `ADMIN` | Nombre, categoría y código obligatorios; código único. |
| Editar equipo | `ADMIN` | Puede actualizar datos; cambios de estado manual limitados a `DISPONIBLE` o `BAJA`. |
| Marcar equipo dañado como reparado | `ADMIN` | Cambio `DANADO -> DISPONIBLE` (vía edición de estado). |
| Dar de baja equipo | `ADMIN` | Cambio a `BAJA`; no permitido si el equipo está `PRESTADO` o `RESERVADO`. |
| Autorizar / rechazar solicitudes | `ADMIN` (también `DOCENTE`) | Mismas reglas; tampoco puede autorizar su propia solicitud. |
| Entregar / recibir equipos | `ADMIN` (también `ENCARGADO`) | Mismas reglas operativas. |
| Cancelar cualquier solicitud | `ADMIN` | Puede cancelar solicitudes ajenas en `PENDIENTE` o `AUTORIZADO`. |
| Consultar historial y reportes | `ADMIN`, `ENCARGADO`, `DOCENTE` | Lectura. |

### 3.5 Sistema LabControl (actor secundario)

| Responsabilidad | Detalle |
|---|---|
| Autenticación y autorización | Valida JWT, verifica cuenta activa y aplica control por rol (`requireAuth`, `requireRole`). |
| Validación de reglas de negocio | Valida límites (2 activos, 7 días), fechas, estados permitidos, duplicidad de solicitud y propiedad. |
| Consistencia de estados | Ejecuta transiciones de préstamo/equipo en transacciones con bloqueo de fila (`FOR UPDATE`). |
| Bitácora | Registra movimientos de usuarios, equipos y préstamos (solo escritura). |
| Cálculo de vencimiento | Marca como vencido (calculado) los préstamos `ENTREGADO` cuya `due_date` ya pasó. |

---

## 4. Matriz de actores vs. módulos funcionales

**Convención:** R = leer/consultar, C = crear, U = actualizar/modificar, E = ejecutar acción de flujo, A = administrar/aprobar.

| Módulo funcional | Alumno | Docente | Encargado de laboratorio | Administrador | Sistema |
|---|:---:|:---:|:---:|:---:|:---:|
| **Autenticación y registro** | C (registro alumno) / R (su perfil) | R (su perfil) | R (su perfil) | R (su perfil) | Valida credenciales, emite JWT |
| **Gestión de usuarios** | - | - | - | R/C/U (roles, activo) | Valida unicidad de correo, registra movimiento |
| **Catálogo de equipos** | R | R | R | R/C/U | Aplica filtros y estados |
| **Disponibilidad de equipos** | R | R | R | R | Expone estado actual |
| **Solicitud de préstamo** | C/R (propias) | C/R (todas) | R (todas) | R (todas) | Valida reglas RN-01/02/04/06 |
| **Autorización / rechazo** | - | A/E (ajenas, no propias) | - | A/E (ajenas, no propias) | Valida estado, bloqueo, conflicto de interés |
| **Cancelación** | E (propia, antes de entrega) | E (propia, antes de entrega) | - | E (cualquiera) | Libera equipo si aplica |
| **Entrega de equipo** | - | - | E | E | Cambia préstamo a `ENTREGADO`, equipo a `PRESTADO` |
| **Devolución / incidencias** | - | - | E | E | Registra daño, notas y estado final |
| **Reparación / baja de equipo** | - | - | - | U | Bloquea cambios si hay préstamo activo |
| **Historial de movimientos** | - | R | R | R | Escribe bitácora (append-only) |
| **Reportes e indicadores** | - | R | R | R | Agrega conteos y top de equipos |

---

## 5. Matriz de permisos por operación (detalle)

| Operación | Alumno | Docente | Encargado | Admin | Nota clave |
|---|:---:|:---:|:---:|:---:|:---:|
| `POST /api/auth/register` | Público | Público | Público | Público | Crea solo `ALUMNO`. |
| `POST /api/auth/login` | Público | Público | Público | Público | Requiere cuenta activa. |
| `GET /api/auth/me` | Sí | Sí | Sí | Sí | Usuario autenticado. |
| `GET /api/users` | No | No | No | Sí | Gestión administrativa. |
| `POST /api/users` | No | No | No | Sí | Admin define rol. |
| `PATCH /api/users/:id` | No | No | No | Sí | No puede auto-modificarse. |
| `GET /api/equipment` | Sí | Sí | Sí | Sí | Catálogo visible a autenticados. |
| `POST /api/equipment` | No | No | No | Sí | Alta de inventario. |
| `PATCH /api/equipment/:id` | No | No | No | Sí | Estado manual: `DISPONIBLE`/`BAJA`. |
| `GET /api/loans` | Sí (propias) | Sí (todas) | Sí (todas) | Sí (todas) | Filtrado por rol. |
| `POST /api/loans` | Sí | Sí | No | No | Solo solicitantes. |
| `POST /api/loans/:id/authorize` | No | Sí | No | Sí | No propia solicitud. |
| `POST /api/loans/:id/reject` | No | Sí | No | Sí | Solo `PENDIENTE`. |
| `POST /api/loans/:id/cancel` | Sí (propia) | Sí (propia) | No | Sí (cualquiera) | Antes de entrega. |
| `POST /api/loans/:id/deliver` | No | No | Sí | Sí | Solo `AUTORIZADO`. |
| `POST /api/loans/:id/return` | No | No | Sí | Sí | Solo `ENTREGADO`; daño exige notas. |
| `GET /api/movements` | No | Sí | Sí | Sí | Historial. |
| `GET /api/reports/summary` | No | Sí | Sí | Sí | Indicadores. |

---

## 6. Posibles conflictos de permisos o responsabilidades

| # | Conflicto / riesgo | Impacto | Resolución propuesta / estado |
|---|---|---|---|
| C1 | **Un docente podría autorizar su propia solicitud** (conflicto de interés). | Aprobación indebida de préstamos. | **Resuelto en el sistema:** se rechaza con 403 cuando `requester_id === user.id`. |
| C2 | **Alumno viendo solicitudes ajenas**. | Exposición de información personal/operativa. | **Resuelto:** el listado filtra por `requester_id` cuando el rol es `ALUMNO`. |
| C3 | **Encargado con capacidad de autorizar** (mezcla de aprobación y entrega). | Debilita separación de funciones. | **Resuelto por diseño:** el encargado solo entrega/recibe; no autoriza ni rechaza. |
| C4 | **Docente con capacidad de entregar/recibir**. | Mezcla funciones académicas con custodia física. | **Resuelto por diseño:** entrega/recepción reservada a `ENCARGADO` y `ADMIN`. |
| C5 | **Administrador se modifica a sí mismo** (rol/activo). | Riesgo de bloqueo total o escalamiento inconsistente. | **Resuelto:** el endpoint de actualización de usuarios impide modificar el propio usuario. |
| C6 | **Dos usuarios intentan tomar el mismo equipo disponible al mismo tiempo**. | Doble asignación / inconsistencia de inventario. | **Resuelto parcialmente:** las transiciones (autorizar/entregar/recibir/cancelar/rechazar) usan transacción y `SELECT ... FOR UPDATE`. **Pendiente:** la creación de solicitud (`POST /loans`) no usa transacción/bloqueo, por lo que hay ventana de carrera al solicitar. |
| C7 | **Solicitud creada sobre un equipo que deja de estar disponible entre la validación y el insert**. | Préstamo creado sobre equipo no disponible. | **Pendiente:** mitigar con transacción + verificación atómica en `POST /loans` o restricción/validación adicional en BD. |
| C8 | **Cancelación por alumno después de entrega física**. | Pérdida de control del activo. | **Resuelto:** solo se permite cancelar en `PENDIENTE` o `AUTORIZADO`. |
| C9 | **Edición manual de estado de equipo durante un préstamo activo**. | Inconsistencia entre préstamo y equipo. | **Resuelto:** no se permite cambiar estado manual a valores de flujo y se bloquea si el equipo está `PRESTADO` o `RESERVADO`; solo `DISPONIBLE` (reparado) o `BAJA`. |
| C10 | **Usuario desactivado con token aún vigente**. | Acceso temporal no deseado hasta expirar token. | **Riesgo aceptado (MVP):** el login valida cuenta activa; el token JWT no se revoca en servidor. Mitigación futura: lista de revocación/versión de token o verificación de estado en cada request. |
| C11 | **Encargado/Admin registra devolución con daño pero sin notas**. | Incidencia sin evidencia descriptiva. | **Resuelto:** la API exige `notes` cuando `damaged` es verdadero. |
| C12 | **Administrador concentra demasiados privilegios** (rol "superusuario"). | Riesgo operativo si se usa indebidamente; punto único de abuso. | **Riesgo aceptado:** necesario para el alcance académico/MVP. Mitigación: bitácora de movimientos y revisión de acciones administrativas. |
| C13 | **Definición ambigua de "préstamo activo"** entre documento y operación. | Confusión en reglas/reportes. | **Aclarado:** para límite de solicitudes se consideran `PENDIENTE`, `AUTORIZADO`, `ENTREGADO`; `VENCIDO` es un estado calculado (no almacenado) sobre préstamos `ENTREGADO` con fecha vencida. |

---

## 7. Decisiones de gobernanza recomendadas (antes de seguir)

1. Mantener la separación de funciones actual: **Docente autoriza**, **Encargado entrega/recibe**, **Admin administra**.
2. Corregir en una fase posterior la condición de carrera de `POST /loans` (transacción/bloqueo o restricción de unicidad).
3. Definir política para tokens de usuarios desactivados (aceptar expiración natural en MVP o validar estado en cada petición).
4. Conservar la bitácora como registro de solo escritura (sin edición/borrado).
5. Documentar explícitamente que `VENCIDO` es calculado, no un estado persistido.

---

## 8. Trazabilidad

- Fuente de análisis: `docs/ANALISIS_PROBLEMA.md`
- Implementación de referencia: `src/routes.js`, `src/auth.js`, `src/db.js`, `src/app.js`
- Interfaz de referencia: `public/app.js`, `public/index.html`
- Pruebas: `test/flow.test.js`

**Estado del documento:** borrador para revisión del equipo (Fase 2). Debe revisarse y aprobarse antes de continuar con la propuesta de arquitectura.
