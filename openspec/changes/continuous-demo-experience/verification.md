## Evidencia

| Requisito | Tarea | Prueba | Resultado |
| --- | --- | --- | --- |
| Reproducción continua | 1.1 | `demo-playback-controls.spec.ts`, `demo-experience-panels.test.tsx` | Inicio automático, pausa, reanudación y ciclos verificados |
| Pedidos | 1.2 | `demo-playback-controls.spec.ts`, `orders-realtime-runtime.test.ts` | Mismo pedido por cuatro columnas. El envío simultáneo conserva ambas altas y el carrito |
| Cualificación | 1.3 | `demo-playback-controls.spec.ts`, `qualification-runtime.test.ts` | Entrada, puntuación, traslado al historial y siguiente contacto. Editar el despacho conserva el historial |
| Cotizaciones | 2.1 | `business-backoffice.spec.ts` y revisión con el proveedor real | Cotizaciones y seis símbolos visibles en las dos anchuras. Error y reintento verificados con red controlada |
| Constructor | 2.2 | `demo-flows.spec.ts` | Selección de plantilla, instrucciones actualizadas, foco de teclado y respuesta de prueba |

Pasaron lint, tipos, compilación, 309 pruebas de Vitest y 30 de Playwright en Chromium de escritorio y móvil. La revisión visual se realizó a 1440 y 375 píxeles. El script general de E2E requiere la instancia local de Supabase. Se ejecutaron directamente las pruebas de Playwright de las demos sobre la compilación de producción.

La revisión independiente reprodujo y volvió a comprobar la concurrencia de pedidos y la permanencia de leads en el historial. El gráfico mantiene un enlace y un botón de recarga porque la página no puede verificar el contenido interno de un iframe de otro origen. La frecuencia y el retraso de cotizaciones dependen de TradingView.

## Ajuste de los escenarios operativos

| Requisito | Tarea | Evidencia |
| --- | --- | --- |
| Comandas simultáneas, espera y capacidad de cocina | 3.1 | `demo-experience-panels.test.tsx` verifica solapamiento, pausas y archivo. La revisión de dominio midió un máximo de cinco comandas en plancha durante la hora punta |
| Gráfica interna reconciliada con sus cobros | 3.2 | `business-backoffice-runtime.test.ts` cubre ventas simultáneas con facturas, carga de datos anteriores y estabilidad de enero. `demo-experience-panels.test.tsx` comprueba el cambio de puntos y la pausa |
| Cualificación, workflow y ejemplo de agente | 3.3 | `demo-experience-panels.test.tsx` verifica dos expedientes solapados. `demo-walkthroughs.test.tsx` verifica inicio, pausa y reinicio del workflow. La revisión independiente comprobó la rotación de contactos y que la vista previa del agente no escribe en el repositorio |

La revisión independiente reprodujo dos carreras. El cobro podía perderse al coincidir con una factura y el ejemplo del agente podía ocultar un despliegue manual. La segunda ronda confirmó las correcciones y ejecutó 29 pruebas focalizadas con éxito.

`pnpm test --maxWorkers=2` pasó 312 pruebas. Playwright pasó 48 casos de demos en Chromium a 1440 y 375 píxeles, incluidos la evolución de dos comandas, el cambio de la gráfica interna, la entrada y salida de leads, la traza automática y el ejemplo del agente. Se usó Playwright directamente sobre la compilación porque el script general requiere Supabase local.
