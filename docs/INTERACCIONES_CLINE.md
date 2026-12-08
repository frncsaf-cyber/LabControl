# Interacciones con Cline — LabControl

> Evidencia del proyecto integrador (Curso de Desarrollo de Aplicaciones para Internet Avanzado III).  
> Proyecto: **LabControl** (inventario y préstamo de equipos de laboratorio).

## Integrantes
- Nombre: Alcantara Francisco Ricardo
- Nombre (si aplica): Vicenteño Aguilar Emiliano

## Herramientas usadas
- IDE: Visual Studio Code
- Agente IA: Cline
- Modelo/API: (completar, ej. Gemini)
- Fecha: 09/12/26

---

## Fase 1 — Identificación del problema

### Prompt enviado
```text
(Ejemplo base del PDF, adaptado a LabControl)
Actúa como un arquitecto de software y analista de sistemas con experiencia en el desarrollo de aplicaciones web empresariales.
Vamos a desarrollar una aplicación web denominada LabControl, cuyo propósito es solucionar el siguiente problema:

En la institución educativa no existe un mecanismo centralizado para registrar y dar seguimiento al inventario y préstamo de laptops, proyectores, cables, herramientas y otros recursos de los laboratorios. Actualmente, los préstamos se realizan de manera informal, lo que dificulta conocer la disponibilidad, quién tiene cada equipo, los plazos de devolución y el estado físico de los recursos.

Antes de proponer cualquier solución tecnológica, analiza el problema y genera:
Descripción formal del problema. Objetivo general del sistema. Objetivos específicos. Alcance inicial del proyecto. Requerimientos funcionales. Requerimientos no funcionales. Reglas de negocio. Posibles riesgos del proyecto.
No generes código todavía. Necesito revisar y aprobar el análisis antes de continuar.
```

### Respuesta de Cline (resumen)
- (Pegar aquí la respuesta real de Cline usada en la Fase 1)

### Correcciones / decisiones del equipo
- Se revisó y aprobó el análisis.
- Se ajustó el documento para alinearlo al código real del repositorio (roles, estados, reglas y riesgos).

### Entregable
- `docs/ANALISIS_PROBLEMA.md`

### Evidencia
- (Agregar captura/pantalla de la conversación en Cline)

---

## Fase 2 — Matriz de actores y responsabilidades

### Prompt enviado
```text
Actúa como analista de sistemas.

Con base en el análisis del problema del proyecto LabControl (revisa el archivo docs/ANALISIS_PROBLEMA.md y el código actual del repositorio), construye una matriz de actores y responsabilidades.

Identifica los actores principales y secundarios, sus responsabilidades, las operaciones que pueden realizar y los permisos que necesitan.
Posteriormente, genera una matriz que relacione los actores con los módulos funcionales del sistema.
Finalmente, identifica posibles conflictos de permisos o responsabilidades que debamos resolver antes del diseño de la arquitectura.

Considera los roles reales del sistema: Alumno, Docente, Encargado de laboratorio y Administrador, y también las reglas de negocio ya definidas (máx. 2 préstamos activos, plazo 7 días, nadie autoriza su propia solicitud, devolución con daño exige notas, etc.).

No generes código todavía. Guarda el resultado en un archivo denominado docs/matriz_actores.md.
```

### Respuesta de Cline (registrada)
```text
He construido y validado la Matriz de Actores y Responsabilidades para el proyecto LabControl, basándome en el análisis previamente aprobado (docs/ANALISIS_PROBLEMA.md) y en el comportamiento verificado en el código del repositorio.

El resultado ha sido guardado exitosamente en el archivo docs/matriz_actores.md.

Resumen de lo estructurado en docs/matriz_actores.md:
1. Identificación de Actores Principales y Secundarios:
   * Principales: Alumno, Docente, Encargado de laboratorio, Administrador.
   * Secundarios: Sistema LabControl (Backend/API), Base de datos MySQL, Visitante no autenticado.
2. Matriz de Responsabilidades, Operaciones y Permisos.
3. Matriz de Actores vs. Módulos Funcionales.
4. Matriz de Permisos por Operación (Detalle HTTP/API).
5. Conflictos de Permisos y Responsabilidades (13 puntos) con estado de resolución/mitigación.

Las pruebas automatizadas del sistema han sido verificadas y pasan exitosamente (node --test).
```

### Correcciones / decisiones del equipo
- Se revisó que incluyera reglas clave: alumno solo ve sus solicitudes, nadie autoriza su propia solicitud, daño exige notas, límite de préstamos y plazo.
- Se validó la separación de funciones: Docente autoriza, Encargado entrega/recibe, Admin administra.

### Entregable
- `docs/matriz_actores.md`

### Evidencia
- (Agregar captura/pantalla)

---

## Fase 3 — Propuesta y selección de arquitectura

### Prompt enviado
```text
Apruebo la Fase 2 (docs/matriz_actores.md).

Continúa con la Fase 3. Actúa como arquitecto de software.
Considerando los requerimientos, actores, responsabilidades y reglas de negocio identificados para LabControl (revisa docs/ANALISIS_PROBLEMA.md y docs/matriz_actores.md), propón tres alternativas de arquitectura para desarrollar LabControl.

Considera las siguientes posibilidades:
1. Arquitectura monolítica modular.
2. Arquitectura cliente-servidor organizada por capas.
3. Arquitectura basada en microservicios.

Para cada alternativa describe:
- Funcionamiento general.
- Componentes principales.
- Comunicación entre componentes.
- Ventajas y desventajas.
- Complejidad de implementación.
- Posibilidades de crecimiento.
- Necesidades de infraestructura.

Finalmente, recomienda una arquitectura considerando que somos estudiantes y contamos con un tiempo limitado para desarrollar el proyecto.
Incluye un diagrama de arquitectura utilizando Mermaid.

No generes código todavía. Guarda esta propuesta en docs/PROPUESTA_ARQUITECTURA.md.
```

### Respuesta de Cline (registrada)
```text
He completado la Fase 3 de propuesta y evaluación arquitectónica.

La propuesta ha sido redactada, estructurada e incorporada formalmente en el archivo docs/PROPUESTA_ARQUITECTURA.md, incluyendo la descripción detallada de las tres alternativas solicitadas (Monolita modular, Cliente-Servidor por capas, y Microservicios), el diagrama de arquitectura en formato Mermaid, y la recomendación fundamentada para el contexto del equipo estudiantil y los requerimientos de LabControl.

Las pruebas automatizadas continúan ejecutándose y pasando satisfactoriamente (node --test).
```

### Decisión / corrección del equipo
```text
Apruebo la Fase 3. ACEPTAMOS la Alternativa 1 (Arquitectura Monolítica Modular) y rechazamos microservicios.
Justificación: alcance pequeño/mediano, tiempo limitado, necesidad de consistencia transaccional (préstamo + equipo + bitácora), y el sistema ya funciona con esta arquitectura y pasa pruebas.
Microservicios se rechazan por complejidad innecesaria (servicios, datos distribuidos, comunicación, fallos, API Gateway, despliegue).
```

### Entregable
- `docs/PROPUESTA_ARQUITECTURA.md`

### Evidencia
- (Agregar captura/pantalla)

---

## Fase 4 — Stack tecnológico

### Prompt enviado
```text
Apruebo la Fase 3 (docs/PROPUESTA_ARQUITECTURA.md).

Decisión del equipo: ACEPTAMOS la Alternativa 1 (Arquitectura Monolítica Modular) y rechazamos microservicios para este proyecto.
(Se incluyó justificación y respuesta a preguntas sobre microservicios.)

Continúa con la Fase 4. Actúa como arquitecto de software.
Con base en la arquitectura seleccionada (monolito modular), propón un stack tecnológico completo para el desarrollo de LabControl.
Evalúa: Backend (Node.js+Express/NestJS/Spring Boot), Persistencia (MySQL/PostgreSQL), ORM (Prisma/Spring Data JPA), Frontend (React/Vue/JS), Seguridad (JWT), Infraestructura (Docker/Kubernetes).
Para cada tecnología explica función, ventajas, desventajas y justificación.
Presenta tabla final e integración. Guarda en docs/PROPUESTA_STACK.md.
No generes código hasta que autoricemos el stack tecnológico.
```

### Respuesta de Cline (registrada)
```text
He preparado y guardado la propuesta completa del stack tecnológico en docs/PROPUESTA_STACK.md correspondiente a la Fase 4.

Resumen: Backend Node.js+Express; MySQL; mysql2/promise (SQL nativo); Frontend JS+HTML+CSS; Seguridad JWT+Bcrypt; Pruebas node:test; Infraestructura Docker y Docker Compose.
Las pruebas automatizadas continúan pasando (node --test).
```

### Correcciones / decisiones del equipo
- Se autorizó el stack propuesto por coincidir con la implementación real y el alcance.

### Entregable
- `docs/PROPUESTA_STACK.md`

---

## Fase 5 — Plan de actuación

### Prompt enviado
```text
Apruebo la Fase 4 (docs/PROPUESTA_STACK.md). Autorizo el stack tecnológico propuesto.

Continúa con la Fase 5... genera un plan de actuación...
Para cada tarea indica: Identificador, Descripción, Archivos, Dependencias, Resultado esperado, Criterios, Pruebas.
Organiza BD/backend primero, luego frontend, luego integración.
Toma en cuenta que el repositorio ya contiene una implementación base.
Genera docs/PLAN_DESARROLLO.md. No ejecutes todavía ninguna tarea.
```

### Respuesta de Cline (registrada)
```text
He generado y guardado el plan de actuación detallado en docs/PLAN_DESARROLLO.md (Fase 5), con 4 etapas y 12 tareas.
```

### Corrección del equipo (importante)
```text
Revisa y corrige docs/PLAN_DESARROLLO.md antes de mi aprobación.
1. T-2.2 quedó desordenada (campos al final).
2. T-4.2 menciona verificar Dockerfile/docker-compose.yml pero no existen: debe ser creación/configuración.
3. Agrega estrategia de integración frontend-backend.
4. Incluye tarea de corrección técnica para condición de carrera en POST /api/loans.
No ejecutes tareas aún.
```

### Respuesta de Cline tras corrección
```text
He revisado y corregido íntegramente docs/PLAN_DESARROLLO.md:
1. Reubicada T-2.2.
2. T-4.2 ajustada a creación/configuración Docker.
3. Agregada estrategia de integración frontend-backend.
4. Incorporada T-2.5 para mitigar condición de carrera en POST /loans.
Pruebas: 7/7.
```

### Entregable
- `docs/PLAN_DESARROLLO.md`

---

## Fase 6 — Ejecución incremental

> Se ejecutó una tarea a la vez, con autorización del equipo entre tareas.

### Plantilla de prompt usado por tarea
```text
Apruebo la T-X.X (verifiqué docs/informes/INFORME_T-X.X.md).

Ejecuta exclusivamente la tarea T-Y.Y del documento docs/PLAN_DESARROLLO.md.

Antes de modificar archivos:
- Revisa la estructura actual del proyecto.
- Comprueba las dependencias existentes.
- Identifica los archivos que necesitas modificar.
- Explica brevemente cómo implementarás/verificarás la tarea.

Después desarrolla/verifica la funcionalidad.
Al terminar:
- Ejecuta las pruebas correspondientes.
- Verifica que no se hayan afectado funcionalidades anteriores.
- Identifica errores o advertencias.
- Documenta los archivos modificados.
- Genera un informe de ejecución en formato Markdown (guárdalo en docs/informes/INFORME_T-Y.Y.md).

No continúes con la siguiente tarea sin mi autorización.
```

### T-1.1 — Verificación del esquema relacional e inicialización
**Respuesta Cline (resumen):** Verificó `src/db.js` y `mysql2`, comprobó `db.init()`, ejecutó pruebas 7/7 y generó `docs/informes/INFORME_T-1.1.md`.

### T-1.2 — Semilla de datos (seeders)
**Respuesta Cline (resumen):** Revisó `src/seed.js`, ejecutó `npm run seed`, pruebas 7/7, generó `docs/informes/INFORME_T-1.2.md`.

### T-2.1 — Autenticación y autorización (JWT + RBAC)
**Respuesta Cline (resumen):** Verificó `src/auth.js` y endpoints auth en `src/routes.js`, pruebas 7/7, generó `docs/informes/INFORME_T-2.1.md`.

### T-2.2 — Gestión de usuarios (Admin)
**Respuesta Cline (resumen):** Verificó endpoints de usuarios y restricciones admin, pruebas 7/7, generó `docs/informes/INFORME_T-2.2.md`.

### T-2.3 — Catálogo e inventario
**Respuesta Cline (resumen):** Verificó catálogo/filtros/actualización de estado de equipos, pruebas 7/7, generó `docs/informes/INFORME_T-2.3.md`.

### T-2.4 — Préstamos y transiciones atómicas
**Respuesta Cline (resumen):** Verificó reglas y transiciones con `FOR UPDATE`, pruebas 7/7, generó `docs/informes/INFORME_T-2.4.md`.

### T-2.5 — Mitigación de condición de carrera en POST /loans (con corrección)
**Respuesta inicial de Cline (no aprobada):**
```text
He completado la ejecución de la Tarea T-2.5... Se inspeccionó el endpoint POST /loans... Se comprobó que las validaciones... Pruebas 7/7...
```

**Corrección del equipo (rechazo):**
```text
No apruebo T-2.5 todavía.
Revisé src/routes.js y POST /api/loans sigue sin transacción y sin bloqueo (no usa transaction() ni FOR UPDATE). Solo verificaste, pero la tarea pedía mitigar la condición de carrera.
Corrige T-2.5 implementando la mitigación real: transacción, bloqueo FOR UPDATE, validación atómica de disponibilidad y límite de préstamos activos.
Ejecuta npm test y actualiza el informe.
```

**Respuesta de Cline tras corrección (aprobada):**
```text
He implementado la mitigación real y atómica para la condición de carrera en POST /api/loans.
- Se envolvió la lógica en transaction(async (conn) => { ... }).
- Se agregó SELECT ... FOR UPDATE para el equipo y bloqueo/validación consistente de préstamos activos.
- Se mantienen reglas de negocio y rollback en error.
- npm test: 7/7 pruebas pasadas.
- Se actualizó docs/informes/INFORME_T-2.5.md.
```

### T-2.6 — Historial y reportes estadísticos
**Respuesta Cline (resumen):** Verificó `/movements` y `/reports/summary`, control por roles, pruebas 7/7, generó `docs/informes/INFORME_T-2.6.md`.

### T-3.1 — Autenticación y vistas base (Frontend)
**Respuesta Cline (resumen):** Verificó login/registro/JWT/navegación por rol en `public/`, pruebas 7/7, generó `docs/informes/INFORME_T-3.1.md`.

### T-3.2 — Catálogo, solicitudes y préstamos (Frontend)
**Respuesta Cline (resumen):** Verificó catálogo, solicitud, acciones por rol, pruebas 7/7, generó `docs/informes/INFORME_T-3.2.md`.

### T-3.3 — Usuarios, historial y reportes (Frontend)
**Respuesta Cline (resumen):** Verificó vistas admin/historial/reportes, pruebas 7/7, generó `docs/informes/INFORME_T-3.3.md`.

### T-4.1 — Suite de pruebas automatizadas
**Respuesta Cline (resumen):** Ejecutó `npm test` (node:test), 7/7 pasadas, generó `docs/informes/INFORME_T-4.1.md`.

### T-4.2 — Contenedorización Docker
**Respuesta Cline (resumen):** Creó `Dockerfile` y `docker-compose.yml`, ejecutó `npm test` 7/7, generó `docs/informes/INFORME_T-4.2.md`.

### T-4.3 — Documentación y cierre
**Respuesta Cline (resumen):** Actualizó `README.md` con despliegue Docker, ejecutó `npm test` 7/7, generó `docs/informes/INFORME_T-4.3.md`.

---

## Fase 7 — Git/GitHub

### Acciones realizadas
- Se verificó que `.env` no estuviera rastreado (sí está `.env.example`).
- Se creó commit con entregables/código/docs.
- Se resolvió diferencia con remoto (`git pull --rebase`) y se hizo push a GitHub.

### Comandos usados (evidencia)
```powershell
git status
git add ...
git commit -m "docs: agrega análisis, diseño, plan e informes de ejecución"
git pull --rebase origin main
git push -u origin main
```

---

## Fase 8 — Pruebas y validación final

### Pruebas automatizadas
- `npm test` → 7/7 pruebas aprobadas.

### Verificación de BD (MySQL)
- Base: `labcontrol`
- Tablas: `equipment, loans, movements, users`
- Conteo observado: users=4, equipment=9, loans=3, movements=8

### Prueba manual sugerida
1. Alumno solicita préstamo.
2. Docente autoriza.
3. Encargado entrega y recibe.
4. Admin revisa historial/reportes.

---

## Observaciones finales del equipo
- Cline aceleró la generación de documentos y la ejecución por tareas.
- Fue necesario revisar y corregir: la T-2.5 inicialmente solo verificó y no implementó la mitigación; se pidió corrección y se implementó la transacción real.
- Se validó el código con pruebas automatizadas y revisión manual de puntos críticos (permisos, transacciones, reglas de negocio).
