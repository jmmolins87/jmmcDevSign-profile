# Tasks

## 1. Composición y pruebas de aceptación

- [x] 1.1 TASK-001 · Ajustar la cuadrícula y el encabezado de las tarjetas. REQ-001 → TEST-001 (medir márgenes y comprobar que el texto visible cabe dentro de cada tarjeta).
- [x] 1.2 TASK-002 · Aplicar el tamaño móvil a las tres cifras. REQ-002 → TEST-002 (medir el texto renderizado y comprobar que cada cifra queda dentro de su columna).
- [x] 1.3 TASK-003 · Comprobar la composición de escritorio. REQ-003 → TEST-003 (verificar columnas y tipografía a 1440 px).

## 2. Quality gates

- [x] 2.1 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm test:e2e e2e/landing-experience.spec.ts`. Relacionar cada resultado de aceptación con su Requirement y registrar las limitaciones de verificación.
