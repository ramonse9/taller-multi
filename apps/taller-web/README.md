# Taller Web

Frontend Angular nuevo para el backend multi-tenant V2. No comparte código con `p-tc-frontend-v2`; el proyecto anterior permanece como referencia funcional durante la migración.

## Desarrollo

```bash
npm install
npm start
```

La configuración de desarrollo consume `http://localhost:3000/api`. La aplicación incluye login y restauración de sesión mediante `/auth/refresh` y `/auth/me`, onboarding de compañías para el administrador de plataforma, administración de usuarios para el administrador tenant, seguridad de la cuenta, la vertical de clientes y la administración global de marcas y modelos.

El build de producción consume `https://api.multiservicios247.com/api`; el frontend debe publicarse en `https://app.multiservicios247.com` para coincidir con `CORS_ORIGINS` y la política CSRF de la API.

En Render se publica `dist/taller-web/browser` como Static Site. La regla `/*` → `/index.html` debe configurarse como **Rewrite** para que las rutas de Angular funcionen al abrirlas directamente o recargar el navegador. La configuración completa está en [`docs/render-production.md`](../../docs/render-production.md).

La ruta `/vehicle-catalog` está disponible para administradores de plataforma y compañía. Permite buscar, paginar, crear, editar, desactivar y reactivar marcas y sus modelos dependientes. El catálogo comienza vacío y muestra claramente que sus cambios son compartidos entre compañías.

El access token sólo existe en memoria y se adjunta mediante un interceptor. El refresh token permanece inaccesible para JavaScript dentro de una cookie `HttpOnly`; todas las solicitudes a la API habilitan credenciales. Al recargar, la aplicación rota el refresh token, obtiene un access token nuevo y consulta `/auth/me`. Ante un 401, las solicitudes concurrentes comparten una sola renovación y se reintentan una vez.

Las operaciones que modifican la cookie se coordinan entre pestañas con Web Locks. `BroadcastChannel` propaga login y cierre de sesión sin guardar ni transmitir tokens persistentes. Cerrar sesión invoca `/auth/logout`, y cambiar la contraseña limpia el estado local porque la API revoca todas las sesiones. Las rutas y la navegación se limitan por rol: `platform_admin`, `company_admin`, `admin` y `user`.

## Impresión de órdenes

El detalle monetario, el detalle simple y la vista técnica de un servicio incluyen **Imprimir orden** para usuarios tenant con `orders.view` y capacidad `history_orders` o `service_orders`. No exige permisos de edición ni acceso financiero. La API conserva la autoridad sobre los datos permitidos por plan, incluido Historial.

`OrderPrintComponent` usa `OrdersService.pdf` y el interceptor de autenticación existente: solicita `/orders/:id/pdf` para una orden monetaria y `/history-orders/:id/pdf` para una simple, incluso después de cambiar de plan. Recibe un Blob y un nombre de archivo seguro desde `Content-Disposition`.

`PdfPreviewComponent` es el visor compartido: muestra carga, errores y reintento, permite imprimir, abrir en otra pestaña y descargar. No abre ventanas automáticamente; si el navegador bloquea la pestaña o no admite impresión desde el visor, ofrece la descarga. Cada apertura obtiene un documento actualizado y evita peticiones duplicadas. Cerrar el diálogo cancela la consulta y libera su URL temporal; una pestaña abierta conserva su propia URL hasta cerrarse. Salir del detalle o cambiar el contexto de acceso cierra las vistas temporales y libera sus recursos. No se guardan PDF en almacenamiento persistente del navegador.

Pruebas: `npm run test:pdf`, `npm run test:history`, `npm run test:home` y `npm run build`. La suite PDF usa HttpClient, el interceptor real y dobles de las APIs de ventanas e impresión; cubre autenticación, planes, permisos, cancelación y limpieza de recursos.

## Impresión del historial del vehículo

En las listas de órdenes limitadas a un vehículo, **Imprimir historial** consulta el resumen completo de `/vehicles/:id/service-history/customers`. No envía los filtros de búsqueda, cliente, estado ni página de la lista. Requiere `orders.view`, `vehicles.view`, `vehicle_history` y capacidad de órdenes; está disponible en Historial.

Sin órdenes muestra un aviso. Si todas pertenecen a un solo cliente abre directamente su PDF; si todas carecen de cliente abre el historial técnico completo. Con varios clientes, o con un cliente y órdenes sin cliente, ofrece un diálogo con conteos para elegir el historial completo o un cliente registrado en las órdenes. Nunca toma el propietario actual como cliente del historial.

La descarga usa `/vehicles/:id/orders/pdf` con `clientId` solamente cuando se selecciona un cliente, a través del HttpClient e interceptor existentes. Reutiliza el visor PDF para imprimir, descargar y manejar ventanas bloqueadas. Cada intento consulta nuevamente el resumen; cancela consultas pendientes y descarta la selección al cambiar de vehículo o contexto de acceso. No agrega filtros de fecha. Las pruebas están incluidas en `npm run test:pdf`.
