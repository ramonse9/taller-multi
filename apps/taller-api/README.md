# Taller API

Backend NestJS/PostgreSQL multi-tenant con aislamiento mediante un schema por compañía. El proyecto anterior sólo se usó para entender el dominio; V2 no comparte código, migraciones ni seeds con él.

## Requisitos

- Node.js 22
- PostgreSQL 15 o superior (el entorno local usa PostgreSQL 17)

## Inicio local reproducible

1. Instala PostgreSQL 17 con `brew install postgresql@17` y arráncalo con `brew services start postgresql@17`. Como alternativa, `docker compose up -d postgres` inicia la misma versión en contenedor.
2. Copia `.env.example` a `.env` y reemplaza la contraseña de base de datos, los secretos JWT y las credenciales bootstrap. `.env` está ignorado por Git.
3. Crea el rol y la base indicados por `DATABASE_URL` cuando uses la instalación de Homebrew.
4. Instala dependencias desde la raíz del monorepo con `npm install`.
5. Ejecuta `npm run db:bootstrap` desde la raíz. El comando aplica la migración pública, carga los catálogos de manera idempotente y crea el administrador con Argon2id.
6. Ejecuta `npm run db:verify` para comprobar migraciones, catálogos, aislamiento de tablas tenant y administrador.
7. Inicia con `npm run dev:api` y abre `/docs`.
8. Autentica al administrador en `POST /api/auth/login` y registra la primera compañía en `POST /api/companies`. Este es exactamente el mismo flujo transaccional usado para compañías posteriores.

Los pasos internos también pueden ejecutarse por separado con `npm run db:migrate` y `npm run db:seed`. Repetir `db:bootstrap` no duplica catálogos ni usuarios, y no reemplaza la contraseña de un administrador existente. `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD` se exigen únicamente si todavía no existe un administrador de plataforma activo; pueden retirarse después del primer acceso verificado.

El `platform_admin` cambia o recupera su contraseña mediante un comando local interactivo; esta
operación no se expone en la aplicación web. Usa `npm run platform-admin:password:local` para la base
local y `npm run platform-admin:password:prod` para la base indicada por `.env.production.local`.
El procedimiento revoca todas las sesiones y queda registrado en una bitácora. Consulta la guía
[Cambio y recuperación de contraseña del platform_admin](docs/platform-admin-password.md) antes de
ejecutarlo.

## Onboarding y usuarios

`POST /api/companies` recibe los datos de la compañía, el `loginCode` público y un objeto `admin` con `fullName`, `username`, `phone`, `password`, `timezoneCode` y correo opcional. El cliente no elige el schema: el servidor lo genera como `_<consecutivo>_<tipo>_<nombre_comercial>`, por ejemplo `_0003_mul_melkars_diagnostico_automotriz`. Los tipos vigentes son `mul`, `car` y `mec`; el nombre se normaliza sin acentos, con guiones bajos y dentro del límite de 63 caracteres de PostgreSQL.

En una sola transacción registra la compañía, crea y migra su schema, registra la versión tenant y crea el primer `company_admin`. Un fallo en cualquiera de esos pasos revierte todo el onboarding. El consecutivo proviene de una secuencia PostgreSQL para impedir colisiones concurrentes, por lo que puede contener saltos cuando una transacción falla.

Los administradores tenant disponen de:

- `GET /api/users` y `GET /api/users/:id`: listado paginado y detalle, siempre limitados a su compañía.
- `POST /api/users`: creación con rol `admin` o `user`, según la jerarquía del administrador autenticado.
- `PATCH /api/users/:id`: usuario, nombre, celular, correo opcional, zona horaria, rol y activación.
- `DELETE /api/users/:id`: baja lógica para conservar referencias de auditoría.
- `PATCH /api/users/:id/password`: restablecimiento de contraseña por otro administrador.
- `PATCH /api/users/me/password`: cambio personal que exige la contraseña actual.

El código público de compañía se captura durante el onboarding, debe ser único y forma el acceso `usuario@codigo`, por ejemplo `yovany@melkars`. El correo ya no es obligatorio. Los usuarios existentes conservan su correo como acceso compatible y recibieron un `username` durante la migración. El celular es obligatorio para usuarios nuevos y usa formato internacional E.164, por ejemplo `+526671234567`; los registros antiguos sin celular deben completarlo cuando se editen.

La recuperación por OTP, SMS y WhatsApp fue retirada. Si un usuario pierde su contraseña, un administrador le asigna una contraseña temporal mediante `PATCH /api/users/:id/password`: `company_admin` puede restablecer a `admin` y `user`, mientras que `admin` solamente puede restablecer a `user`. La operación reinicia bloqueos e intentos fallidos, revoca todas las sesiones abiertas, activa `must_change_password` y registra una bitácora.

Cuando el único Administrador principal (`company_admin`) pierde su contraseña, el Administrador de plataforma puede restablecerla mediante `PATCH /api/companies/:companyId/admin/password`. Esta acción conserva la información y la jerarquía de la compañía; el Administrador principal deberá definir su contraseña definitiva en el siguiente inicio de sesión.

La API impide que un administrador se desactive o pierda su propio rol y garantiza que cada compañía conserve al menos un administrador activo. Las contraseñas nunca forman parte de una respuesta y se almacenan con Argon2id. Al crear, cambiar o restablecer una contraseña tenant, temporal o definitiva, se requieren entre 7 y 14 caracteres, con al menos una mayúscula (A–Z) y un número (0–9). Las minúsculas son opcionales. Las contraseñas existentes siguen siendo válidas para iniciar sesión y como contraseña actual al cambiarla. Al iniciar sesión con una contraseña temporal, la sesión sólo permite consultar la identidad y establecer una nueva contraseña válida.

Cada login crea una sesión servidor identificada por el `jti` del access token. El access token dura 15 minutos y se entrega en el cuerpo de la respuesta; el refresh token tiene vigencia móvil de 14 días y se establece exclusivamente mediante una cookie `HttpOnly`. `POST /api/auth/refresh` rota el refresh token de forma transaccional y devuelve un access token nuevo. `POST /api/auth/logout` revoca la sesión completa y elimina la cookie.

`public.auth_refresh_tokens` conserva la generación, expiración, consumo, revocación y reemplazo de cada token, pero almacena únicamente su hash HMAC. Reutilizar un token consumido revoca toda la sesión. Cambiar o restablecer una contraseña también revoca las sesiones y refresh tokens del usuario. Los endpoints de login, renovación y logout tienen límite de solicitudes y protección CSRF mediante validación exacta de `Origin` o `Referer` contra `CORS_ORIGINS`. En producción `AUTH_REQUIRE_TRUSTED_ORIGIN=true` hace obligatorio uno de esos encabezados; en desarrollo puede mantenerse en `false` para clientes no navegadores.

En desarrollo la cookie se configura como `taller_refresh_token`, sin `Secure`, para funcionar sobre localhost. Producción exige `AUTH_REFRESH_COOKIE_SECURE=true`; se recomienda `__Host-taller_refresh_token` con `Path=/` y sin `Domain`, o `__Secure-taller_refresh_token` cuando se requiera limitar el path. Access y refresh deben usar secretos distintos.

Las órdenes monetarias registran `paid_at` al marcarse como pagadas y lo limpian al volver a pendiente. La analítica distingue la utilidad generada —según el mes de terminación— del resultado cobrado —según el mes en que se registró el cobro—. `GET /api/profitability/analytics?months=6|12&endingMonth=YYYY-MM` entrega una serie mensual continua, resumen del mes final, cobrado contra pendiente y gastos confirmados por categoría. Requiere la capacidad `profitability` y el permiso `profitability.view`.

`synchronize` está deshabilitado y no forma parte de ningún comando.

## Catálogo de vehículos

Las marcas y modelos comienzan vacíos y se almacenan globalmente en `public`, por lo que una captura queda disponible para todas las compañías. Los nombres usan `citext`: no se pueden duplicar por diferencias de mayúsculas, y cada modelo es único dentro de su marca. Las bajas son lógicas para conservar vehículos históricos y cada alta o modificación registra al usuario responsable.

- `GET /api/catalogs/vehicle-brands`: marcas paginadas, con búsqueda y filtro de estado.
- `GET /api/catalogs/vehicle-brands/:id`: detalle de marca.
- `POST`, `PATCH` y `DELETE /api/catalogs/vehicle-brands`: alta, edición/reactivación y desactivación.
- `GET /api/catalogs/vehicle-models?brandId=<uuid>`: modelos paginados de una marca.
- `GET /api/catalogs/vehicle-models/:id`: detalle de modelo.
- `POST`, `PATCH` y `DELETE /api/catalogs/vehicle-models`: alta, edición/reactivación y desactivación.

Todos los usuarios autenticados pueden consultar. Sólo `platform_admin` y `company_admin` pueden modificar. Una marca desactivada no acepta modelos nuevos ni permite reactivar sus modelos.

## Fronteras actuales

La migración tenant base incluye clientes corporativos, clientes, vehículos, productos/servicios, órdenes, notas y conceptos, proveedores, compras, inventario FIFO, cotizaciones, gastos, empleados y nómina. Facturación electrónica, CFDI, PAC, emisores y pagos fiscales no están incluidos.

La primera vertical HTTP operativa es clientes y demuestra el patrón seguro que deben seguir los demás dominios: el schema nunca llega desde headers, query params ni body; se resuelve de nuevo en servidor dentro de un `QueryRunner`, y cada tabla se referencia de forma calificada.

### API de clientes

- `GET /api/clients?page=1&limit=20&search=&isActive=true`: listado filtrado y paginado.
- `GET /api/clients/total`: total de clientes activos.
- `GET /api/clients/:id`: detalle por UUID.
- `POST /api/clients`: creación.
- `PATCH /api/clients/:id`: actualización explícita y activación/desactivación.

La búsqueda trata `%` y `_` como texto, no como comodines introducidos por el cliente. El RFC se normaliza en mayúsculas y es único por tenant. Los campos de auditoría se obtienen exclusivamente del usuario autenticado.

## Pruebas de integración

La suite de integración levanta NestJS y usa PostgreSQL real. Crea una base dedicada, copia `.env.test.example` como `.env.test.local`, ajusta `TEST_DATABASE_URL` y ejecuta desde la raíz:

```bash
npm run test:integration
```

Como protección, la suite rechaza cualquier base cuyo nombre no termine en `_test`. Cada ejecución elimina y reconstruye `public` y los schemas tenant de esa base, aplica la migración y los seeds, y vuelve a dejarla vacía al finalizar. Verifica rollback del aprovisionamiento, schemas duplicados, aislamiento entre tenants, reutilización de conexiones, desactivación de usuarios y compañías, el flujo compañía → usuario → login → clientes, la ausencia del flujo OTP y el restablecimiento administrativo con jerarquía, desbloqueo y revocación de sesiones.

## Seguridad operativa

El propietario de migraciones necesita permiso para crear schemas y extensiones durante bootstrap. Para producción se recomienda separar ese rol del rol de runtime: el runtime sólo necesita conexión, DML sobre `public` y los schemas tenant, y capacidad de aprovisionamiento si la API de plataforma permanecerá habilitada. `REVOKE CREATE ON SCHEMA public FROM PUBLIC` se aplica en la migración inicial.

Ejecuta `npm test`, `npm run test:integration`, `npm run lint` y `npm run build` antes de desplegar. La configuración propuesta para Render está en [../../docs/render-production.md](../../docs/render-production.md).

Producción usa exclusivamente los artefactos compilados: `npm run db:bootstrap:prod`, `npm run db:verify:prod` y `npm run config:verify:prod`. La aplicación activa los hooks de cierre de NestJS para responder ordenadamente a `SIGTERM`.

El cambio único desde V1 utiliza `npm run db:reset-v1:prod`. Sin variables de autorización sólo genera una previsualización. La ejecución exige la frase `RESET_V1_AND_INSTALL_V2`, el nombre exacto de la base, `NODE_ENV=production`, el marcador V1, ausencia de V2 y cero conexiones adicionales. El procedimiento completo está documentado en la guía de Render; nunca debe configurarse como un pre-deploy recurrente.

## Contrato de órdenes para frontend

Todas las rutas de esta sección llevan el prefijo `/api`. Swagger publica los DTO completos en `/docs` fuera de producción.

| Operación | Método y ruta | Acceso |
|---|---|---|
| Listar planes | `GET /subscriptions/plans` | Sesión autenticada. |
| Crear compañía, consultar o cambiar suscripciones | `POST /companies`, `GET /subscriptions/companies`, `PATCH /subscriptions/companies/:companyId` | Plataforma. Seleccionar `planCode: "history"` explícitamente. Omitir el plan en el alta asigna Esencial. |
| Obtener sesión y capacidades | `POST /auth/login`, `PATCH /users/me/password` para la clave temporal, `GET /subscriptions/current` | Usar el token vigente y consultar `planCode`, `usable`, `features` y `readOnlyFeatures`. |
| Registrar cliente y vehículo | `POST /clients`, `POST /clients/:clientId/vehicles` | `customer_history` + `clients.create`, luego `vehicle_history` + `vehicles.create`. El vehículo admite `licensePlate` sin `numeroSerie`. |
| Elegir marca y modelo | `GET /catalogs/vehicle-brands`, `GET /catalogs/vehicle-models?brandId=…` | En Historial, `vehicle_catalog` es de consulta y requiere `vehicle_catalog.view`. |
| Crear simple | `POST /history-orders` | `history_orders` + `orders.create`. Enviar `customerId`, `vehicleId` y `workPerformed` (1–4000 caracteres, admite saltos de línea, requiere texto visible). |
| Crear monetaria | `POST /orders` | `service_orders` + `orders.create`. Enviar cliente, vehículo y `items`. |
| Listar o consultar detalle | `GET /history-orders`, `GET /history-orders/:id`, `GET /orders`, `GET /orders/:id` | `orders.view`. Las rutas de simples están disponibles en los cuatro planes. Las monetarias requieren `service_orders`. |
| Consultar ambas modalidades | `GET /service-history`, `GET /service-history/:id`, `GET /vehicles/:vehicleId/service-history` | `history_orders` o `service_orders`, más `orders.view`. La ficha requiere además `vehicles.view`. |
| Editar una orden | `PATCH /history-orders/:id`, `PATCH /orders/:id` | `orders.edit` y acceso a la modalidad. La simple en proceso permite editar trabajo, cliente, vehículo, folio externo y kilometraje. |
| Corregir pago | `PATCH /history-orders/:id/payment-status`, `PATCH /orders/:id/payment-status` | `orders.manage_payment` u `orders.edit`. Simple: `{"paymentStatus":"deposit"}`. Monetaria: `{"isPaid":true}`. |
| Cambiar estado operativo | `POST /history-orders/:id/status`, `POST /orders/:id/status` | `orders.change_status`. Cancelar requiere además `orders.cancel`. Enviar, por ejemplo, `{"status":"completed"}`. |

El kilometraje de entrada pertenece a cada visita. El campo opcional `mileageKm` admite enteros entre 0 y 2 147 483 647 km, ambos inclusive. Un valor nulo indica que se desconoce la lectura. La migración `1700000050000-order-mileage` deja las órdenes anteriores con kilometraje nulo y habilita el mismo campo `external_folio` de hasta 50 caracteres en las órdenes simples. Para actualizar la base de desarrollo configurada, ejecuta `npm run db:migrate` desde la raíz.

Al crear o editar una orden de cualquiera de las dos modalidades, enviar `mileageKm` como número entero de JSON y `externalFolio` como texto opcional. El servidor recorta los extremos del folio externo y reduce las secuencias de espacios a uno antes de validar los 50 caracteres. En un `PATCH`, omitir un campo conserva su valor. Enviar `null` borra el campo indicado. El folio externo también admite texto vacío o compuesto por espacios para borrarlo. Por ejemplo, `{"externalFolio":null,"mileageKm":0}` elimina el folio externo y registra una lectura de cero.

Historial incluye `customer_history`, `vehicle_history`, `history_orders` y `user_management`. El catálogo de marcas y modelos aparece en `readOnlyFeatures` como `vehicle_catalog`. La creación de órdenes monetarias corresponde a Esencial, Control y Facturación.

El servidor asigna `id`, folio y fecha. El folio se entrega como texto y se comparte entre modalidades dentro de cada compañía. Una simple empieza en `in_progress` y `pending` únicamente si cada seguimiento está activado; de lo contrario guarda `null` en el campo correspondiente. El pago admite `pending` (Pendiente), `deposit` (Anticipo) y `paid` (Pagado). El estado operativo admite `in_progress`, `completed` y `cancelled`. Ambos estados se actualizan independientemente.

En `GET /service-history` y `GET /history-orders`, usar `search` para placa, cliente, folio, serie, marca o modelo. Para coincidencia exacta usar `customerId` o `vehicleId`. También se puede filtrar por `status` y `paymentStatus`. La ficha por vehículo usa su ID y acepta `page` y `limit`. Los tres listados devuelven `items`, `page`, `limit`, `totalItems`, `totalPages` y `hasNextPage`, con la visita más reciente primero. La página inicial es 1 y el límite predeterminado es 20 (máximo 100).

Los detalles y cada elemento de `items` del historial devuelven `folio` (texto), `externalFolio` (texto o `null`) y `mileageKm` (entero o `null`). La lectura corresponde a esa visita. Mostrar `0` como «0 km» y omitir la lectura cuando sea `null`.

### Ejemplos de respuesta

Los ejemplos muestran los campos que usa el frontend para elegir la vista. Los detalles incluyen además las referencias, fechas y campos de trazabilidad documentados en Swagger.

**Simple**, detalle de `GET /history-orders/:id`. El historial de cambios viene en `events`.

```json
{
  "id": "4435b072-b994-47bb-9466-a24eff9c360f",
  "mode": "simple",
  "folio": "1",
  "externalFolio": null,
  "mileageKm": 82400,
  "status": "in_progress",
  "workPerformed": "Se cambió la bomba de agua y se revisaron las mangueras",
  "paymentStatus": "paid"
}
```

**Monetaria**, detalle de `GET /orders/:id` en Esencial o superior. Los decimales de respuesta se entregan como texto y la visibilidad de costos depende de los permisos.

```json
{
  "id": "071a1750-2f85-4ee8-b2ec-09821ed1061f",
  "mode": "monetary",
  "folio": "2",
  "externalFolio": "T-084",
  "mileageKm": 89100,
  "status": "completed",
  "isPaid": true,
  "total": "200.00",
  "items": [{"description":"Cambio de aceite","quantity":"2.000","unitPrice":"100.00"}]
}
```

**Monetaria anterior consultada con Historial**, misma orden en `GET /service-history/:id`.

```json
{
  "id": "071a1750-2f85-4ee8-b2ec-09821ed1061f",
  "view": "service_history",
  "mode": "monetary",
  "folio": "2",
  "externalFolio": "T-084",
  "mileageKm": 89100,
  "openedAt": "2026-12-01T16:00:00.000Z",
  "closedAt": "2026-12-01T18:00:00.000Z",
  "customer": {"id":"b6a786d7-9af0-4a19-b5da-a3fd80eeeddd","type":"person","displayName":"Lucía"},
  "vehicle": {"id":"84ec28e1-51bc-4c67-9e67-76571b5d4112","brandName":"Toyota","modelName":"Corolla","year":2020,"color":"Gris","numeroSerie":null,"licensePlate":"ABC-712"},
  "status": "completed",
  "workPerformed": "Cambio de aceite",
  "paymentStatus": null
}
```

Cuando `view` vale `service_history`, renderizar la proyección de servicio. En los detalles propios de cada modalidad, elegir la vista por `mode`. Un pago `null` en la proyección monetaria de Historial significa “oculto”. El filtro por pago en ese plan solo encuentra simples. Conservar el ID al navegar. Para editar, comprobar modalidad, estado operativo, capacidad y permiso. Al subir de plan se conserva el texto y pago de las simples. Sus importes son desconocidos y quedan fuera de ingresos, utilidad, inventario, facturación y exportaciones financieras.

### Errores que debe manejar la interfaz

| HTTP | Comportamiento |
|---|---|
| 400 | Revisar campos y estado. La simple rechaza texto vacío, más de 4000 caracteres, campos financieros incluso en cero, y transiciones inválidas. |
| 401 | Sesión inválida, revocada o compañía inactiva. |
| 403 | Plan o permiso insuficiente, cambio de plan durante la operación o cambio de contraseña temporal pendiente. |
| 404 | ID inexistente en el recurso y la compañía actuales. Una monetaria no puede editarse como simple. |
| 422 | En la captura de una simple, cliente o vehículo inactivos, ajenos o sin relación válida. |

Los errores incluyen `statusCode`, `message` (texto o lista), `path` y `timestamp`. Los accesos financieros directos también validan el plan. La excepción de lectura de facturas históricas al pasar de Facturación a Control se limita a ese plan. [Matriz completa de capacidades](docs/subscription-plans.md)

### Número de serie del vehículo: 10 o 17 caracteres

`POST /clients/:clientId/vehicles` y `PATCH /clients/:clientId/vehicles/:id`
aceptan `numeroSerie` con exactamente 10 o 17 caracteres: letras A–Z y números,
sin I, O ni Q. Se eliminan espacios exteriores y se convierte a mayúsculas;
los espacios internos se rechazan. No se comprueba el dígito verificador.

En creación, omitir el campo lo guarda como `null`. En edición, omitirlo conserva
el valor; enviar `null`, `""` o solo espacios lo borra. Las respuestas conservan
la serie completa sin recortar. Por ejemplo: `{"numeroSerie":"1HGBH41JXMN109186"}`.

Antes de usar esta captura en desarrollo, aplica la migración pública
`1700000051000-vehicle-serial-length.ts` desde la raíz del repositorio:

```bash
npm run migration:public:run --workspace=apps/taller-api
```

El comando usa la conexión de `apps/taller-api/.env`. La migración amplía
`vehicles.serial_number` a `varchar(17)` y actualiza el CHECK en todos los tenants
existentes sin cambiar sus datos ni la unicidad actual. Las compañías nuevas
reciben el esquema base v32. La reversión se bloquea si existen series de 17
caracteres para impedir pérdida de información.

Esta etapa no modifica el buscador ni el contrato de historial compartido por
serie; su adaptación y la captura de 17 caracteres en frontend se realizan por
separado.

### Búsqueda parcial por serie en los listados

El frontend usa el parámetro general `search`, no un parámetro `numeroSerie`:

| Endpoint (prefijo `/api`) | Uso | Filtros que se conservan |
| --- | --- | --- |
| `GET /orders` | Órdenes monetarias | `customerId`, `vehicleId`, `status`, `isPaid`, `pendingInvoicing`, `page`, `limit` |
| `GET /history-orders` | Órdenes simples | `customerId`, `vehicleId`, `status`, `paymentStatus`, `page`, `limit` |
| `GET /service-history` | Proyección de servicio de ambas modalidades | `customerId`, `vehicleId`, `status`, `paymentStatus`, `page`, `limit` |

Ejemplo: `/api/service-history?search=MN109&page=1&limit=20`.
Se quitan espacios exteriores y se busca una secuencia literal en cualquier
posición, sin distinguir mayúsculas. La coincidencia por serie participa solo
si el término tiene de 3 a 17 caracteres. No se exige la longitud de captura
(10 o 17). Una serie de 10 solo coincide con fragmentos realmente almacenados.
`%`, `_` y `\` no actúan como comodines. El máximo general de `search` sigue
siendo 100. Ausente, vacío o compuesto solo por espacios consulta sin filtro de texto.
Después de quitar espacios exteriores, un término de 1 o 2 caracteres devuelve
HTTP 400 con el mensaje «Escribe al menos 3 caracteres para buscar». El mínimo
de 3 aplica a todos los campos del buscador, incluido cliente, placa y folio.
Los términos de más de 17 caracteres pueden coincidir con otros campos, pero
no con la serie. Los filtros por ID, estatus, pago y paginación siguen funcionando
con `search` vacío.

Los resultados son órdenes/visitas individuales, con identidad del vehículo;
no se fusionan vehículos por coincidencias. Se conservan autorización por plan
y permisos, aislamiento tenant, proyección sin importes y ordenamiento previo.
`GET /vehicles/:vehicleId/service-history` mantiene la consulta por ID y
paginación; el historial compartido `GET /vehicles/history?numeroSerie=...`
conserva su contrato anterior y no es el endpoint de búsqueda parcial.
No se requiere una migración adicional para esta búsqueda.

### Elegir un vehículo sin mezclar historiales

1. Busca candidatos mediante `GET /api/service-history?search=1234567890`.
   Cada elemento es una visita, no un vehículo fusionado. Contiene `vehicle.id`,
   `vehicle.brandName`, `modelName`, `licensePlate`, `numeroSerie` y
   `customer.id`/`displayName`. Si la interfaz agrupa candidatos, debe hacerlo
   por `vehicle.id`, no por serie ni por sufijo. Un vehículo con varias visitas
   puede aparecer varias veces en esta búsqueda paginada.
2. Al seleccionar un candidato, consulta
   `GET /api/vehicles/:vehicleId/service-history?page=1&limit=20` con ese ID.
   Requiere `vehicles.view` y `orders.view`, además del plan habilitado. Devuelve
   solo las visitas de ese vehículo dentro de la compañía autenticada, de más
   reciente a más antigua. Un ID de otra compañía devuelve 404.
3. `GET /api/vehicles/history?numeroSerie=ABCDEFG1234567890` conserva su finalidad
   de historial compartido entre registros de clientes de la misma compañía.
   Ahora admite **10 o 17 caracteres exactos**; no acepta fragmentos ni compara
   sufijos. Normaliza mayúsculas y espacios exteriores. Requiere `vehicles.view`;
   sin `orders.view`, los vehículos se muestran con `orders: []` y `totalOrders: 0`.
   Cada registro permanece separado en `matches`, con su ID y su cliente.

Por ejemplo, `ABCDEFG1234567890` y `RSTUVWX1234567890` aparecen al buscar
`search=1234567890`, pero seleccionar cualquiera de sus IDs devuelve solamente
sus propias visitas. Consultar el historial compartido con
`numeroSerie=1234567890` encuentra únicamente vehículos que tengan registrados
esos 10 caracteres exactos, no los dos números completos anteriores.

La proyección de servicio sigue sin conceptos estructurados ni importes. Al
bajar a Historial, las órdenes monetarias conservan su modalidad y muestran
`paymentStatus: null`; no se convierten en órdenes simples. No hay cambios en
unicidad, asignación de órdenes, permisos ni schemas por esta etapa.


### Seguimiento de Historial por compañía (B1)

Las preferencias `historyTrackOperationalStatus` y `historyTrackPayment` son booleanos independientes
almacenados en `public.company_subscriptions`. Solo administración de plataforma puede configurarlos:

- `POST /api/companies`: con `planCode: "history"`, admite ambas preferencias opcionales;
  omitirlas crea una compañía Historial con ambos valores `false`. El plan predeterminado sigue siendo Esencial.
- `PATCH /api/subscriptions/companies/:companyId`: enviar `planCode`, `status` y las preferencias
  que se deseen cambiar. Omitir una preferencia conserva su valor, incluido al cambiar de plan.
  Enviar preferencias con otro plan devuelve HTTP 400. `null`, cadenas y números no son booleanos válidos.
- `GET /api/subscriptions/companies`: plataforma consulta los valores de cada compañía.
- `GET /api/subscriptions/current`, `GET /api/auth/me` y el contexto `user.subscription` del login
  entregan ambas preferencias al taller. Las reglas existentes de suscripciones inactivas se conservan.

Ejemplo de actualización:

```json
{
  "planCode": "history",
  "status": "active",
  "historyTrackOperationalStatus": true,
  "historyTrackPayment": false
}
```

Aplicar antes de iniciar la API actualizada:

```bash
npm run migration:public:run --workspace=apps/taller-api
```

La migración `1700000052000-history-tracking-settings` conserva ambas preferencias en `true`
para todas las compañías existentes; no cambia órdenes, pagos ni asignaciones de plan.
El bootstrap incluye esta migración. No requiere migración de schemas tenant.
B2 aplica estas preferencias a las órdenes simples. No cambia el comportamiento operativo de los planes monetarios.


### Órdenes simples y seguimiento opcional (B2)

Aplicar también `1700000053000-history-order-tracking` con el mismo comando de migraciones públicas.
La base tenant pasa a versión 33. La migración conserva valores anteriores y admite `null` en órdenes
simples y sus eventos. Los tenants nuevos reciben el mismo esquema. No permite revertir si existen
órdenes o eventos sin seguimiento, para evitar inventar estados al restaurar restricciones.

Cada seguimiento es independiente. Una nueva orden guarda `status: null` o `paymentStatus: null`
si ese seguimiento está desactivado. Reactivarlo no modifica órdenes ni eventos existentes: `null`
continúa significando **Sin seguimiento** hasta una actualización explícita y autorizada. Las nuevas
órdenes posteriores sí usan los valores iniciales habituales.

Las respuestas simples de `/api/history-orders` (listado, detalle y escrituras), `/api/service-history`
y `/api/vehicles/:vehicleId/service-history` incluyen:

```json
{
  "mode": "simple",
  "status": null,
  "paymentStatus": null,
  "tracking": { "operationalStatusEnabled": false, "paymentEnabled": false },
  "actions": { "edit": true, "changePayment": false, "allowedStatuses": [] }
}
```

`tracking` indica qué controles y etiquetas mostrar. `actions` combina configuración, permisos y estado
para cada orden; no debe deducirse edición solo a partir de `status`. Si se habilita estatus, una orden
con `null` se puede editar y su primera transición puede establecer cualquier estado permitido por el rol.
Cancelar sigue requiriendo `orders.cancel`. Un usuario de consulta recibe acciones desactivadas.
Las proyecciones monetarias conservan su contrato: no incluyen estas propiedades y su pago oculto
sigue siendo `null`, que en esa modalidad no significa Sin seguimiento.

- `PATCH /api/history-orders/:id`: con seguimiento operativo apagado puede corregir texto, folio externo
  y kilometraje aunque el estado guardado sea terminado o cancelado. No cambia estados ni pago.
  Con seguimiento operativo encendido, permite edición en proceso o sin seguimiento.
- `POST /api/history-orders/:id/status`: HTTP 400 si el seguimiento operativo está apagado.
- `PATCH /api/history-orders/:id/payment-status`: HTTP 400 si el seguimiento de pago está apagado.
- `GET /api/history-orders`: HTTP 400 al enviar `status` o `paymentStatus` si su seguimiento está apagado.
- `GET /api/service-history`: aplica ese rechazo para compañías Historial. En planes superiores
  mantiene filtros monetarios; las órdenes simples sin valor no coinciden con filtros de estado o pago.
- IDs de cliente/vehículo, búsqueda y paginación funcionan sin filtros de seguimiento.

Los payloads de creación/edición general no admiten `status` ni `paymentStatus`; se usan los endpoints
específicos. Configuración y creación/escritura se serializan con cambios de suscripción. Las preferencias
persistidas también gobiernan las órdenes simples antiguas después de subir de plan, sin modificar las
órdenes monetarias ni los consumidores de `isPaid`.

### Contrato definitivo: cambios de plan y seguimiento (B3)

Las preferencias pertenecen a la compañía y se conservan al subir o bajar de plan si se omiten en
la actualización de suscripción. Bajo Esencial, Control o Facturación, **las nuevas órdenes son
monetarias**, aunque las preferencias de Historial estén apagadas. Las órdenes simples anteriores
siguen siendo simples: conservan trabajo, folios, kilometraje, estados, pagos y eventos originales.
Las preferencias guardadas continúan gobernando exclusivamente esas órdenes simples.

Al volver a Historial se recuperan las mismas preferencias. No se convierten órdenes monetarias en
simples. El detalle monetario original, sus conceptos, precios, costos, notas financieras, cobros y
facturas siguen inaccesibles por las rutas monetarias. La proyección de servicio permite consultar
trabajos y datos de entrada; no permite editar la orden monetaria ni revela su pago. Al regresar a
un plan autorizado, los datos originales vuelven a estar disponibles bajo sus permisos normales.

| Respuesta | Cómo distinguirla | Presentación y edición |
| --- | --- | --- |
| Orden simple, en cualquier plan autorizado | `mode: "simple"` | Mostrar trabajo y datos de entrada. Usar `tracking` y `actions`. Sin importes ni facturación. |
| Orden monetaria completa | `mode: "monetary"`, endpoint `/orders` | Flujo monetario habitual, con `isPaid`, conceptos y totales. |
| Orden monetaria consultada desde Historial | `mode: "monetary"`, `view: "service_history"` | Solo servicio, sin importes ni acciones de edición; `paymentStatus: null` significa **pago oculto**. |

Una proyección `view: "service_history"` también puede contener órdenes simples: el frontend debe
consultar `mode`. Las acciones de una simple se ejecutan en `/history-orders/:id`, nunca en `/orders`.

#### Opciones y contexto

- `historyTrackOperationalStatus` y `historyTrackPayment`: booleanos de la suscripción.
- Creación: `POST /api/companies` admite ambas opciones con `planCode: "history"`; se omiten para
  conservar el valor inicial `false`. Las compañías anteriores a la migración conservaron `true`.
- Configuración: `PATCH /api/subscriptions/companies/:companyId`, solo plataforma; requiere
  `planCode` y `status`, y admite una o ambas preferencias cuando el plan destino sea Historial.
- Consulta: `GET /api/subscriptions/companies` para plataforma; `GET /api/subscriptions/current`,
  `GET /api/auth/me` y `user.subscription` del login para el taller.

#### Campos y acciones de una orden simple

`status`: `in_progress`, `completed`, `cancelled` o `null`.
`paymentStatus`: `pending`, `deposit`, `paid` o `null`.
En una simple, `null` siempre significa **Sin seguimiento registrado**, no deuda, pago ni trabajo en proceso.
Cuando una opción está apagada se oculta su presentación y control, incluso si la orden conserva un
valor histórico. Reactivarla recupera ese valor, pero nunca rellena los nulos.

```json
{
  "mode": "simple",
  "status": null,
  "paymentStatus": null,
  "tracking": { "operationalStatusEnabled": true, "paymentEnabled": true },
  "actions": {
    "edit": true,
    "changePayment": true,
    "allowedStatuses": ["in_progress", "completed", "cancelled"]
  }
}
```

Este fragmento corresponde a un administrador después de reactivar ambas opciones en una orden
creada sin seguimiento. La lista de transiciones depende del estado y los permisos efectivos.
`actions.edit` autoriza editar datos de la orden; no concede permisos de edición del registro maestro
del cliente o vehículo. No ofrecer cotizar, cobrar un importe ni facturar una simple.

| Operación | Endpoint | Permiso y condiciones |
| --- | --- | --- |
| Listar / consultar simples | `GET /api/history-orders`, `GET /api/history-orders/:id` | `orders.view`; Historial o capacidad `service_orders`. |
| Crear simple | `POST /api/history-orders` | `orders.create` y capacidad `history_orders`; iniciales solo para seguimientos activos. |
| Editar simple | `PATCH /api/history-orders/:id` | `orders.edit` y `actions.edit`; conserva estado y pago. |
| Establecer estatus | `POST /api/history-orders/:id/status` | `orders.change_status`, seguimiento activo y transición autorizada; cancelar exige además `orders.cancel`. |
| Establecer pago | `PATCH /api/history-orders/:id/payment-status` | `orders.edit` o `orders.manage_payment`, seguimiento activo; sin monto. |
| Consultar servicio | `GET /api/service-history`, `GET /api/service-history/:id` | `orders.view`; proyección sin importes. |
| Visitas por ID de vehículo | `GET /api/vehicles/:vehicleId/service-history` | `vehicles.view` y `orders.view`; admite paginación. |

Los listados generales conservan búsqueda, IDs de cliente y vehículo, paginación y orden cronológico.
En Historial, no enviar filtros `status` o `paymentStatus` si su opción está apagada. Los filtros
financieros de planes superiores no incluyen simples sin valor registrado como pendientes ficticios.

Errores relevantes:

- **400**: seguimiento apagado al modificar o filtrar, transición inválida, payload no admitido,
  búsqueda de menos de tres caracteres o formato inválido.
- **401 / 403**: sesión inválida, compañía/suscripción inactiva o acceso sin plan/permiso autorizado,
  según las reglas existentes de autenticación y guards.
- **404**: orden ajena, inexistente o de modalidad distinta al endpoint solicitado.
- **422**: cliente/vehículo inactivos o asociación inválida al crear o editar.

Las simples se excluyen de ingresos, ventas, saldos, costos, utilidad, márgenes, promedios financieros,
pendientes de facturar y movimientos de inventario, aunque estén Pagadas o tengan Anticipo.
Su importe es desconocido. Los conteos operativos de clientes y visitas sí pueden incluirlas.

B3 no agrega migraciones. Antes de desplegar deben estar aplicadas las migraciones públicas de B1
(`1700000052000-history-tracking-settings`) y B2 (`1700000053000-history-order-tracking`).

### Logotipo del taller

Los roles `company_admin` y `admin` pueden administrar el logo de su propio taller con una suscripción activa, incluido Historial. La API obtiene la compañía de la sesión.

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | `/api/company/logo` | Imagen PNG. Devuelve 404 si el taller aún no tiene logo. |
| PUT | `/api/company/logo` | Sube o reemplaza el archivo del campo multipart `logo`. Devuelve 204. |
| DELETE | `/api/company/logo` | Quita la asociación. Devuelve 204, incluso si el logo ya estaba ausente. |

Configura `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en el entorno de la API y aplica las migraciones públicas. La carga admite JPG, PNG y WebP estáticos de hasta 2 MiB, 16 millones de píxeles y 8192 píxeles por lado. La API guarda un PNG autenticado de hasta 1024 píxeles por lado, conservando las proporciones.

Cada reemplazo crea un recurso nuevo. La API confirma el cambio en PostgreSQL antes de retirar el anterior. Si Cloudinary falla durante la limpieza, la eliminación queda registrada y se reintenta automáticamente.

### Autorización para PDF de órdenes e historiales

Los controladores de PDF usarán `@OrderPdfAccess(scope)` desde `src/pdf/order-pdf-access.ts` en un controlador dedicado. El decorador reúne los guards existentes de sesión, roles, suscripción y permisos. Admite los roles tenant `company_admin`, `admin` y `user`, con acceso automático del administrador principal según la política actual.

| Ámbito | Permisos de consulta | Capacidades del plan | Datos habilitados |
| --- | --- | --- | --- |
| `order` | `orders.view` | `history_orders` o `service_orders` | Cliente original e importes monetarios si el plan incluye `service_orders` |
| `vehicle-history` | `orders.view` y `vehicles.view` | Capacidad de órdenes y `vehicle_history` | Historial técnico |
| `customer-history` | `orders.view` y `vehicles.view` | Capacidad de órdenes y `vehicle_history` | Cliente seleccionado e importes monetarios si el plan incluye `service_orders` |

Las consultas de datos usarán `OrderPdfPolicyService.run(user, scope, query)`, exportado por `PdfModule`. El callback recibe el QueryRunner, el schema resuelto en el servidor y la visibilidad permitida. La política vuelve a consultar la suscripción y utiliza la transacción de `TenantSessionService`, que comprueba el plan bajo el bloqueo de la compañía.

En las consultas y plantillas de las siguientes etapas se deben seleccionar explícitamente los campos públicos. Costos, utilidades, gastos, notas privadas y fotografías se excluyen de todos los PDF. Las órdenes simples conservan su naturaleza sin importes, incluso en planes superiores. La consulta de clientes asociados usa el mismo ámbito de historial y debe validar la relación original entre orden, cliente y vehículo dentro del schema recibido.

### Datos para el PDF de una orden

`OrderPdfDataService.getOne(user, id, mode)`, exportado por `PdfModule`, consulta una orden de modalidad `simple` o `monetary`. Entrega nombre y logo opcional del taller, folios, fecha de apertura, estatus, kilometraje, cliente original, vehículo y trabajo realizado. La modalidad identifica la tabla original, también después de cambiar de plan.

La consulta usa `OrderPdfPolicyService` y selecciona los campos públicos en una sola sentencia SQL para conservar coherencia entre cabecera y conceptos. Los importes se entregan como texto decimal y los valores desconocidos conservan null. En Historial, los conceptos monetarios se reducen a tipo y descripción. El logo se recupera mediante `CompanyLogoService`; si falla, el resultado conserva los datos con logo null.

### PDF de una orden

| Método | Ruta | Documento |
| --- | --- | --- |
| GET | `/api/orders/:id/pdf` | Orden monetaria; en Historial muestra únicamente su proyección técnica. |
| GET | `/api/history-orders/:id/pdf` | Orden simple, también después de pasar a un plan superior. |

Ambas rutas requieren una sesión tenant activa y `orders.view`, con las políticas de roles y planes anteriores. La modalidad se determina por la ruta, no por el plan actual. Un ID inválido devuelve 400; una orden inexistente, ajena o de otra modalidad devuelve 404. Los bloqueos de sesión, suscripción o permisos conservan los 401/403 del flujo de autenticación existente.

La respuesta es `application/pdf`, con `Content-Disposition: inline; filename="orden-servicio-<folio>.pdf"` (o `orden-simple-<folio>.pdf`) y `Cache-Control: private, no-store`. El nombre usa únicamente el folio interno saneado. El documento se construye en memoria mediante `OrderPdfService`, la consulta del Prompt 6 y `PdfService.render`; no se vuelve a descargar el logo ni se almacena el PDF.

La plantilla usa tamaño carta, logo opcional, folios diferenciados, fechas identificadas en UTC, campos opcionales omitidos, encabezados de tabla repetidos y numeración de páginas. Las órdenes simples y la proyección de Historial no muestran columnas monetarias ni totales. Los precios desconocidos se indican como «Sin precio» y el total desconocido como pendiente de cotización; los conceptos no cobrables se identifican sin inventar un precio. Se excluyen costos, utilidades, gastos, notas privadas y fotografías. La integración de impresión en Angular corresponde al Prompt 8.

### Consulta para el historial PDF del vehículo (Prompt 9)

`VehicleHistoryPdfDataService`, exportado por `PdfModule`, incorpora:

- `getHistory(user, vehicleId, clientId?)`: reúne todas las órdenes simples y monetarias del vehículo, ordenadas por fecha de apertura descendente, folio numérico descendente y modalidad/ID como desempate estable. Devuelve taller y logo opcional, vehículo, `totalOrders` y `orders`. No usa paginación, búsqueda ni filtros por fecha o estado.
- `getCustomerSummary(user, vehicleId)`: cuenta el mismo conjunto completo y devuelve `vehicleId`, `totalOrders`, `customerCount`, `ordersWithoutCustomer` y `customers: [{ id, displayName, orderCount }]`. Los clientes se distinguen por ID, aunque tengan el mismo nombre; la lista se ordena por nombre e ID. No descarga el logo ni consulta precios para elaborar el resumen.

El resumen está disponible en **`GET /api/vehicles/:vehicleId/service-history/customers`** con sesión tenant activa, `vehicles.view`, `orders.view`, capacidad `vehicle_history` y `history_orders` o `service_orders`. Reutiliza `OrderPdfAccess` y `OrderPdfPolicyService`, también en Historial. Responde con `Cache-Control: private, no-store`. No admite parámetros de consulta: fechas, paginación y otros filtros devuelven 400 para evitar conteos parciales.

Ambas consultas usan el `customer_id` registrado en cada orden, independiente del propietario actual del vehículo, e incluyen clientes inactivos y órdenes canceladas. El esquema actual exige esa relación; no se añade ninguna migración. El conteo sin cliente contempla registros heredados sin asociación y nunca los atribuye al propietario actual.

Sin `clientId`, el historial técnico omite el cliente y todos los importes. Con `clientId`, valida que ese cliente tenga órdenes del vehículo en el tenant, incluye sus datos y añade `total` solo a órdenes monetarias cuando el plan permite `service_orders`. Los totales desconocidos conservan `null`; las simples no adquieren importes. Nunca incluye costos, gastos, utilidad, notas privadas, fotografías ni datos de auditoría internos. Folios y descripciones provienen de los campos públicos de servicio existentes.

Cada método obtiene sus datos en una sola sentencia SQL dentro de la política tenant, para que conteos, relaciones y filas compartan la misma instantánea. Un vehículo sin órdenes devuelve listas vacías y conteos en cero; un vehículo inexistente o ajeno devuelve 404. Un `clientId` inválido devuelve 400; uno inexistente, ajeno o sin órdenes para ese vehículo devuelve 404. El fallo del logo no impide obtener el historial.

Esta etapa agrega únicamente la consulta interna y el endpoint JSON del resumen. La plantilla y el endpoint PDF del historial corresponden al Prompt 10.

### PDF del historial del vehículo (Prompt 10)

`GET /api/vehicles/:vehicleId/orders/pdf` genera el historial técnico completo. Admite únicamente `clientId` opcional para filtrar por el cliente registrado en las órdenes. Reutiliza la consulta y las políticas del Prompt 9; exige `vehicles.view`, `orders.view` y las capacidades de órdenes e historial del vehículo, también en Historial. IDs inválidos y parámetros no admitidos devuelven 400; vehículos ajenos o clientes sin órdenes para ese vehículo devuelven 404.

Devuelve `application/pdf`, disposición `inline`, nombre seguro y `Cache-Control: private, no-store`. Incluye identidad del taller, vehículo, cantidad de órdenes, folios diferenciados, fechas UTC, trabajos y estados, con encabezados repetidos. El historial completo excluye campos de clientes e importes. El filtrado muestra el cliente y los importes únicamente cuando la consulta los autoriza. Los acumulados suman centavos exactamente y señalan los registros sin importe o sin cotizar, sin convertirlos en ventas de valor cero. Sin órdenes se genera un documento con un aviso. No almacena documentos ni incorpora notas privadas, costos, gastos o utilidades. La integración del botón de historial en Angular queda para el Prompt 11.
