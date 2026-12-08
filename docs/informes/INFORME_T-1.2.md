# INFORME DE EJECUCIÓN - TAREA T-1.2

## 1. Identificación de la Tarea
* **ID:** T-1.2
* **Título:** Semilla de Datos de Ejemplo (Seeders)
* **Fase:** Fase 6 (Ejecución incremental)
* **Fecha:** 12/03/2026

---

## 2. Análisis Previo
* **Estructura actual del proyecto:** El script de seeders se encuentra ubicado en `src/seed.js` y utiliza `src/db.js` junto con `bcryptjs` para inicializar usuarios y equipos de prueba.
* **Dependencias existentes:** `bcryptjs`, `mysql2`.
* **Archivos identificados para verificación:** `src/seed.js`.
* **Estrategia de verificación:** Comprobar que el script sea idempotente (evite duplicados si ya existen usuarios), que inserte correctamente los 4 roles requeridos (Administrador, Docente, Encargado, Alumno) con contraseñas hasheadas de manera segura, y que cargue el catálogo inicial de equipos de laboratorio (laptops, proyectores, cables, herramientas).

---

## 3. Implementación y Verificación
* Se revisó el código en `src/seed.js`, constatando que:
  1. Conecta a la base de datos mediante `db.init()`.
  2. Verifica si la tabla `users` ya contiene registros. Si es así, omite la carga para prevenir duplicados (`ER_DUP_ENTRY`).
  3. Ejecuta una transacción atómica para insertar los 4 usuarios predeterminados (Admin, Profe Rogelio, Encargado Lab, Alumno Demo) cifrando sus contraseñas con `bcrypt.hashSync`.
  4. Inserta el catálogo base de equipos (Laptops, Proyectores, Cables y Herramientas).
* Se ejecutó el comando de seed (`npm run seed`) y se verificó su correcta ejecución.

---

## 4. Resultados de Pruebas
* **Ejecución de Seed:** `npm run seed` completado con éxito.
* **Suite de Pruebas Automatizadas:** `node --test` ejecutado tras la carga de datos.
  * Resultado: **7/7 pruebas pasadas exitosamente (100% éxito)**.
* **Errores o advertencias:** Ninguno.

---

## 5. Documentación de Archivos Modificados
* Ningún archivo requirió modificaciones de código fuente, ya que la implementación existente en `src/seed.js` cumple robustamente con los criterios de la tarea T-1.2.

---
*Informe generado para control de trazabilidad del proyecto LabControl.*
