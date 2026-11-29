## Decisions

- Reusar el controlador de reproducción con un modo continuo. Iniciar tras la entrada, suspender el temporizador con la guía abierta o la pestaña oculta y conservar el paso al pausar. Reiniciar deja la demo lista para empezar de nuevo.
- Dar identidad propia a los pedidos de la simulación. El tablero cambia de columna conservando el identificador y archiva el pedido entregado antes de introducir el siguiente. El carrito manual conserva sus cantidades.
- Mantener los contactos terminados en un historial acotado y mostrar el más reciente en la bandeja. Usar expedientes locales con datos de ejemplo y conservar las acciones manuales.
- Usar un solo gráfico de TradingView con un selector de empresas, atribución visible y opción de reintentar. La fuente actualiza las cotizaciones y puede mostrar datos con retraso. La gráfica de facturación del panel corresponde a la empresa ficticia.
- Ordenar el constructor por cometido, fuentes y prueba. Las plantillas rellenan las instrucciones editables. El chat queda a un paso y los parámetros de modelo se consultan en Ajustes avanzados.

## Verification

Comprobar los ciclos con reloj controlado y validar las rutas públicas a 375 y 1440 píxeles. Probar con teclado el acceso al chat, el control de pausa y el flujo manual. Comprobar el gráfico en un navegador y distinguir la disponibilidad del proveedor de las pruebas de simulación.
