# INFORME DE EJECUCIÓN - TAREA T-2.5

## 1. Identificación de la Tarea
* **ID:** T-2.5
* **Título:** Mitigación de Condición de Carrera en Solicitudes (`POST /loans`)
* **Fase:** Fase 6 (Ejecución incremental)
* **Fecha:** 12/03/2026

---

## 2. Análisis Previo
* **Estructura actual del proyecto:** El endpoint `POST /loans` realizaba validaciones y consultas independientes fuera de transacciones, lo que presentaba una ventana de condición de carrera ante peticiones concurrentes de préstamo sobre el mismo equipo o límite de usuario.
* **Archivos identificados para modificación:** `src/routes.js`.
* **Estrategia de implementación:** 
  1. Envolver la lógica del endpoint `POST /api/loans` dentro de un bloque `transaction(async (conn) => { ... })`.
  2. Aplicar bloqueo exclusivo de fila sobre el equipo (`SELECT * FROM equipment WHERE id = ? FOR UPDATE`, `conn`) para garantizar que la verificación de disponibilidad (`status === 'DISPONIBLE'`) sea atómica.
  3. Ejecutar la validación de préstamos activos y duplicidades utilizando la misma conexión de transacción.
  4. Registrar la inserción del préstamo y el movimiento en la bitácora dentro de la misma transacción atómica.

---

## 3. Implementación
* Se modificó el archivo `src/routes.js` en el manejador de la ruta `POST /loans`:
  * Se implementó el bloque `transaction()`.
  * Se añadió `FOR UPDATE` al consultar el equipo y al verificar préstamos activos.
  * Se asegura que si cualquier validación falla, toda la transacción realiza un `rollback` automático.

---

## 4. Resultados de Pruebas
* Se ejecutó la suite completa de pruebas automatizadas:
  * Comando: `npm test` (o `node --test`)
  * Resultado: **7/7 pruebas pasadas exitosamente (100% éxito)**.
* **Errores o advertencias:** Ninguno.

---

## 5. Documentación de Archivos Modificados
* **`src/routes.js`**: Actualizado el endpoint `POST /loans` para incorporar transacciones atómicas y bloqueo `FOR UPDATE`.

---
*Informe generado para control de trazabilidad del proyecto LabControl.*

