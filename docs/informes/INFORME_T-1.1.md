# INFORME DE EJECUCIÓN - TAREA T-1.1

## 1. Identificación de la Tarea
* **ID:** T-1.1
* **Título:** Verificación del Esquema Relacional e Inicialización
* **Fase:** Fase 6 (Ejecución incremental)
* **Fecha:** 12/03/2026

---

## 2. Análisis Previo
* **Estructura actual del proyecto:** El sistema opera como un monolito modular con la capa de persistencia centralizada en `src/db.js`, utilizando el conector `mysql2/promise`.
* **Dependencias existentes:** `mysql2` (^3.26.1).
* **Archivos identificados para verificación:** `src/db.js`.
* **Estrategia de verificación:** Revisar el esquema DDL definido en `src/db.js` (`users`, `equipment`, `loans`, `movements`), asegurando tipos de datos correctos, motores InnoDB con charset `utf8mb4`, zona horaria UTC explícita (`SET time_zone = '+00:00'`) y la creación automatizada de la base de datos con manejo de claves foráneas.

---

## 3. Implementación y Verificación
* Se revisó el código en `src/db.js`, confirmando que el esquema relacional soporta correctamente los requerimientos de LabControl:
  * Tabla `users`: Control de roles (`ALUMNO`, `DOCENTE`, `ENCARGADO`, `ADMIN`), estado activo (`active`) y unicidad de correo electrónico.
  * Tabla `equipment`: Control de estados estrictos (`DISPONIBLE`, `RESERVADO`, `PRESTADO`, `DANADO`, `BAJA`) y unicidad de código.
  * Tabla `loans`: Relación con equipos y usuarios (solicitante y autorizador), estados de préstamo (`PENDIENTE`, `AUTORIZADO`, `RECHAZADO`, `ENTREGADO`, `DEVUELTO`, `CANCELADO`), plazos (`due_date`), control de daños (`return_damaged`) y notas.
  * Tabla `movements`: Bitácora inmutable de solo escritura con claves foráneas opcionales a equipos y préstamos.
  * Conexión y Pool: Configuración de `waitForConnections`, límite de conexiones, formato de fechas y sincronización horaria en UTC.

---

## 4. Resultados de Pruebas
* Se ejecutó la suite completa de pruebas automatizadas para validar que la inicialización de la base de datos y la creación de tablas operan sin errores:
  * Comando: `node --test`
  * Resultado: **7/7 pruebas pasadas exitosamente (100% éxito)**.
* **Errores o advertencias:** Ninguno.

---

## 5. Documentación de Archivos Modificados
* Ningún archivo de código fuente requirió modificaciones, ya que la implementación existente en `src/db.js` cumple rigurosamente con los criterios de la tarea T-1.1. Se verificó y documentó su correcta operatividad.

---
*Informe generado para control de trazabilidad del proyecto LabControl.*
