# PROJECT_CONTEXT · AR cookies chip

Fecha de inicio: diciembre de 2026. Versión inicial entregada: 0.1.0 (base MVP).

## Objetivo del negocio

AR cookies chips es un emprendimiento de repostería de una estudiante que vende en la escuela y recibe pedidos por Instagram. Comenzó vendiendo galletas de chispas ($20 MXN) y galletas de chocolate ($25 MXN). Planea ampliar catálogo a charolitas de galletas mini, bollitos, empanadas de cajeta y productos que aún no tienen precio.

La aplicación es un regalo del familiar que está construyendo el sistema. La prioridad es una experiencia **mobile-first, pastel, tierna pero sofisticada, práctica durante las entregas y escalable**.

## Stack y decisiones

- Frontend: React 19, Vite 7, JSX, CSS puro, lucide-react y PWA instalable.
- Backend: Python / FastAPI, SQLAlchemy 2, PostgreSQL, psycopg 3.
- Autenticación: sesión JWT HS256 de 8 horas, cookie HttpOnly, SameSite=Lax, Secure en producción; contraseñas con Argon2id vía pwdlib. No hay cuentas para compradores.
- Tiempo local: America/Mazatlan, fechas de pedidos independientes de su hora de creación.
- Precios: enteros en centavos MXN para evitar errores con flotantes.
- Despliegue previsto: un servicio Docker en Railway (frontend compilado servido por FastAPI) + PostgreSQL en Railway, un solo dominio HTTPS.
- Nombre **AR cookies chips**: conservar la grafía original hasta que la dueña autorice cambiarla.

## Reglas de negocio incorporadas

- Catálogo sin login: selección de productos, carrito, datos del cliente, fecha de entrega sin hora y lugar; folio y estado `pending` al crear.
- Pedidos manuales: origen escuela, Instagram, otro; la fecha de solicitud se registra automáticamente.
- Estados admitidos: pending → confirmed → preparing → ready → delivered; cancelación antes de entrega; permite confirmar → ready mediante preparación intermedia.
- Un pedido nuevo **no se toma como confirmado**, para evitar preparar órdenes falsas.
- Solo la administradora puede editar pedidos pendientes de confirmar y sin pagar. Las unidades y extras originales conservan sus precios; los nuevos usan precios actuales. La edición no confirma el pedido ni notifica automáticamente al cliente.
- Producción: suma cantidades por fecha de entrega, desglosando `confirmed` (cualquier estado confirmado, incluyendo entregado) y `pending` (pendientes de confirmar).
- Entrega: solo pedidos en estado confirmed/preparing/ready. Al marcar entregado y pagado se actualizan ambas condiciones de manera atómica. Si entregado sin pago, después se puede marcar pagado.
- Finanzas: registrar gastos clasificados; reportes de dinero cobrado por la fecha de cobro y egresos por la fecha registrada. Diferenciar flujo de caja, saldo operativo y utilidad contable real.
- Productos: al cambiar el precio se conserva el precio original de los artículos ya encargados (snapshot de líneas del pedido).
- Ingredientes extras: Extra Chip y Extra M&M cuestan $5 MXN cada uno; pueden combinarse por unidad, se calculan en el servidor y se conservan en el historial del pedido.
- Fotos de productos: se comprimen en el dispositivo y se guardan en PostgreSQL; los productos sin foto conservan su emoji.
- Privacidad: teléfonos y datos de compradores solo visibles en zona administradora; sin cuentas para compradores.

## Estructura de código

Frontend inicial en un único `src/App.jsx` con componentes separados por funciones; extraer carpetas `components/`, `pages/`, `hooks/`, `services/` y `styles/` al crecer el proyecto. CSS central en `src/styles.css`.
Backend `app/main.py` con rutas iniciales; extraer routers, esquemas y servicios al crecer. Modelos en `app/models.py`, conexión en `app/db.py`.

## Pendientes importantes

1. Ejecutar pruebas de instalación/npm y API PostgreSQL en entorno con acceso a dependencias. El scaffold fue validado en sintaxis de JSX/JS/Python, parseo de CSS y mapeos SQLAlchemy contra SQLite, pero **no** se pudo hacer build Vite ni E2E PostgreSQL en el entorno de generación, por ausencia de conectividad al registro de paquetes.
2. Integrar Alembic y migraciones antes de cambiar modelos con datos reales.
3. Mejorar seguridad pública y operativa: rate limiting persistente, captcha/verificación de pedidos, backups, política de privacidad, automatización de pruebas y control de acceso.
4. Agregar costos por receta, consumo de ingredientes, inventario de producto terminado y merma para calcular utilidad neta real.
5. Branding definitivo: confirmar nombre exacto, logotipo y fotografías reales de productos.

## UX

Paleta: rosa mantequilla `#fae8f0`, lila `#b987c6`, durazno `#fff0e2`, menta `#edf3e7`, fondo crema `#fffaf7` y texto ciruela `#5e455d`. Tipografía de títulos Fraunces y texto DM Sans con fallback. Tarjetas redondeadas, controles grandes, barra inferior en móvil; menú público separado de panel privado.

## Criterios de continuidad

- No introducir datos de prueba como si fueran pedidos reales.
- Mantener diseño pastel accesible y experiencia usable con una mano desde teléfono.
- Validar con la dueña cualquier automatización de notificaciones, pagos o cancelaciones.
- No alterar el precio histórico al editar el producto.
- No declarar «ganancia neta» a un saldo de caja sin costeo de ingredientes e inventario.
- Priorizar calidad y pruebas de seguridad antes de habilitar pedidos reales a público general.
