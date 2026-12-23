# AR cookies chip ♡

**Versión inicial funcional (0.1.0) de un sistema de administración y menú público de repostería.**

Tecnologías: React 19 + Vite 7 (JavaScript), CSS responsivo, PWA instalable, FastAPI, SQLAlchemy 2, PostgreSQL (psycopg 3), JWT firmado en cookie HttpOnly, Argon2 y Docker.

## Qué incluye

- **Menú público sin login**, carrito, formulario de encargo y folio del pedido.
- **Administradora con inicio de sesión** (usuario inicial por variables de entorno).
- **Catálogo de productos** editable: nombre, precio, categoría, descripción, foto y visibilidad; comienza con galleta clásica $20 y de chocolate $25.
- **Pedidos** provenientes de catálogo, escuela o Instagram; nombre, teléfono, fecha del encargo (automática), fecha de entrega, lugar, notas, partidas y estados.
- **Ingredientes extras por unidad:** selecciona un producto en el pedido para elegir Extra Chip y Extra M&M; cuestan $5 MXN cada uno y pueden combinarse. El servidor calcula el total y conserva los extras y sus precios históricos.
- **Calendario uniforme** para seleccionar fechas de pedidos, producción, entregas y gastos; los pedidos no admiten fechas de entrega anteriores al día actual.
- **Confirmación manual:** pedido nuevo → confirmado → preparando → listo → entregado. Pedidos no confirmados no entran en entregas.
- **Edición administrativa antes de confirmar:** permite cambiar datos, fecha, productos y extras. Conserva los precios de las unidades y extras originales; las unidades y extras nuevos usan precios actuales. No confirma el pedido ni notifica automáticamente al cliente.
- **Mensajes por WhatsApp:** consultar los datos de un pedido pendiente o avisar que está listo mediante mensajes prellenados; el envío y el cambio de estado se realizan por separado.
- **Plan de horneado diario** que agrupa unidades por producto y distingue confirmadas / por confirmar.
- **Modo entregas secuenciales**, con contacto por WhatsApp, importe a cobrar y botones «Entregado y pagado», «Entregado, cobro pendiente» y «Saltar».
- **Gastos** por categoría, incluyendo inversión en equipo; **reportes** de día/semana/mes sobre *pedidos cobrados*.
- **PWA:** se puede agregar a la pantalla de inicio en teléfonos compatibles, bajo HTTPS.
- **Una sola URL** en producción: Docker compila React y FastAPI entrega frontend y API desde el mismo dominio; la sesión no requiere CORS entre subdominios.

Las bases de datos existentes conservan la antigua columna de hora de entrega, pero la aplicación ya no la utiliza ni la elimina automáticamente.
Al iniciar, la aplicación crea la tabla nueva `order_item_extras` si no existe; la cuenta de PostgreSQL necesita permisos para crearla. No modifica los pedidos existentes.
Las fotos se eligen de la galería o la cámara, se reducen en el dispositivo a un máximo de 800 × 800 píxeles y 300 KB, y se guardan en PostgreSQL. Los productos sin foto conservan su emoji.

## Arquitectura

```
AR-Cookies-Chip/
├── frontend/                  # React + Vite + PWA
│   ├── src/App.jsx            # Pantallas y navegación
│   ├── src/styles.css         # Diseño pastel mobile-first
│   ├── src/main.jsx
│   └── vite.config.js         # Proxy local /api y PWA
├── backend/
│   ├── .env.example           # Variables de ejemplo (no copiar secretos a Git)
│   ├── app/main.py            # Endpoints REST + auth + reportes
│   ├── app/models.py          # PostgreSQL models
│   └── app/db.py
└── Dockerfile                 # Despliegue de frontend + backend
```

## Ejecutar local en Windows

**1. Crear una base PostgreSQL llamada `ar_cookies_chip`.** Usa una conexión PostgreSQL local o de Railway.

**2. Backend:**

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Editar `backend/.env` con tu conexión real PostgreSQL y **cambiar** `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `SESSION_SECRET`. Para generar un secreto ejecuta:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Iniciar API, **desde la carpeta backend**:

```powershell
python -m uvicorn app.main:app --reload
```

**3. Frontend** (otra terminal):

```powershell
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173 para ver el menú público y http://localhost:5173/admin para acceder a la administración. Los datos de administración son los configurados en `.env` antes del primer arranque.

> La cuenta inicial se crea solo si no existe ningún usuario. Cambiar ADMIN_PASSWORD después no modifica la contraseña ya almacenada en la BD. No compartir `.env`.

## Desplegar en Railway

1. Crear un proyecto Railway con **PostgreSQL**.
2. Crear un servicio desde este proyecto/repositorio; Railway detecta el `Dockerfile` de la raíz.
3. Configurar variables del servicio (en la consola de Railway):

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
ADMIN_EMAIL=TU_CORREO_REAL
ADMIN_PASSWORD=CONTRASENA_UNICA_DE_12_O_MAS_CARACTERES
SESSION_SECRET=UNA_CADENA_ALEATORIA_GENERADA_LOCALMENTE_DE_32_O_MAS_CARACTERES
APP_ENV=production
```

4. Habilitar dominio HTTPS para el servicio y verificar `/api/health`.
5. Entrar a `https://TU-DOMINIO/` para el menú y a `https://TU-DOMINIO/admin` para administrar.
6. En iPhone: Safari → Compartir → «Agregar a pantalla de inicio». En Android: Chrome → «Instalar aplicación» o «Agregar a pantalla principal».

## Vista previa visual

Abrir `previews/menu.html` o `previews/dashboard.html` directamente en el navegador para consultar maquetas visuales estáticas de las dos interfaces. **Sus cifras son datos ilustrativos**, no datos conectados a la base de datos.

Consultar `PRUEBAS_QA.md` para el plan inicial de pruebas funcionales y seguridad. `PROJECT_CONTEXT.md` contiene decisiones técnicas y `ROADMAP.md` las fases propuestas.

## Advertencias de lanzamiento

Esta es una **base de MVP**, no una versión auditada para manejar ventas reales sin revisión. Antes de abrir el catálogo públicamente: poner **migraciones Alembic**, respaldos PostgreSQL, restricciones anti-spam persistentes (Redis/servicio de rate limit, CAPTCHA o verificación), monitoreo/logs, pruebas automáticas, política de privacidad y reglas de aceptación de pedidos. La limitación actual de pedidos públicos es **en memoria por proceso**, así que se reinicia al desplegar y no es suficiente frente a abuso.

**No incluye todavía:** costos por receta/inventario, pasarela de pagos, abonos parciales, notificaciones automáticas a Instagram/WhatsApp, edición de pedidos confirmados, estados en tiempo real, roles múltiples, permisos específicos, cierre de caja, modo offline para pedidos o mapas/rutas físicas. La PWA instala la interfaz, pero las acciones requieren conexión.

**Contabilidad:** "Ventas cobradas" son los pedidos marcados como pagados, agrupados por *fecha de cobro*. "Flujo neto" = cobros - gastos totales documentados. "Saldo operativo" = cobros - gastos (excepto compras categorizadas como equipo). Ninguno es por sí solo utilidad contable; para utilidad neta real es necesario costeo por receta, inventario, merma, ventas devengadas, depreciación y otros gastos. Si se pagan ingredientes en un mes y se venden galletas en otro, estos indicadores son flujo y NO margen real.

**Producto:** Marca conservada como “AR cookies chip” según el nombre proporcionado. Precios semilla $20 / $25 MXN; editables.
