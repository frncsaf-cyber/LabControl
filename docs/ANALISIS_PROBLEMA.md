# ANÁLISIS DE SISTEMAS Y REQUISITOS - LABCONTROL

## 1. Descripción formal del problema
En la actualidad, la institución educativa carece de un sistema centralizado, automatizado y auditable para la gestión de su inventario tecnológico y el control de préstamos de recursos de laboratorio (laptops, proyectores, cables, herramientas, etc.). Los procesos actuales dependen de registros informales (libros físicos, hojas de cálculo sueltas o mensajería informal). 

Esta falta de formalización y centralización genera deficiencias críticas:
* **Incertidumbre sobre la disponibilidad:** Imposibilidad de conocer en tiempo real qué equipos se encuentran disponibles, reservados, prestados, dañados o dados de baja.
* **Falta de trazabilidad y responsabilidad:** Dificultad para identificar con exactitud quién posee un recurso en un momento determinado y los plazos de devolución acordados (máximo 7 días).
* **Control de calidad y estado físico:** Ausencia de un registro histórico sobre el estado en el que se entregan y devuelven los equipos, dificultando la detección oportuna y el deslinde de responsabilidades ante daños o pérdidas (*deterioro*).
* **Ineficacia operativa:** Tiempos de espera prolongados en la solicitud, autorización, entrega y recepción de materiales, afectando el desarrollo óptimo de las actividades académicas y prácticas de laboratorio.

---

## 2. Objetivo general del sistema
Desarrollar una aplicación web centralizada, segura y eficiente denominada **LabControl** para automatizar la gestión de inventario y el ciclo de vida completo de los préstamos de recursos de los laboratorios de la institución educativa, garantizando la trazabilidad, disponibilidad en tiempo real y el control del estado de los equipos.

---

## 3. Objetivos específicos
1. **Centralizar el catálogo de inventario:** Mantener un registro digital actualizado y categorizado de todos los recursos disponibles en los laboratorios (hardware, accesorios y herramientas).
2. **Optimizar el flujo de solicitudes y autorizaciones:** Agilizar el proceso mediante el cual los alumnos o docentes solicitan equipos (máximo un equipo por préstamo) y cualquier docente autorizado los aprueba, rechaza o cancela de forma digital.
3. **Controlar el ciclo de entrega y devolución:** Registrar con precisión las transacciones de entrega y recepción de equipos por parte del encargado de laboratorio, estableciendo fechas límites de devolución (hasta 7 días).
4. **Gestionar incidencias y equipos dañados:** Registrar y reportar anomalías, daños o pérdidas detectadas en las devoluciones para bloquear el equipo hasta su reparación por el administrador.
5. **Brindar trazabilidad, reportes e indicadores:** Proveer reportes, indicadores de resumen y una bitácora detallada de todos los movimientos y auditoría para la toma de decisiones por parte de la administración.

---

## 4. Alcance inicial del proyecto
El proyecto **LabControl** incluye:
* **Módulos web responsivos** adaptados para los 4 roles definidos (*Alumno*, *Docente*, *Encargado de laboratorio*, *Administrador*).
* **Gestión de Usuarios y Roles:** Autenticación por JWT, control de acceso basado en roles y activación/desactivación por el administrador.
* **Catálogo e Inventario:** Registro, edición, categorización, filtrado por estado (*DISPONIBLE*, *RESERVADO*, *PRESTADO*, *DANADO*, *BAJA*) y marcado de reparado o baja.
* **Módulo de Préstamos:** Creación de solicitudes (máximo 2 activas por usuario, un equipo por préstamo, sin repetir equipo), autorización/rechazo por cualquier docente (con validación de que nadie autoriza su propia solicitud), entrega física por el encargado (*ENTREGADO*), devolución con o sin daños (*DEVUELTO* / *DANADO*), y cancelación por el solicitante o administrador. *(Nota: El estado VENCIDO es un estado calculado dinámicamente para préstamos en estado ENTREGADO cuya fecha de devolución ya pasó, no un estado almacenado directamente en la base de datos).*
* **Reportes e Indicadores:** Resumen de estados de equipos y préstamos, conteo de vencidos y listado de equipos más solicitados.
* **Historial de Movimientos:** Bitácora de solo escritura: el sistema no modifica ni elimina registros de movimientos.

### Funcionalidades NO IMPLEMENTADAS (Pendientes para futuras fases)
* Consulta de disponibilidad por fecha y hora exacta.
* Caducidad automática de solicitudes aprobadas que no fueron retiradas.
* Bloqueo automático de usuarios por préstamos vencidos.
* Alerta directa al administrador por daños.
* Notificaciones por correo electrónico.



---

## 5. Requerimientos funcionales (RF)

* **RF-01: Gestión de Autenticación y Usuarios:** El sistema debe permitir el registro público de cuentas (exclusivamente con rol *ALUMNO*), inicio de sesión seguro (contraseñas con hash bcrypt) y control de acceso diferenciado. El administrador puede crear usuarios con cualquier rol, cambiar roles y activar/desactivar cuentas.
* **RF-02: Gestión de Inventario:** El Administrador debe poder registrar, actualizar, filtrar y dar de baja equipos, manejando estrictamente los estados: *DISPONIBLE*, *RESERVADO*, *PRESTADO*, *DANADO* y *BAJA*.
* **RF-03: Consulta de Disponibilidad:** Los usuarios deben poder consultar el catálogo filtrando por categoría, estado o texto de búsqueda. *(Nota: La disponibilidad por rango horario específico no está implementada).*
* **RF-04: Solicitud de Préstamo:** El Alumno o Docente debe poder generar una solicitud de préstamo de **un único equipo**, indicando el motivo y la fecha de devolución (plazo máximo de 7 días).
* **RF-05: Autorización y Rechazo de Préstamo:** Cualquier Docente (o Administrador) distinto al solicitante debe poder aprobar (*AUTORIZADO* / equipo pasa a *RESERVADO*) o rechazar (*RECHAZADO*) las solicitudes pendientes.
* **RF-06: Cancelación de Préstamo:** El solicitante o el administrador pueden cancelar solicitudes en estado *PENDIENTE* o *AUTORIZADO* (liberando el equipo a *DISPONIBLE* si estaba reservado).
* **RF-07: Registro de Entrega:** El Encargado de laboratorio debe poder verificar la autorización y registrar la entrega física del equipo, cambiando el estado del préstamo a *ENTREGADO* y el equipo a *PRESTADO*.
* **RF-08: Registro de Devolución e Incidencias:** El Encargado de laboratorio debe registrar la devolución del equipo (*DEVUELTO*), indicando si hubo daños (exigiendo notas obligatorias). Si hay daño, el equipo pasa automáticamente a estado *DANADO*.
* **RF-09: Reparación y Mantenimiento de Equipos:** El Administrador puede marcar un equipo dañado (*DANADO*) como reparado, regresándolo a estado *DISPONIBLE*.
* **RF-10: Historial y Movimientos:** El sistema debe registrar en una bitácora todos los movimientos y cambios de estado con trazabilidad de usuario y equipo.
* **RF-11: Reportes e Indicadores:** El sistema debe ofrecer un módulo de resumen estadístico con conteo de equipos por estado, préstamos por estado, préstamos vencidos y ranking de equipos más solicitados.

---

## 6. Requerimientos no funcionales (RNF)

* **RNF-01: Usabilidad y Accesibilidad:** La interfaz web debe ser intuitiva, responsiva y servida de forma ligera por el servidor Node.js/Express.
* **RNF-02: Seguridad y Confidencialidad:** Las contraseñas deben almacenarse usando cifrado seguro con `bcryptjs`. Las comunicaciones autenticadas deben usar tokens JWT. Rutas protegidas por middleware de rol.
* **RNF-03: Rendimiento y Concurrencia:** El sistema debe responder de manera eficiente mediante consultas optimizadas y uso de transacciones con bloqueo de filas a través de la cláusula `FOR UPDATE` (implementada en la función centralizada `transition()`, la cual es utilizada en las operaciones de autorización, rechazo, cancelación, entrega y recepción de préstamos) para prevenir condiciones de carrera en la modificación de estados de equipos y préstamos. Cabe señalar que el endpoint de creación de solicitudes (`POST /loans`) no utiliza transacciones ni bloqueo de filas, validando los límites de préstamos activos y la duplicidad mediante consultas separadas, lo que representa una limitación de concurrencia en la solicitud simultánea de equipos.
* **RNF-04: Confiabilidad e Integridad de Datos:** Uso de base de datos relacional MySQL con transacciones atómicas para garantizar que los cambios de estado en equipos y préstamos sean consistentes.
* **RNF-05: Portabilidad y Despliegue:** Aplicación monolítica modular en Node.js, fácil de desplegar localmente o en contenedores con dependencias mínimas.

---

## 7. Reglas de negocio (RN)

* **RN-01: Límite de Préstamos Activos:** Cada usuario puede tener un máximo de **2 préstamos activos** simultáneamente (considerando estados *PENDIENTE*, *AUTORIZADO* y *ENTREGADO*) y no puede solicitar el mismo equipo dos veces de forma simultánea.
* **RN-02: Plazo Máximo:** El plazo máximo permitido para un préstamo es de **7 días naturales**, y la fecha de devolución no puede configurarse en el pasado.
* **RN-03: Restricción de Autorización Propia:** Ningún docente o usuario puede autorizar su propia solicitud de préstamo.
* **RN-04: Exclusividad de Equipo en Préstamo:** Al ser autorizado un préstamo, el equipo pasa a estado *RESERVADO* para evitar conflictos. Solo se pueden solicitar equipos en estado *DISPONIBLE*.
* **RN-05: Bloqueo por Daño:** Todo equipo devuelto con reporte de daños pasa obligatoriamente al estado *DANADO* y queda bloqueado para cualquier préstamo hasta que el Administrador lo marque explícitamente como reparado (*DISPONIBLE*).
* **RN-06: Trazabilidad Obligatoria:** Todo movimiento de creación, modificación, autorización, entrega, devolución o baja de usuarios y equipos queda registrado permanentemente en la bitácora de movimientos.

---

## 8. Posibles riesgos del proyecto

1. **Resistencia al cambio del personal y usuarios:** Que los docentes o encargados sigan prefiriendo métodos informales o en papel por costumbre.
   * *Mitigación:* Diseñar una interfaz web sumamente ágil e intuitiva que reduzca el esfuerzo operativo.
2. **Inexactitud inicial en el inventario:** Que el inventario cargado al sistema no coincida con la realidad física de los laboratorios.
   * *Mitigación:* Establecer una jornada de auditoría física y etiquetado antes del despliegue final del sistema.
3. **Pérdida de datos o fallas de infraestructura local:** Caídas del servidor institucional o pérdida de conectividad en los laboratorios.
   * *Mitigación:* Respaldos automáticos de la base de datos MySQL y estructura robusta de transacciones.
4. **Dependencia de código generado por IA y poco tiempo:** Riesgo de introducir deuda técnica, requerimientos mal interpretados o vulnerabilidades si el desarrollo depende excesivamente de código generado por IA bajo plazos ajustados.
5. **Condición de carrera en solicitudes simultáneas:** El endpoint de creación de solicitudes de préstamo (`POST /loans`) evalúa el límite de préstamos activos y la duplicidad de equipos mediante consultas independientes sin transacciones ni bloqueo de filas, lo que podría permitir que un usuario supere temporalmente el límite permitido o solicite múltiples veces un equipo si se envían peticiones concurrentes idénticas.
   * *Mitigación:* En fases futuras, envolver la validación y creación de solicitudes en una transacción con aislamiento adecuado o restricciones de unicidad a nivel de base de datos.
   * *Mitigación:* Realizar pruebas automatizadas robustas (`node:test`), revisión estricta de la arquitectura y validación rigurosa de las reglas de negocio contra el código real del repositorio.

