# Planes y capacidades de Multiservicios 24/7

Este documento es la matriz canónica de los paquetes. La base de datos utiliza los códigos
`history`, `essential`, `control` e `invoicing`; `basic` queda reservado exclusivamente para la migración
histórica que lo convierte en `essential`.

## Regla de autorización

Una operación tenant se permite solamente cuando se cumplen las cuatro condiciones:

1. La compañía está activa.
2. La suscripción está activa.
3. El plan incluye la capacidad del módulo.
4. El usuario tiene el permiso de la operación.

`company_admin` recibe automáticamente todos los permisos de usuario, pero continúa limitado por
las capacidades del plan. Los permisos personalizados se conservan al cambiar de plan; una
reducción oculta y bloquea el módulo, pero no borra permisos ni información.

## Matriz funcional

| Funcionalidad                   | Capacidad técnica  | Historial | Esencial | Control | Facturación |
| ------------------------------- | ------------------ | :-------: | :------: | :-----: | :---------: |
| Tablero operativo               | `dashboard`        |    No     |    Sí    |   Sí    |     Sí      |
| Clientes y empresas             | `customer_history` |    Sí     |    Sí    |   Sí    |     Sí      |
| Vehículos                       | `vehicle_history`  |    Sí     |    Sí    |   Sí    |     Sí      |
| Marcas y modelos                | `vehicle_catalog`  | Consulta  |    Sí    |   Sí    |     Sí      |
| Órdenes de historial            | `history_orders`   |    Sí     |    No    |   No    |     No      |
| Órdenes de servicio             | `service_orders`   |    No     |    Sí    |   Sí    |     Sí      |
| Conceptos libres                | `free_order_items` |    No     |    Sí    |   Sí    |     Sí      |
| Gastos                          | `expenses`         |    No     |    Sí    |   Sí    |     Sí      |
| Utilidad, gráficas y Excel      | `profitability`    |    No     |    Sí    |   Sí    |     Sí      |
| Usuarios, roles y permisos      | `user_management`  |    Sí     |    Sí    |   Sí    |     Sí      |
| Productos, servicios y unidades | `item_catalog`     |    No     |    No    |   Sí    |     Sí      |
| Proveedores                     | `suppliers`        |    No     |    No    |   Sí    |     Sí      |
| Compras                         | `purchases`        |    No     |    No    |   Sí    |     Sí      |
| Inventario, lotes y FIFO        | `inventory`        |    No     |    No    |   Sí    |     Sí      |
| Preparación y simulación fiscal | `invoicing`        |    No     |    No    |   No    |     Sí      |

## Historial

Plataforma selecciona `history` explícitamente. El alta de compañía sigue usando Esencial
cuando se omite `planCode`. Para consultar marcas y modelos, el catálogo de planes y el
resumen de suscripción devuelven `vehicle_catalog` en `readOnlyFeatures`.
La capacidad `history_orders` permite crear con `POST /api/history-orders` indicando
`customerId`, `vehicleId` y `workPerformed` (hasta 4000 caracteres, admite varias líneas).
El servidor asigna el folio, la fecha y el estado `pending`. Para editar el trabajo usa
`PATCH /api/history-orders/:id`. Para corregir el pago usa
`PATCH /api/history-orders/:id/payment-status` con `{"paymentStatus":"deposit"}`.
Los valores son `pending` (Pendiente), `deposit` (Anticipo) y `paid` (Pagado).
El estado operativo se cambia independientemente con `POST /api/history-orders/:id/status`.

El listado `GET /api/history-orders` admite búsqueda por cliente o placa y los filtros
`customerId` y `vehicleId`. El detalle incluye el registro de cambios.
Las órdenes simples tienen `mode: "simple"` y siguen accesibles después de subir de plan.
Las órdenes monetarias se crean y consultan en `/api/orders`, conservan sus conceptos y
`isPaid`, y tienen `mode: "monetary"`. Ambas modalidades comparten la secuencia de folios por compañía.

## Consulta de servicio y cambios de modalidad

`GET /api/service-history` reúne las dos modalidades y permite buscar por cliente, placa,
serie o folio, y filtrar por cliente o vehículo. `GET /api/service-history/:id` entrega el
mismo detalle de servicio. Ambos requieren `orders.view`. La ficha del vehículo usa
`GET /api/vehicles/:vehicleId/service-history`, que requiere además `vehicles.view` y
funciona aunque el vehículo solo tenga placa. La búsqueda por serie conserva la consulta de
vehículos con `vehicles.view` y devuelve sus órdenes únicamente a quien tenga `orders.view`.

| Plan activo | Crear | Consultar o modificar una simple existente | Consultar o modificar una monetaria existente |
| --- | --- | --- | --- |
| Historial | Simple | Consultar trabajo y pago. Editar trabajo, estado operativo o pago con el permiso correspondiente. | Solo consultar folio, fechas, estado operativo, cliente, vehículo y descripciones. El campo `paymentStatus` vale `null`. |
| Esencial, Control o Facturación | Monetaria | Consultar y corregir con los mismos permisos y reglas de estado. | Consultar y operar de acuerdo con el plan y los permisos actuales. |

La búsqueda, el detalle de servicio y la ficha del vehículo usan los mismos campos. En Historial,
el filtro por pago solo encuentra órdenes simples. Los conceptos monetarios históricos aportan
únicamente su descripción. Las notas privadas, cantidades, importes, costos y documentos fiscales
permanecen en sus módulos originales y vuelven a estar disponibles al recuperar el acceso.

Los reportes financieros, el tablero financiero, el Excel, las colas de facturación y el inventario
usan las órdenes monetarias de `orders`. Las simples se guardan en `history_orders`: incluso
con Anticipo o Pagado, el importe es desconocido. Se excluyen de ventas, ingresos, saldos, utilidad,
márgenes, promedios y conteos financieros, incluidos los de órdenes con precios faltantes.
El contador operativo de órdenes en la lista de clientes incluye ambas modalidades.

## Esencial

Esencial está orientado a talleres que compran insumos conforme los necesitan y no desean llevar
inventario. Las órdenes permiten servicios o productos capturados libremente, cobrables o usados
como insumo. El precio, el costo manual, los gastos y el estatus de cobro alimentan el tablero y los
reportes de utilidad.

Esencial no habilita catálogo de conceptos, proveedores, compras, existencias, lotes ni FIFO.

## Control

Control contiene todo Esencial y agrega catálogo de productos y servicios, proveedores, compras e
inventario. Los productos que controlan existencia generan lotes al confirmar compras y se consumen
por FIFO al terminar una orden. Los conceptos libres continúan disponibles como excepción.

## Facturación

Facturación contiene todo Control y habilita la preparación fiscal. En la fase actual solamente
existe configuración y simulación: cualquier documento debe identificarse como **simulación sin
validez fiscal**. No existe todavía PAC, CSD, XML timbrado, cancelación ante el SAT ni complementos
de pago, por lo que el producto no debe anunciarse como facturación electrónica real.

## Límites actuales

| Límite                  | Historial | Esencial | Control | Facturación |
| ----------------------- | :-------: | -------: | ------: | ----------: |
| Usuarios activos        |     3     |        3 |      10 |          25 |
| Sucursales configuradas |     1     |        1 |       3 |           5 |
| Facturas mensuales      |     0     |        0 |       0 |         100 |

Los valores se conservan por compatibilidad hasta tomar una decisión comercial. El sistema todavía
no cuenta con un módulo de sucursales ni timbrado real, por lo que esos límites no deben anunciarse
como funcionalidades disponibles.

## Brechas encontradas durante la auditoría

- Los campos fiscales del cliente ya existen dentro del formulario general de clientes. La captura
  todavía no está oculta para Esencial y Control; deberá ajustarse al implementar por completo la
  experiencia del paquete Facturación. La configuración del emisor sí está protegida por
  `invoicing`.
- Facturación cuenta con configuración del emisor, borradores desde órdenes, cálculo fiscal
  simulado, representación visual e historial. Continúan pendientes PAC, CSD, XML fiscal,
  timbrado y cancelación ante el SAT.
- `max_branches` y `max_monthly_invoices` están almacenados por compatibilidad, pero no tienen un
  módulo operativo completo que pueda aplicar esos límites.
- Los datos de proveedores, compras e inventario se conservan al reducir el plan, pero sus módulos
  quedan bloqueados fuera de Control y Facturación. La excepción explícita es Facturación →
  Control: las simulaciones existentes permanecen consultables en modo de solo lectura.

## Cambios de plan

- Esencial → Control habilita catálogo, proveedores, compras e inventario inmediatamente.
- Control → Facturación habilita el modo simulación. La creación o emisión continúa bloqueada hasta
  completar la configuración del emisor, activar su perfil y utilizar un receptor fiscal válido.
- Facturación → Control conserva documentos e historial y expone únicamente su consulta. Crear,
  editar, emitir, cancelar o modificar la configuración fiscal queda bloqueado en la API y el
  frontend.
- Control → Esencial conserva catálogos, proveedores, compras, existencias, lotes y movimientos,
  pero oculta sus pantallas y bloquea todas sus operaciones.
- Bajar de plan no elimina clientes, órdenes, catálogos, compras, inventario ni datos fiscales.
- La API rechaza operaciones de módulos fuera del plan aunque se invoque directamente la URL.
- En Historial, las copias históricas de conceptos monetarios se consultan mediante su descripción en el historial de servicio.
- Cada cambio conserva su registro en `company_subscription_history`.
- El plan se consulta desde PostgreSQL en cada petición autenticada; no queda congelado dentro del
  access token. Por ello, un cambio activo se aplica inmediatamente sin cerrar sesiones. Suspender o
  cancelar continúa revocando todas las sesiones de la compañía.
- Las compañías existentes permanecen en su plan actual hasta que el administrador de plataforma
  realice un cambio explícito.

## Administración desde plataforma

### Configuración de colaboradores y órdenes

Los cuatro paquetes comienzan con la asignación deshabilitada. El catálogo de planes devuelve
sus valores predeterminados en `orderAssignment`. La suscripción de la compañía y la sesión
devuelven en el mismo campo la configuración efectiva.

En `PATCH /api/subscriptions/companies/:companyId`, plataforma puede enviar
`orderAssignmentOverrides` junto con el plan y el estatus. Cada opción admite `true`,
`false` o `null` para volver a heredar el valor del paquete. Omitir una opción conserva su
ajuste, incluso al cambiar de plan. El listado de suscripciones de plataforma incluye estos ajustes.

- `enabled` permite asignar órdenes a colaboradores.
- `assigneeRequired` exige un responsable al registrar una orden.
- `workerAccessEnabled` permite que el colaborador consulte sus órdenes asignadas y agregue observaciones internas.

Las dos últimas opciones son independientes. Si la asignación está deshabilitada, ambas
quedan inactivas y la API rechaza los intentos explícitos de habilitarlas. Los ajustes previos
se conservan para cuando se reactive la asignación.

Las altas en `/api/orders` y `/api/history-orders` aceptan `assigneeId`. Crear requiere
`orders.create` y asignar un colaborador requiere además `orders.edit`. El colaborador
seleccionado debe estar activo y pertenecer al taller. Si el responsable es obligatorio,
el alta debe incluirlo.

En el `PATCH` de una orden editable, omitir `assigneeId` conserva la asignación, incluso
si el colaborador fue desactivado o la orden antigua sigue sin responsable. Enviar otro
identificador reasigna la orden. Enviar `null` permite quitar al responsable cuando la
asignación es opcional. Listados y detalles devuelven `assignee` con `id`, `fullName` e
`isActive`, o `null` cuando no hay responsable visible.

#### Observaciones internas en Mis órdenes

En órdenes de servicio y en Historial, un colaborador con acceso activo puede consultar y
agregar observaciones únicamente en sus órdenes asignadas. Al reasignar una orden, el nuevo
responsable puede leer las observaciones anteriores. Cada registro conserva su texto, autor,
fecha y hora de captura.

- `GET /api/worker-orders/:id/observations` devuelve las observaciones de la orden asignada.
- `POST /api/worker-orders/:id/observations` acepta de 1 a 50 entradas por envío en `items`.
  Cada entrada lleva solo `observation`, con texto de 1 a 500 caracteres tras recortar los
  espacios de los extremos. La API determina la autoría a partir de la sesión.
- `GET /api/service-history/:mode/:id/observations` permite la consulta administrativa con
  la asignación habilitada. El modo es `simple` para Historial y `monetary` para servicio.

Los listados autorizados muestran el total de observaciones de la orden (`observationCount`).
El distintivo verde indica que el responsable actual ya participó. El gris indica que solo hay
observaciones anteriores. Si el total es cero, se omite el distintivo.

Las observaciones son internas. No afectan cobros, inventario ni facturación y se excluyen de
los PDF de la orden y del historial, incluso cuando se filtra por cliente.

### Gestión de planes

La pantalla de suscripciones muestra por compañía el plan y estatus vigentes, sus capacidades y
los límites configurados. Al seleccionar otro plan presenta las capacidades y límites resultantes
antes de guardar.

Las reducciones de plan requieren una confirmación adicional. La confirmación separa los módulos
que quedarán bloqueados de aquellos que continuarán disponibles únicamente para consulta histórica
y recuerda que los datos y permisos personalizados se conservan. Esta administración no guarda
precios, promociones ni condiciones comerciales y no contiene periodos de prueba.
