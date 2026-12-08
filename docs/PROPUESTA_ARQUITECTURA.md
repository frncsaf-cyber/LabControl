# PROPUESTA DE ARQUITECTURA - LABCONTROL

## 1. Introducción
Este documento corresponde a la **Fase 3** del proyecto **LabControl**, cuyo propósito es proponer, evaluar y recomendar una alternativa arquitectónica adecuada para el desarrollo de la aplicación web de gestión de inventario y préstamos de laboratorio, considerando los requerimientos analizados, las reglas de negocio, los actores, las restricciones tecnológicas y el perfil del equipo de desarrollo (estudiantes con tiempo limitado).

---

## 2. Análisis de Alternativas Arquitectónicas

Se evalúan tres alternativas arquitectónicas estándar para el desarrollo de la aplicación:

### Alternativa 1: Arquitectura Monolítica Modular
* **Funcionamiento general:** La aplicación se estructura como un único proceso y contenedor de despliegue (monolito), pero organizado internamente en módulos cohesivos y desacoplados (autenticación, inventario, préstamos, reportes y bitácora). El servidor HTTP (Express) atiende tanto las peticiones de la API REST como la entrega de archivos estáticos del frontend.
* **Componentes principales:**
  * *Capa de Presentación:* Cliente web SPA/MPA sin framework complejo (Vanilla JS), servido estáticamente.
  * *Capa de Enrutamiento y Controladores:* Endpoints REST agrupados por dominio (`/api/auth`, `/api/users`, `/api/equipment`, `/api/loans`, `/api/movements`).
  * *Capa de Lógica de Negocio y Seguridad:* Middleware de autenticación (JWT), validación de roles y transiciones de estado transaccionales con bloqueo (`FOR UPDATE`).
  * *Capa de Datos:* Conexión y pool a MySQL mediante `mysql2`, con esquema relacional unificado.
* **Comunicación entre componentes:** Llamadas a funciones síncronas en memoria dentro del mismo proceso de Node.js y consultas SQL directas a la base de datos relacional.
* **Ventajas:** Simplicidad extrema de despliegue (un solo proceso), transacciones ACID nativas sencillas, curva de aprendizaje baja, depuración directa y bajo consumo de infraestructura.
* **Desventajas:** Acoplamiento lógico alto si no se mantiene la modularidad interna estricta.
* **Complejidad de implementación:** Baja.
* **Posibilidades de crecimiento:** Adecuada para MVP y aplicaciones medianas institucionales.
* **Necesidades de infraestructura:** Un único servidor o contenedor con Node.js y MySQL.


### Alternativa 2: Arquitectura Cliente-Servidor Organizada por Capas (Separación Backend / Frontend)
* **Funcionamiento general:** Se separa físicamente la aplicación en dos proyectos independientes: un **Backend API REST** puro (Node.js/Express) y un **Frontend** independiente (SPA en React/Vue/Angular) alojado en un hosting estático.
* **Componentes principales:**
  * *Frontend independiente:* Cliente pesado que consume la API REST.
  * *Backend API REST:* Servidor Express modular encargado de lógica, JWT y persistencia.
  * *Base de Datos:* MySQL.
* **Comunicación entre componentes:** Peticiones HTTP / JSON sobre CORS.
* **Ventajas:** Clara separación de responsabilidades y frameworks de UI modernos.
* **Desventajas:** Complejidad inicial (CORS, doble despliegue), sobrecarga innecesaria para un proyecto académico con tiempo limitado.
* **Complejidad de implementación:** Media-Alta.
* **Posibilidades de crecimiento:** Excelente para separar equipos front/back.
* **Necesidades de infraestructura:** Dos entornos de despliegue + MySQL.

### Alternativa 3: Arquitectura Basada en Microservicios
* **Funcionamiento general:** La funcionalidad se fragmenta en servicios autónomos que se comunican por red.
* **Componentes principales:** API Gateway, microservicios especializados y bases de datos distribuidas.
* **Comunicación entre componentes:** HTTP REST / eventos.
* **Ventajas:** Alta escalabilidad por servicio.
* **Desventajas:** Complejidad extrema, dificultad para transacciones distribuidas (ACID), infraestructura pesada (orquestadores), inviable para estudiantes con tiempo limitado.
* **Complejidad de implementación:** Muy Alta.
* **Posibilidades de crecimiento:** Muy alta para sistemas empresariales masivos.
* **Necesidades de infraestructura:** Orquestador de contenedores, múltiples servicios y bases distribuidas.

---

## 3. Diagrama de Arquitectura (Alternativa Recomendada: Monolito Modular)

```mermaid
graph TD
    subgraph Cliente [Capa de Presentación / Frontend]
        Browser[Navegador Web / SPA Vanilla JS]
    end

    subgraph Servidor [Servidor Monolítico Modular (Node.js + Express)]
        Static[Servidor de Archivos Estáticos /public]
        Router[Enrutador REST API /api]
        
        subgraph Modulos [Módulos Internos]
            Auth[Módulo Auth & JWT]
            Users[Módulo Usuarios (Admin)]
            Equipment[Módulo Inventario & Equipos]
            Loans[Módulo Préstamos & Transiciones]
            Reports[Módulo Historial & Reportes]
        end
        
        DBConn[(Capa de Datos / Pool MySQL)]
    end

    subgraph BaseDatos [Base de Datos Externa]
        MySQL[(MySQL Server: labcontrol)]
    end

    Browser -->|HTTP / JSON (API REST)| Router
    Browser -->|HTTP GET (HTML/CSS/JS)| Static
    Router --> Auth
    Router --> Users
    Router --> Equipment
    Router --> Loans
    Router --> Reports
    
    Auth --> DBConn
    Users --> DBConn
    Equipment --> DBConn
    Loans --> DBConn
    Reports --> DBConn
    
    DBConn -->|mysql2 Pool + Transactions (FOR UPDATE)| MySQL
```

---

## 4. Recomendación Arquitectónica

Considerando el perfil del equipo (**estudiantes con tiempo limitado**), los objetivos académicos del curso y la naturaleza del problema, **se recomienda adoptar la Alternativa 1: Arquitectura Monolítica Modular**.

### Justificación de la recomendación:
1. **Alineación con el código existente y validado:** El repositorio actual ya implementa esta arquitectura de manera limpia y robusta, superando satisfactoriamente todas las pruebas automatizadas (`node --test`).
2. **Simplicidad transaccional (ACID):** Las reglas de negocio críticas de LabControl (verificación de disponibilidad, bloqueo con `FOR UPDATE` y bitácora) se resuelven de forma nativa y segura con transacciones en MySQL.
3. **Despliegue y operación directos:** Un monolito modular se despliega en un único contenedor o servidor económico.
4. **Mantenibilidad modular:** Código estrictamente separado en carpetas y responsabilidades (`db.js`, `auth.js`, `routes.js`, `app.js`).
