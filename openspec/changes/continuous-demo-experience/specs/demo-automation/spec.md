## MODIFIED Requirements

### Requirement: Deterministic demo playback
Las demos SHALL ofrecer un recorrido reproducible con progreso visible, pausa, reanudación y reinicio. Pedidos y cualificación SHALL reproducir ciclos continuos. Las demás demos conservan sus recorridos de inicio explícito.

#### Scenario: Start continuous playback
- **WHEN** se abre Pedidos en tiempo real o Cualificación de leads y se cierra la guía si está abierta
- **THEN** empieza un ciclo automático y continúa con nuevos registros hasta que el visitante lo pausa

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
Orders Realtime SHALL mostrar el mismo pedido por las columnas Nuevo, En plancha, Listo y Entregado.

#### Scenario: Incoming order
- **WHEN** empieza un ciclo automático
- **THEN** entra un pedido de prueba destacado en la columna Nuevo

#### Scenario: Kitchen progression
- **WHEN** transcurre un ciclo automático completo
- **THEN** un pedido destacado recorre las columnas, queda archivado y entra el siguiente pedido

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
- **THEN** se retira de la bandeja, aparece en Completados y entra el siguiente contacto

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

#### Scenario: Try a template
- **WHEN** el visitante elige una plantilla y pulsa Probarlo
- **THEN** se aplican sus instrucciones, se enfoca el chat y se puede enviar una pregunta de prueba
