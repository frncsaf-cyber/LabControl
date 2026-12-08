# INFORME DE EJECUCIÓN - TAREA T-4.2

## 1. Identificación de la Tarea
* **ID:** T-4.2
* **Título:** Contenedorización (Docker y Docker Compose)
* **Fase:** Fase 6 (Ejecución incremental)
* **Fecha:** 12/03/2026

---

## 2. Análisis Previo
* **Estructura actual del proyecto:** El proyecto consta de una aplicación Node.js / Express con persistencia en MySQL. No contaba previamente con archivos de contenedorización Docker.
* **Archivos identificados para creación:** `Dockerfile`, `docker-compose.yml`.
* **Estrategia de implementación:**
  1. Crear un `Dockerfile` basado en Node.js (Alpine) optimizado para producción, copiando dependencias e instalando únicamente las de producción (`npm ci --omit=dev`), exponiendo el puerto 3000 y ejecutando `npm start`.
  2. Crear un `docker-compose.yml` que defina dos servicios:
     * `db`: MySQL 8.0 con variables de entorno para root, contraseña y base de datos, con volumen persistente y healthcheck para asegurar que la app inicie solo cuando la base de datos esté lista.
     * `app`: Construido a partir del Dockerfile local, configurado con las variables de entorno para conectar con el servicio `db`, exponiendo el puerto 3000.

---

## 3. Implementación
* Se crearon los archivos `Dockerfile` y `docker-compose.yml` en la raíz del repositorio.
* Se validó que la suite de pruebas automatizadas local siga pasando sin modificaciones.

---

## 4. Resultados de Pruebas
* Se ejecutó la suite de pruebas automatizadas:
  * Comando: `npm test`
  * Resultado: **7/7 pruebas pasadas exitosamente (100% éxito)**.
* **Errores o advertencias:** Ninguno.

---

## 5. Documentación de Archivos Creados
* **`Dockerfile`**: Definición de la imagen del contenedor Node.js.
* **`docker-compose.yml`**: Orquestador para levantar MySQL y la aplicación LabControl de forma conjunta.

---
*Informe generado para control de trazabilidad del proyecto LabControl.*
