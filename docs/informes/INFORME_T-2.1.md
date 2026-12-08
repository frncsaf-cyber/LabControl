# INFORME DE EJECUCIÓN - TAREA T-2.1

## 1. Identificación de la Tarea
* **ID:** T-2.1
* **Título:** Módulo de Autenticación y Autorización (JWT + RBAC)
* **Fase:** Fase 6 (Ejecución incremental)
* **Fecha:** 12/03/2026

---

## 2. Análisis Previo
* **Estructura actual del proyecto:** La autenticación se encuentra implementada en `src/auth.js` (firma de tokens JWT, middlewares `requireAuth` y `requireRole`) y los endpoints de registro, login y perfil en `src/routes.js`.
* **Dependencias existentes:** `jsonwebtoken`, `bcryptjs`.
* **Archivos identificados para verificación:** `src/auth.js`, `src/routes.js`.
* **Estrategia de verificación:** Verificar que el registro público permita exclusivamente cuentas con rol `ALUMNO`, que el login valide correctamente las credenciales y el estado activo del usuario, y que los middlewares restrinjan adecuadamente el acceso a los recursos según los roles autorizados (Alumno, Docente, Encargado, Administrador).

---

## 3. Implementación y Verificación
* Se revisó el código en `src/auth.js` y `src/routes.js`, confirmando que:
  1. `POST /api/auth/register` crea cuentas exclusivamente con rol `ALUMNO` y contraseñas hasheadas con `bcryptjs`.
  2. `POST /api/auth/login` valida contraseñas y cuentas activas, emitiendo un token JWT firmado.
  3. `GET /api/auth/me` devuelve la información del usuario autenticado actual.
  4. Los middlewares `requireAuth` y `requireRole` validan los tokens Bearer y controlan el acceso por roles con códigos HTTP estándar (401 y 403).

---

## 4. Resultados de Pruebas
* Se ejecutó la suite de pruebas automatizadas:
  * Comando: `node --test`
  * Resultado: **7/7 pruebas pasadas exitosamente (100% éxito)**, incluyendo específicamente las pruebas de login incorrecto, bloqueo sin token, y restricción de registro público a rol `ALUMNO`.
* **Errores o advertencias:** Ninguno.

---

## 5. Documentación de Archivos Modificados
* Ningún archivo de código fuente requirió modificaciones, ya que la implementación actual en `src/auth.js` y `src/routes.js` cumple rigurosamente con los requerimientos de la Tarea T-2.1.

---
*Informe generado para control de trazabilidad del proyecto LabControl.*
