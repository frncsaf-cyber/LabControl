# PROPUESTA DE STACK TECNOLÓGICO - LABCONTROL

## 1. Introducción
Este documento corresponde a la **Fase 4** del proyecto **LabControl**. Tras haber aprobado la Fase 3 y seleccionado la **Alternativa 1 (Arquitectura Monolítica Modular)**, el objetivo de esta fase es proponer y justificar el stack tecnológico completo que sustentará el desarrollo, pruebas, seguridad e infraestructura de la aplicación web.

---

## 2. Evaluación de Tecnologías por Capa

### 2.1 Backend (Servidor y API REST)
Se evalúan tres opciones principales: **Node.js con Express**, **Node.js con NestJS**, y **Spring Boot (Java)**.

* **Node.js con Express:**
  * *Función:* Framework minimalista y rápido para Node.js encargado de enrutar solicitudes HTTP, middlewares y exponer la API REST.
  * *Ventajas:* Curva de aprendizaje baja, excelente rendimiento asíncrono, código ligero y directo, integración nativa con el código existente.
  * *Desventajas:* Requiere disciplina en la organización modular del código.
  * *Justificación de uso:* Seleccionado por ser la base actual del proyecto (`src/app.js`, `src/routes.js`). Mantiene el monolito modular ágil y adecuado para el tiempo limitado del equipo.

* **Node.js con NestJS / Spring Boot (Java):**
  * *Evaluación:* Aportan robustez empresarial pero introducen complejidad innecesaria, sobrecarga de memoria, boilerplate o requerirían reescribir todo el backend funcional actual.
  * *Descarte:* Inviables por el tiempo limitado del equipo.

---

### 2.2 Persistencia (Base de Datos) y ORM
* **MySQL:**
  * *Función:* Sistema de base de datos relacional para almacenar usuarios, equipos, préstamos y movimientos.
  * *Ventajas:* Excelente rendimiento, fácil instalación, soporte ACID completo y bloqueo de filas (`FOR UPDATE`).
  * *Justificación de uso:* Base de datos actual del proyecto (`src/db.js`), garantizando simplicidad y soporte transaccional exacto.
* **ORM (Prisma / Spring Data JPA):**
  * *Evaluación:* Prisma es un ORM moderno, pero mantener consultas SQL parametrizadas con `mysql2` proporciona control total y transparente sobre las transacciones y bloqueos sin dependencias adicionales de compilación.

### 2.3 Frontend (Interfaz de Usuario)
* **JavaScript (Vanilla) + HTML5 / CSS3:**
  * *Función:* Interfaz modular ligera servida estáticamente por Express (`public/app.js`).
  * *Ventajas:* Cero dependencias de compilación, despliegue inmediato junto al backend, rendimiento nativo excelente y simplicidad total para estudiantes.
  * *Justificación de uso:* Enfoque actual del proyecto, altamente ágil y funcional para el MVP.

---

### 2.4 Seguridad, Pruebas e Infraestructura
* **Seguridad (JWT + Bcrypt):** Autenticación basada en tokens firmados (`jsonwebtoken`) y cifrado seguro de contraseñas (`bcryptjs`) con control por roles.
* **Pruebas (Node.js Test Runner):** Pruebas unitarias e de integración automatizadas (`npm test`) integradas en Node.js nativo.
* **Infraestructura (Docker & Docker Compose):** Contenedorización para despliegue reproducible y estandarizado. Kubernetes se descarta por sobredimensionado.


---

## 3. Propuesta Final del Stack Tecnológico (Tabla Integrada)

| Capa / Dominio | Tecnología Seleccionada | Versión / Librería clave | Función principal en LabControl |
| :--- | :--- | :--- | :--- |
| **Backend / API** | **Node.js + Express** | `express` (^4.x) | Servidor HTTP, enrutamiento REST y middlewares de seguridad. |
| **Persistencia** | **MySQL Server** | MySQL 8.x / MariaDB | Almacenamiento relacional de usuarios, equipos, préstamos y bitácora. |
| **Acceso a Datos** | **mysql2 (SQL nativo)** | `mysql2/promise` | Pool de conexiones, consultas parametrizadas y control transaccional ACID con `FOR UPDATE`. |
| **Frontend** | **JavaScript (Vanilla) + HTML5 / CSS3** | SPA modular (`public/app.js`) | Interfaz de usuario responsiva servida estáticamente por Express. |
| **Seguridad** | **JWT + Bcrypt** | `jsonwebtoken`, `bcryptjs` | Autenticación basada en tokens y hash seguro de contraseñas. |
| **Pruebas** | **Node.js Test Runner** | `node:test` | Pruebas unitarias y de integración automatizadas (`npm test`). |
| **Infraestructura** | **Docker & Docker Compose** | Docker Engine | Contenedorización y despliegue reproducible de la aplicación y base de datos. |

---

## 4. Integración de Tecnologías
1. El **Cliente Web (Frontend)** realiza peticiones HTTP asíncronas (`fetch`) enviando el token JWT en la cabecera `Authorization`.
2. El **Servidor Express (Backend)** procesa la petición mediante middlewares de autenticación (`requireAuth`) y roles (`requireRole`).
3. El backend interactúa con la base de datos **MySQL** mediante el pool de conexiones de `mysql2/promise`.
4. Las operaciones críticas (autorizaciones, entregas, devoluciones) ejecutan **transacciones atómicas** con bloqueo de filas (`FOR UPDATE`) para garantizar consistencia y registrar la acción en la **bitácora (append-only)**.
5. Todo el entorno se empaqueta mediante **Docker** para un despliegue idéntico y reproducible.
