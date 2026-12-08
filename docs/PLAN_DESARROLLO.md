# PLAN DE DESARROLLO - LABCONTROL

## 1. Introducción
Este documento corresponde a la **Fase 5** del proyecto **LabControl**. Tras haber aprobado el análisis de requisitos (`docs/ANALISIS_PROBLEMA.md`), la matriz de actores (`docs/matriz_actores.md`), la arquitectura (`docs/PROPUESTA_ARQUITECTURA.md`) y el stack tecnológico (`docs/PROPUESTA_STACK.md`), este plan establece la hoja de ruta estructurada en fases y tareas específicas para verificar, completar, documentar y probar el sistema.

Dado que el repositorio cuenta con una implementación base funcional y probada, el enfoque del plan prioriza la **verificación, robustecimiento, pruebas y documentación** de cada capa.

---

## 2. Estructura General del Plan de Desarrollo
* **Etapa 1:** Base de Datos y Capa de Persistencia.
* **Etapa 2:** Backend, Reglas de Negocio y Seguridad (API REST).
* **Etapa 3:** Frontend y Experiencia de Usuario.
* **Etapa 4:** Pruebas de Integración, Despliegue y Validación Final.

---

## 3. Detalle de Fases y Tareas

### ETAPA 1: Base de Datos y Capa de Persistencia

#### Tarea 1.1: Verificación del Esquema Relacional e Inicialización
* **Identificador:** T-1.1
* **Descripción:** Verificar la creación automática del esquema en `src/db.js` (`users`, `equipment`, `loans`, `movements`), claves foráneas e índices para MySQL 8.x.
* **Archivos:** `src/db.js`.
* **Dependencias:** Ninguna.
* **Resultado esperado:** Script de inicialización robusto con pool y zona horaria UTC.
* **Criterios de finalización:** Tablas creadas sin errores al arrancar `db.init()`.
* **Pruebas:** Prueba de conexión y creación de esquema en BD temporal.

#### Tarea 1.2: Semilla de Datos de Ejemplo (Seeders)
* **Identificador:** T-1.2
* **Descripción:** Comprobar el script de carga inicial (`src/seed.js`) para poblar usuarios y equipos de prueba.
* **Archivos:** `src/seed.js`.
* **Dependencias:** T-1.1.
* **Resultado esperado:** Datos iniciales listos para prueba.
* **Criterios de finalización:** Ejecución exitosa de `npm run seed`.
* **Pruebas:** Verificación por SQL de registros iniciales.

---

### ETAPA 2: Backend, Reglas de Negocio y Seguridad (API REST)

#### Tarea 2.1: Módulo de Autenticación y Autorización (JWT + RBAC)
* **Identificador:** T-2.1
* **Descripción:** Verificar registro (`/api/auth/register`), login (`/api/auth/login`) y perfil (`/auth/me`) con bcrypt y JWT (`src/auth.js`, `src/routes.js`).
* **Archivos:** `src/auth.js`, `src/routes.js`.
* **Dependencias:** T-1.1.
* **Resultado esperado:** RBAC estricto y protección de rutas.
* **Criterios de finalización:** Middlewares `requireAuth` y `requireRole` operativos.
* **Pruebas:** Pruebas automatizadas de login y permisos.

#### Tarea 2.2: Módulo de Gestión de Usuarios (Admin)
* **Identificador:** T-2.2
* **Descripción:** Validar endpoints de usuarios (`GET`, `POST`, `PATCH /users/:id`) con restricción de auto-modificación.

#### Tarea 2.3: Módulo de Catálogo e Inventario de Equipos
* **Identificador:** T-2.3
* **Descripción:** Validar consulta de catálogo (`GET /equipment`) y administración (`POST`, `PATCH /equipment/:id`).
* **Archivos:** `src/routes.js`.
* **Dependencias:** T-2.1.
* **Resultado esperado:** Gestión de inventario con estados controlados.
* **Criterios de finalización:** Solo administradores editan estados permitidos (`DISPONIBLE`, `BAJA`).
* **Pruebas:** Pruebas de permisos y filtros de catálogo.

#### Tarea 2.4: Módulo de Préstamos y Transiciones Atómicas (`FOR UPDATE`)
* **Identificador:** T-2.4
* **Descripción:** Verificar reglas de préstamos (máx. 2 activos, 7 días, autorización, rechazo, entrega, devolución con daños y notas obligatorias) usando transacciones y `FOR UPDATE`.
* **Archivos:** `src/routes.js`, `src/db.js`.
* **Dependencias:** T-2.1, T-2.3.
* **Resultado esperado:** Consistencia total entre préstamos, equipos y bitácora.
* **Criterios de finalización:** Reglas de negocio cumplidas y bitácora actualizada.
* **Pruebas:** Pruebas automatizadas de flujo completo y manejo de daños.

#### Tarea 2.5: Historial y Reportes Estadísticos
* **Identificador:** T-2.5
* **Descripción:** Verificar endpoints de movimientos (`GET /movements`) y reportes (`GET /reports/summary`).
* **Archivos:** `src/routes.js`.
* **Dependencias:** T-2.4.
* **Resultado esperado:** Trazabilidad e indicadores accesibles por rol.
* **Criterios de finalización:** Alumnos sin acceso a reportes; conteos precisos.
* **Pruebas:** Pruebas de acceso a reportes.

---

### ETAPA 3: Frontend y Experiencia de Usuario

#### Tarea 3.1: Autenticación y Vistas Base (Frontend)
* **Identificador:** T-3.1
* **Descripción:** Verificar interfaz (`public/index.html`, `public/app.js`, `public/styles.css`) para login, registro de alumnos, JWT en `localStorage` y menús por rol.
* **Archivos:** `public/index.html`, `public/app.js`, `public/styles.css`.
* **Dependencias:** T-2.1.
* **Resultado esperado:** UI responsiva con navegación por rol.
* **Criterios de finalización:** Inicio de sesión y navegación operativa.
* **Pruebas:** Pruebas manuales de navegación por rol.

#### Tarea 3.2: Catálogo, Solicitudes y Préstamos (Frontend)
* **Identificador:** T-3.2
* **Descripción:** Validar vistas de catálogo, formularios de préstamo y botones de acción contextual (autorizar, entregar, recibir con daños).
* **Archivos:** `public/app.js`, `public/styles.css`.
* **Dependencias:** T-2.4, T-3.1.
* **Resultado esperado:** Experiencia de usuario fluida en el ciclo de préstamos.
* **Criterios de finalización:** Acciones de UI restringidas por rol.
* **Pruebas:** Pruebas de interacción simulando los 4 roles.

#### Tarea 3.3: Usuarios, Historial y Reportes (Frontend)
* **Identificador:** T-3.3
* **Descripción:** Verificar panel de administración de usuarios, historial con filtros y vista de reportes/indicadores.
* **Archivos:** `public/app.js`, `public/styles.css`.
* **Dependencias:** T-2.2, T-2.5, T-3.1.
* **Resultado esperado:** Paneles de supervisión funcionales.
* **Criterios de finalización:** Datos actualizados tras peticiones a la API.
* **Pruebas:** Verificación de gráficos y tablas de reportes.

---

### ETAPA 4: Pruebas, Despliegue y Validación Final

#### Tarea 4.1: Suite de Pruebas Automatizadas
* **Identificador:** T-4.1
* **Descripción:** Consolidar pruebas en `test/flow.test.js` usando `node --test`.
* **Archivos:** `test/flow.test.js`.
* **Dependencias:** T-2.1 a T-2.5.
* **Resultado esperado:** 100% de pruebas pasando.
* **Criterios de finalización:** `npm test` ejecuta limpiamente.
* **Pruebas:** `npm test`.

#### Tarea 4.2: Contenedorización (Docker)
* **Identificador:** T-4.2
* **Descripción:** Verificar `Dockerfile` y `docker-compose.yml`.
* **Archivos:** `Dockerfile`, `docker-compose.yml`, `.env.example`.
* **Dependencias:** T-4.1.
* **Resultado esperado:** Despliegue reproducible con `docker compose up`.
* **Criterios de finalización:** Contenedor de app y MySQL funcionales.
* **Pruebas:** Smoke test sobre Docker.

#### Tarea 4.3: Documentación y Cierre
* **Identificador:** T-4.3
* **Descripción:** Actualizar `README.md` con instrucciones claras de instalación, seed y pruebas.
* **Archivos:** `README.md`.
* **Dependencias:** T-4.2.
* **Resultado esperado:** Guía de instalación completa para entrega académica.
* **Criterios de finalización:** Documentación clara y verificada.
* **Pruebas:** Revisión cruzada de la guía.

* **Archivos:** `src/routes.js`.
* **Dependencias:** T-2.1.
* **Resultado esperado:** Panel de usuarios auditable.
* **Criterios de finalización:** Solo administradores gestionan usuarios.
* **Pruebas:** Pruebas unitarias de roles y restricciones.
