## MODIFIED Requirements

### Requirement: Deterministic demo playback
Las demos SHALL ofrecer recorridos reproducibles y controles de pausa, reanudación y reinicio. Pedidos, cualificación, workflow y el flujo de ventas SHALL generar actividad recurrente. El constructor SHALL mostrar un caso de prueba al entrar.

#### Scenario: Start continuous playback
- **WHEN** se abre una demo y se cierra la guía si está abierta
- **THEN** la simulación arranca automáticamente en el escenario normal y conserva los controles manuales

#### Scenario: Start playback
- **WHEN** el visitante activa la reproducción en una demo con recorrido de inicio explícito
- **THEN** el recorrido ejecuta sus pasos en orden y muestra el paso y el progreso

#### Scenario: Pause and resume playback
- **WHEN** el visitante pausa y después reanuda
- **THEN** el flujo conserva el paso y continúa sin duplicar registros ni eventos

#### Scenario: Reset playback
- **WHEN** el visitante reinicia el recorrido
- **THEN** se recuperan los datos iniciales y el siguiente ciclo espera al control de reproducción

#### Scenario: Reduced motion playback
- **WHEN** el visitante activa movimiento reducido
- **THEN** los cambios de estado se producen sin animar la entrada de tarjetas

### Requirement: Automated order progression
Orders Realtime SHALL mostrar comandas solapadas por las columnas Nuevo, En plancha, Listo y Entregado. Un minuto simulado equivale a cuatro segundos.

#### Scenario: Incoming order
- **WHEN** empieza un ciclo automático
- **THEN** entra un pedido de prueba destacado en la columna Nuevo

#### Scenario: Kitchen progression
- **WHEN** transcurre un ciclo automático completo
- **THEN** entran más comandas antes de terminar la primera; el tamaño, los puestos disponibles y el tipo de entrega determinan las esperas

#### Scenario: Pause order simulation
- **WHEN** el visitante pausa la simulación
- **THEN** se congelan las entradas y las transiciones automáticas hasta reanudar

#### Scenario: Manual order
- **WHEN** el visitante utiliza el carrito o mueve una tarjeta a mano
- **THEN** el carrito y la operación funcionan con independencia del pedido entrante de la simulación

## ADDED Requirements

### Requirement: Continuous lead qualification
Cualificación de leads SHALL mostrar contactos de ejemplo que entran, reciben una puntuación y salen de la bandeja al terminar.

#### Scenario: Complete a lead
- **WHEN** un contacto termina su ciclo
- **THEN** se retira de la bandeja y aparece en Completados mientras otros contactos siguen en evaluación

### Requirement: Simulated business revenue
Gestión empresarial SHALL derivar los cambios de la gráfica interna y de los indicadores del mismo cobro simulado.

#### Scenario: Receive a sample payment
- **WHEN** entra un cobro en el periodo activo
- **THEN** aparece el pedido pagado y su importe se suma al último punto de la gráfica, a las ventas y al cálculo del ticket medio

#### Scenario: Inspect the previous month
- **WHEN** se selecciona enero
- **THEN** los cobros automáticos no alteran el periodo de comparación

### Requirement: Automatic lead routing
El workflow SHALL procesar contactos distintos en ejecuciones automáticas y asociar el contacto correcto al registro de cada nodo.

#### Scenario: Route consecutive contacts
- **WHEN** el flujo está en monitoreo y recibe otro contacto de ejemplo
- **THEN** se procesa por orden de nodos y la traza indica el contacto y su puntuación

### Requirement: Public market chart
Gestión empresarial SHALL mostrar un gráfico gratuito con cotizaciones reales de grandes empresas, atribución y aviso sobre el retraso.

#### Scenario: Market data is available
- **WHEN** el proveedor entrega datos
- **THEN** el gráfico se actualiza automáticamente y permite consultar las empresas seleccionadas

#### Scenario: Market data fails to load
- **WHEN** el gráfico no se puede cargar
- **THEN** se muestra el estado con una opción de reintentar y un enlace al proveedor

### Requirement: Guided agent setup
El constructor SHALL ofrecer plantillas editables y dar acceso directo a las fuentes y al chat.

#### Scenario: Watch a sample answer
- **WHEN** entra un visitante y deja correr el ejemplo
- **THEN** el chat muestra una consulta operativa y una respuesta simulada basada en el runbook de ejemplo, sin desplegar el agente

#### Scenario: Try a template
- **WHEN** el visitante elige una plantilla y pulsa Probarlo
- **THEN** se aplican sus instrucciones, se enfoca el chat y se puede enviar una pregunta de prueba
