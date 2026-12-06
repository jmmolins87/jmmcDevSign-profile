# Design

## Context

La cuadrícula de una columna de Capacidades técnicas puede crecer según el ancho mínimo de un título. La cuadrícula de Presentación ya limita el ancho de las columnas, pero las cifras tienen el tamaño de escritorio en móvil.

## Goals / Non-Goals

**Goals:** Mantener el margen de la landing y asegurar que cada tarjeta y cifra respeta el espacio asignado.

**Non-Goals:** Cambiar el diseño de escritorio, el contenido o las demás secciones de la landing.

## Decisions

- Limitar las cuadrículas de Capacidades técnicas al ancho disponible y permitir que el título largo salte de línea dentro de su tarjeta.
- Aplicar el token tipográfico existente de 26 px a las cifras de Presentación en móvil y preservar la tipografía actual a partir de `sm`.
- Verificar la geometría del texto tras cargar las fuentes. Probar ambos lados del punto de corte y comprobar la composición a 1440 px.

## Risks / Trade-offs

- El ancho del texto varía según la fuente y el idioma. Medir el texto renderizado en español e inglés con las fuentes listas.
