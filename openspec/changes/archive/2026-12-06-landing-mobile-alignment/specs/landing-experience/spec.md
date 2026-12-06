# Spec Delta

## ADDED Requirements

### Requirement: REQ-001 Márgenes en Capacidades técnicas en móvil
En `/es` y `/en`, la sección de Capacidades técnicas SHALL mantener márgenes simétricos y contener el texto visible de sus tarjetas.

#### Scenario: Tarjetas y encabezado dentro del ancho móvil
- **WHEN** se abre cualquiera de las dos versiones de la landing a 320, 375, 390 o 430 px de ancho
- **THEN** el encabezado y las cuatro tarjetas respetan los 16 px de margen a ambos lados, el título largo cabe dentro de su tarjeta y no se recorta contenido

### Requirement: REQ-002 Cifras de Presentación en móvil
En `/es` y `/en`, las tres cifras de Presentación SHALL quedar completas en sus columnas y las etiquetas podrán ocupar varias líneas dentro de la columna correspondiente.

#### Scenario: Tres cifras y etiquetas sin solapamiento
- **WHEN** se abre cualquiera de las dos versiones de la landing a 320, 375, 390 o 430 px de ancho
- **THEN** cada cifra y sus etiquetas quedan en su columna y no invaden las columnas adyacentes

### Requirement: REQ-003 Composición de escritorio
En `/es` y `/en`, Capacidades técnicas y Presentación SHALL conservar la composición y el tamaño tipográfico de escritorio.

#### Scenario: Disposición y tamaños a 1440 px
- **WHEN** se abre cualquiera de las dos versiones de la landing a 1440 px de ancho
- **THEN** Capacidades técnicas mantiene dos columnas de tarjetas y Presentación conserva sus tres columnas de cifras con la tipografía actual
