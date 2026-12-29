# Implementación de PDF y logotipo del taller

**Proyecto:** `taller-multi`  
**Fecha:** 10 de diciembre de 2026  
**Estado:** especificación para implementar por etapas con Codex.

## 1. Contexto y objetivo

Un usuario del sistema solicitó imprimir en PDF una orden individual y el historial de órdenes de un vehículo. También solicitó poder subir el logotipo de su taller para mostrarlo en ambos documentos.

La arquitectura conocida del proyecto incluye Angular, NestJS, PostgreSQL multi-tenant mediante schemas y Cloudinary. Existe una aplicación Flutter, pero no se modificará en esta etapa. Codex deberá inspeccionar el repositorio para verificar la arquitectura, entidades, campos, planes, rutas, permisos y convenciones reales antes de implementar.

## 2. Alcance acordado

- Generar PDF de una orden individual.
- Generar PDF del historial completo de un vehículo o del historial de ese vehículo para un cliente determinado.
- Si todas las órdenes del vehículo pertenecen a un único cliente, generar directamente el PDF de ese cliente, sin diálogo de selección.
- Si hay varios clientes asociados a las órdenes, permitir elegir entre el historial completo o uno por cliente.
- Habilitar ambas modalidades de generación de PDF también en el plan **Historial**, respetando sus restricciones y los permisos de cada rol.
- Mostrar el folio interno y el folio externo de la orden, cuando estén disponibles, diferenciándolos claramente.
- Permitir administrar un logotipo por taller e incorporarlo automáticamente en ambos documentos.
- Utilizar exclusivamente los campos existentes. Por ejemplo, no se dispone de fecha de entrega; no debe añadirse para este desarrollo.
- No implementar filtros por fechas, almacenamiento de los PDF generados, fotografías de órdenes en PDF ni cambios en Flutter.

## 3. Decisiones técnicas propuestas

- Generación de PDF en NestJS mediante PDFKit, bajo demanda y con un módulo reutilizable (`PdfModule` o equivalente según la arquitectura real).
- Tamaño carta, diseño limpio, encabezado con identidad del taller, pie con fecha de generación y número de página.
- Cloudinary para almacenar el logotipo; reutilizar la integración existente.
- Logotipo opcional, JPG/PNG/WebP, máximo 2 MB como propuesta inicial. PDFKit admite directamente JPG y PNG; normalizar WebP a un formato compatible usando Cloudinary o la infraestructura existente. Validar también el contenido real de la imagen y limitar dimensiones/recursos según corresponda.
- Mantener las proporciones del logotipo. Si no existe o no puede recuperarse, generar el documento igualmente, con los datos del taller disponibles.
- Recuperar únicamente imágenes vinculadas al tenant autenticado desde ubicaciones confiables; no aceptar URLs arbitrarias para generar PDF.
- Angular consumirá el PDF como Blob mediante el flujo de autenticación existente. Permitirá visualizar/imprimir/descargar y liberará los recursos temporales.
- No persistir documentos en PostgreSQL ni Cloudinary; evitar almacenamiento compartido o caché que pueda exponer datos de otro tenant.
- Nombres de archivos descriptivos y seguros; respuesta `application/pdf` y `Content-Disposition` adecuado.

Las rutas siguientes son ejemplos, no contratos definitivos. Adaptarlas a las convenciones reales:

```http
GET /orders/:id/pdf
GET /vehicles/:id/orders/pdf
GET /vehicles/:id/orders/pdf?clientId=123
```

## 4. Reglas del historial

El historial técnico pertenece al vehículo; el historial comercial está relacionado con el cliente que solicitó cada orden. Debe utilizarse el cliente asociado originalmente a la orden, no inferirse a partir del propietario actual del vehículo. Verificar que el modelo actual permite conservar esa relación. Si no lo permite, informar el bloqueo y proponer una solución antes de modificar el modelo o inventar asociaciones históricas.

| Situación | Comportamiento |
|---|---|
| Sin órdenes | Mostrar aviso de que no existe historial. |
| Todas las órdenes con un único cliente | Generar directamente el PDF filtrado por ese cliente. |
| Varios clientes | Mostrar diálogo con historial completo o por cliente y cantidad de órdenes. |
| Un cliente y órdenes sin cliente asociado | No generar automáticamente un reporte filtrado que oculte órdenes; ofrecer historial completo o por cliente. |
| Todas las órdenes sin cliente asociado | Generar historial técnico completo, sin atribuir órdenes a ningún cliente. |

Determinar estos casos sobre la totalidad de las órdenes accesibles del vehículo, no únicamente sobre la página visible en una tabla paginada. Ordenar de la más reciente a la más antigua, con criterio secundario estable según los campos existentes. No incluir rangos de fechas.

## 5. Contenido y protección de datos

### Orden individual

Incluir, según disponibilidad y autorización: datos y logotipo del taller; folio interno y externo; cliente; vehículo; fecha y estado; descripción del trabajo; productos, servicios e importes que el plan y rol puedan consultar. No inventar datos ni presentar campos opcionales vacíos de forma innecesaria.

### Historial completo del vehículo

Incluir datos y logotipo del taller, identificación del vehículo, cantidad de órdenes, folios interno/externo, fecha, descripción del trabajo y estado. No mostrar datos personales de clientes ni importes de las órdenes. Revisar que las descripciones y folios externos no expongan información privada de terceros; no incluir notas internas ni detalles privados.

### Historial por vehículo y cliente

Incluir los mismos datos técnicos, identificación del cliente seleccionado e importes/total acumulado únicamente cuando estén disponibles y autorizados por el plan y rol. Filtrar por la relación original orden-cliente.

### Reglas comunes

- No mostrar costos internos, gastos, utilidades, notas privadas ni fotografías.
- Excluir las observaciones internas de los colaboradores, su autoría y sus fechas de captura del PDF de orden y de los historiales completos o filtrados por cliente. Esto incluye los registros convertidos por la migración de observaciones.
- El plan Historial debe poder imprimir, pero no adquirir acceso a información restringida de otros planes.
- Aplicar permisos y aislamiento de tenants en el backend, tanto a los documentos como a la consulta de clientes asociados y administración del logotipo. No confiar solo en controles de Angular.
- Manejar correctamente registros inexistentes, IDs ajenos al tenant, clientes que no correspondan al vehículo, fallos de Cloudinary y campos opcionales.
- Repetir encabezados de tabla y manejar textos largos y saltos de página sin truncar información necesaria.

## 6. Prompts para Codex

Ejecutar un prompt a la vez, revisar los cambios y comprobar las pruebas antes de continuar. En cada etapa, reutilizar las convenciones y servicios existentes, mantener un alcance pequeño, evitar refactorizaciones no relacionadas y reportar archivos modificados, pruebas y bloqueos. No desplegar a producción ni ejecutar migraciones sobre producción como parte de estas tareas.

### Etapa 1. Logotipo del taller

#### Prompt 1. Backend: almacenamiento del logotipo

> Implementa en el backend la posibilidad de asociar un logotipo opcional al taller. Analiza primero dónde se almacena la configuración del taller o tenant. Agrega los campos y migraciones necesarios para almacenar la referencia de Cloudinary, siguiendo la estrategia multi-tenant actual y manteniendo compatibilidad con los talleres existentes. Reutiliza el servicio de Cloudinary existente. No implementes todavía endpoints ni frontend.

#### Prompt 2. Backend: administración del logotipo

> Implementa los endpoints para consultar, subir, reemplazar y eliminar el logotipo del taller. Reutiliza Cloudinary. Valida el contenido, formato y tamaño (JPG, PNG o WebP; máximo propuesto de 2 MB). Asegura que el logo pueda recuperarse en un formato compatible con PDFKit. Protege el logo vigente si falla el reemplazo y elimina recursos obsoletos cuando corresponda. Respeta los permisos administrativos y el aislamiento multi-tenant. Disponible también para administradores autorizados del plan Historial.

#### Prompt 3. Frontend: configuración del logotipo

> Agrega en Angular una sección de configuración del logotipo dentro de la administración existente. Permite visualizar, subir, reemplazar y eliminar el logo. Incluye validaciones, indicador de carga y mensajes de éxito/error. Reutiliza componentes y estilos actuales. Disponible también para usuarios autorizados del plan Historial. Explica que el logotipo aparecerá en los PDF del taller.

### Etapa 2. Infraestructura PDF y permisos

#### Prompt 4. Backend: módulo PDF reutilizable

> Implementa un PdfModule reutilizable en NestJS con PDFKit, siguiendo las convenciones del proyecto. Incluye encabezado con logo y datos disponibles del taller, tamaño carta, pie de página con fecha y número de página, y helpers necesarios para tablas, importes y saltos de página. Recupera el logo del tenant desde Cloudinary en formato compatible, conserva sus proporciones y genera el documento incluso si no existe o falla su recuperación. No almacenes los PDF ni implementes aún reportes específicos.

#### Prompt 5. Backend: permisos y planes

> Revisa los planes, roles, permisos y guards actuales. Prepara el acceso para generar PDF de órdenes e historiales también en el plan Historial. Respeta los permisos de consulta y las restricciones de datos de cada rol y plan. Mantén el aislamiento multi-tenant y no habilites funcionalidades ni información de otros planes. Reutiliza las políticas existentes sin duplicarlas innecesariamente.

### Etapa 3. PDF de orden individual

#### Prompt 6. Backend: consulta de la orden

> Implementa un método para obtener la información necesaria del PDF de una orden: datos del taller y logo, folios interno y externo, cliente, vehículo, fecha, estado, descripción y productos/servicios/importes autorizados. Revisa las entidades reales y reutiliza servicios existentes. No agregues campos nuevos a las órdenes ni inventes datos. Excluye costos, gastos, utilidades, notas privadas y fotografías. Respeta el plan Historial, los permisos y el tenant.

#### Prompt 7. Backend: plantilla y endpoint de orden

> Implementa la plantilla PDF de una orden utilizando PdfModule y el método de consulta anterior. Agrega el endpoint siguiendo las rutas actuales. Usa diseño profesional, tamaño carta y folios interno/externo diferenciados. Omite campos opcionales sin información. Controla textos largos y múltiples páginas. Devuelve application/pdf con nombre descriptivo y seguro, respetando permisos y planes. No almacenes el documento.

#### Prompt 8. Frontend: imprimir orden

> Agrega un botón de impresión en el detalle de la orden en Angular. Consume el endpoint como Blob mediante el HttpClient y la autenticación existentes. Permite visualizar el PDF, imprimirlo o descargarlo. Maneja carga, errores, bloqueos de ventanas emergentes y liberación de recursos temporales. Evita solicitudes duplicadas. Disponible también para usuarios autorizados del plan Historial.

### Etapa 4. PDF del historial del vehículo

#### Prompt 9. Backend: historial y clientes asociados

> Implementa la consulta del historial de órdenes de un vehículo con clientId opcional, ordenada de la más reciente a la más antigua. Agrega un método y, si es necesario, endpoint para obtener clientes distintos, cantidad de órdenes y cantidad de órdenes sin cliente, considerando todo el historial accesible. Usa el cliente original de cada orden, no el propietario actual. Si el modelo no conserva esa relación, reporta el bloqueo sin inventarla. Valida IDs y permisos, respeta el tenant y no agregues filtros de fecha.

#### Prompt 10. Backend: plantilla y endpoint de historial

> Implementa la plantilla PDF del historial mediante PdfModule y el endpoint correspondiente. Incluye logo, taller, vehículo, cantidad de órdenes, folios interno/externo, fecha, descripción y estado. Con clientId, filtra por ese cliente e incluye sus datos e importes solo si están autorizados. En el historial completo excluye datos personales de clientes e importes. No muestres notas privadas ni información interna. Repite encabezados de tabla y maneja múltiples páginas y textos largos. Disponible también en el plan Historial. No agregues rangos de fechas ni almacenes el PDF.

#### Prompt 11. Frontend: impresión inteligente del historial

> Agrega el botón «Imprimir historial» en la sección de órdenes del vehículo. Consulta el resumen completo de clientes asociados a las órdenes, no solo la página visible. Si no hay órdenes, muestra un aviso. Si todas pertenecen a un solo cliente, genera directamente el PDF filtrado por él. Si hay varios clientes, muestra un diálogo para elegir historial completo o por cliente, con cantidades. Si existe un cliente y órdenes sin cliente, ofrece ambas opciones; si todas carecen de cliente, genera el historial técnico completo. No atribuyas órdenes sin cliente al propietario actual. Reutiliza diálogos y visualización PDF existentes. Sin fechas; disponible para el plan Historial según permisos.

### Etapa 5. Pruebas y revisión

#### Prompt 12. Revisión integral

> Revisa la implementación de logotipos, PDF de órdenes e historial. Agrega las pruebas necesarias para los criterios de aceptación de este documento, especialmente plan Historial, roles, aislamiento multi-tenant, clientes múltiples y órdenes sin cliente, folio externo opcional, logo ausente o fallido y documentos de varias páginas. Ejecuta las pruebas y compilaciones existentes de backend y frontend, corrige regresiones y reporta resultados y pendientes. No agregues nuevas funcionalidades ni despliegues a producción.

## 7. Criterios de aceptación

### Logotipo

- [ ] Un administrador autorizado puede subir, visualizar, reemplazar y eliminar el logotipo de su taller, incluido el plan Historial.
- [ ] Se rechazan imágenes inválidas o demasiado grandes; WebP se normaliza para el PDF si se acepta en carga.
- [ ] Un error al reemplazar el logo no elimina el logo vigente.
- [ ] Ambos PDF muestran el logo conservando sus proporciones, o se generan correctamente sin él.
- [ ] Un tenant no puede consultar, modificar o reutilizar el logo de otro tenant.

### Orden individual

- [ ] El PDF muestra los campos reales disponibles y diferencia folio interno y externo.
- [ ] Una orden sin folio externo se imprime correctamente.
- [ ] No aparece fecha de entrega ni otro campo inexistente.
- [ ] Los datos restringidos no se incorporan al PDF.
- [ ] Se puede visualizar, imprimir o descargar desde Angular.

### Historial

- [ ] Sin órdenes: aviso claro.
- [ ] Todas las órdenes de un único cliente: generación directa sin diálogo.
- [ ] Varios clientes: diálogo completo/por cliente con conteos correctos, incluso con órdenes paginadas.
- [ ] Un cliente y órdenes sin cliente: ambas opciones; todas sin cliente: reporte técnico completo.
- [ ] Historial filtrado: solo las órdenes del cliente seleccionado, sin depender del propietario actual.
- [ ] Historial completo: sin datos personales de clientes ni importes.
- [ ] Folios internos y externos, fechas existentes, descripción y estado correctos.
- [ ] Listados largos: múltiples páginas, encabezados repetidos y textos legibles.
- [ ] No existen filtros de rango de fechas.

### Seguridad, disponibilidad y calidad

- [ ] Los dos tipos de PDF están disponibles en el plan Historial y respetan los permisos de los roles.
- [ ] Los endpoints de consulta y generación rechazan acceso cruzado entre tenants y asociaciones de cliente inválidas.
- [ ] Los datos financieros solo se incluyen cuando el plan y permisos lo permiten y corresponde al tipo de documento.
- [ ] No se almacenan los PDF ni se modifica Flutter.
- [ ] Pruebas y compilación de frontend y backend ejecutadas; resultados y pendientes documentados.

## 8. Cómo iniciar en Codex

Guardar este archivo en `docs/IMPLEMENTACION_PDF.md` dentro de la raíz de `taller-multi`.

Primer mensaje sugerido:

> Lee `docs/IMPLEMENTACION_PDF.md` completo. Contiene el contexto, alcance acordado, decisiones propuestas y 12 prompts para implementar la funcionalidad. Revisa la estructura y convenciones reales del proyecto. Por ahora ejecuta exclusivamente el Prompt 1. No avances a los siguientes prompts hasta que te lo indique. Al finalizar, informa los archivos modificados, pruebas realizadas y cualquier discrepancia o bloqueo.

Para continuar:

> Continúa con el Prompt 2 de `docs/IMPLEMENTACION_PDF.md`. Revisa la implementación anterior, respeta el alcance acordado y no avances al siguiente prompt.

Repetir el procedimiento para los prompts restantes.

## 9. Revisión integral — Prompt 12 (11 de diciembre de 2026)

Se revisaron la administración del logo, las consultas y plantillas PDF de orden e historial, los guards y políticas de planes, la selección de clientes y el visor Angular. No se encontraron regresiones en las verificaciones automatizadas ejecutadas. No se desplegó ni se ejecutaron migraciones sobre producción.

### Resultados reproducibles

| Verificación | Resultado |
| --- | --- |
| Backend: `npm test --workspace apps/taller-api` | 55 suites, 241 pruebas aprobadas |
| Backend: `npm run test:integration --workspace apps/taller-api` | 9 suites, 75 pruebas aprobadas, PostgreSQL local dedicado de pruebas |
| Frontend: `npm run test:pdf --workspace apps/taller-web` | 43 pruebas aprobadas |
| Frontend: `npm run test:history --workspace apps/taller-web` | 50 pruebas aprobadas |
| Frontend: `npm run test:home --workspace apps/taller-web` | 27 pruebas aprobadas |
| Compilación de backend y frontend | Ambas aprobadas; no implica despliegue |

Se añadieron tres pruebas del logotipo en Angular: conservación de la imagen vigente ante un reemplazo fallido; validación de tamaño/formato, ausencia y cancelación; reemplazo/eliminación y liberación de URLs temporales. Las pruebas usan HttpClient y el interceptor de autenticación, con respuestas HTTP controladas.

La cobertura existente incluye planes Historial/Esencial/Control/Facturación, roles y permisos de consulta, rechazo entre tenants, suscripciones inactivas, asociaciones originales orden-cliente, varios clientes, órdenes sin cliente, resúmenes no paginados, folios opcionales, importes desconocidos, logo ausente/fallido y textos de varias páginas. El esquema productivo exige cliente en las órdenes; los casos heredados sin cliente se simulan únicamente en el esquema desechable de pruebas.

### Pendientes de validación externa

- Prueba de aceptación en navegadores de escritorio y móviles con sus visores PDF nativos, impresión física y descarga. Las pruebas automatizadas del frontend simulan las APIs de ventana e impresión; no sustituyen esa comprobación.
- Prueba de humo de carga/lectura/eliminación contra una cuenta Cloudinary de pruebas. Las integraciones automatizadas sustituyen el almacenamiento remoto para no modificar recursos reales.
- Los campos estructurados privados se excluyen. Las descripciones de trabajo y folios externos son texto libre y se conservan; no existe anonimización automática de datos personales que alguien haya escrito en ellos. Antes de compartir un historial técnico con terceros, debe revisarse ese contenido. Cualquier política adicional de anonimización requiere definir el comportamiento esperado y sus límites.

Estos pendientes no se marcaron como aprobados ni se realizaron sobre producción. Los criterios de aceptación del documento conservan sus casillas para la validación final del responsable del producto.
