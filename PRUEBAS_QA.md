# AR cookies chip · Casos de prueba iniciales

## Precondiciones comunes

- Base PostgreSQL accesible, variables de entorno configuradas y aplicación en ejecución.
- Administradora creada desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` en el primer arranque.
- Productos semilla: Galleta de chispas $20 y Galleta de chocolate $25.
- Navegador web en teléfono y escritorio; conexión activa a internet o red de desarrollo.

| ID   | Escenario                              | Pasos de prueba                                                                                                 | Resultado esperado                                                                                                     |
| ---- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| CP01 | Consultar menú sin autenticación     | Abrir la URL pública en ventana privada, revisar productos y precios.                                          | Mostrar menú sin solicitar inicio de sesión; $20 y $25 MXN visibles.                                                 |
| CP02 | Registrar pedido desde menú           | Seleccionar dos galletas de chispas y una de chocolate; completar nombre, teléfono, fecha y lugar; enviar.     | Registrar pedido en estado Por confirmar, folio generado y total de $65.00 MXN.                                        |
| CP03 | Validar fecha de entrega vencida       | Modificar la fecha para el día anterior (mediante API) e intentar registrar.                                   | Rechazar con HTTP 422, sin crear pedido.                                                                               |
| CP04 | Controlar acceso a pedidos             | Abrir `/api/orders` sin iniciar sesión.                                                                      | Devolver HTTP 401 sin exponer datos del cliente.                                                                       |
| CP05 | Confirmar pedido de catálogo          | Entrar como administradora, abrir Pedidos y confirmar el pedido recibido.                                       | Cambiar estado a Confirmado y mostrar productos en producción de la fecha solicitada.                                 |
| CP06 | Registrar pedido desde Instagram       | Abrir Nuevo pedido, seleccionar origen Instagram, cliente, fecha y cantidades; guardar y confirmar.             | Mostrar origen Instagram y fecha de registro automática.                                                              |
| CP07 | Calcular producción por día          | Crear dos pedidos confirmados de 2 galletas de chispas y 3 de chocolate para la misma fecha; abrir Producción. | Agrupar un total de 2 unidades de chispas y 3 unidades de chocolate; separar pendientes sin confirmar.                 |
| CP08 | Entregar y cobrar en secuencia         | Confirmar dos pedidos para hoy; abrir Entregas, iniciar, marcar primero Entregado y pagado.                     | Persistir estado Entregado y pago Pagado, avanzar automáticamente al siguiente pedido.                                |
| CP09 | Entregar sin cobrar                    | Marcar segundo pedido Entregado, cobro pendiente.                                                               | Dejar pedido Entregado y saldo por cobrar; permitir marcarlo pagado posteriormente.                                    |
| CP10 | Evitar doble entrega                   | Consultar nuevamente la lista de entregas de hoy.                                                               | Excluir pedidos ya entregados.                                                                                         |
| CP11 | Modificar precio sin alterar historial | Crear un pedido a $20, luego editar producto a $22.                                                             | Mantener $20 en el pedido anterior; nuevos pedidos usan $22.                                                           |
| CP12 | Ocultar producto del menú             | Desactivar un producto y abrir catálogo en ventana privada.                                                    | Ocultar producto público sin borrar ventas y partidas históricas.                                                    |
| CP13 | Registrar gastos                       | Crear gasto de ingredientes de $100.00 para hoy.                                                                | Mostrar gasto en Finanzas y en reporte del día.                                                                       |
| CP14 | Validar registro de ventas             | Registrar como pagado un pedido de $65.00 hoy; consultar Finanzas del día.                                     | Incrementar cobros del día en $65.00; no contabilizar pedidos no pagados.                                             |
| CP15 | Validar neto de caja                   | Con ingresos cobrados de $65 y egresos de $100, consultar reporte diario.                                       | Mostrar flujo neto de -$35.00.                                                                                         |
| CP16 | Probar aplicación desde celular       | Abrir versión publicada en HTTPS e instalar desde pantalla de inicio.                                          | Mostrar icono AR y abrir en ventana estilo aplicación, sin barra normal del navegador cuando la plataforma lo admita. |
| CP17 | Validación de permisos del público   | Intentar registrar producto o gasto sin cookie de administradora.                                               | Rechazar solicitudes con HTTP 401, sin modificaciones de datos.                                                        |
| CP18 | Validar restricciones de pedido        | Enviar teléfono inválido, lista vacía o cantidades mayores a 100.                                            | Rechazar con HTTP 422 y mantener la información consistente.                                                          |

## Pruebas previas al lanzamiento

- Ejecutar pruebas E2E con navegador y API en una instancia de pruebas PostgreSQL.
- Comprobar en Android e iPhone la navegación con teclado móvil, fechas y botones.
- Añadir pruebas de accesibilidad, errores de conectividad, doble clic y concurrencia.
- Validar límites de pedidos públicos y controles anti-spam **persistentes**.
- Verificar que fotos/datos personales de clientes no se publiquen accidentalmente.
- Probar restauración de un respaldo real de PostgreSQL y migraciones de versión.
