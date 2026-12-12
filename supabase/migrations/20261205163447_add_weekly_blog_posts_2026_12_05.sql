do $weekly_posts$
declare
  item record;
  inserted_post_id uuid;
  initial_revision_id uuid;
  publication_time timestamptz := statement_timestamp();
begin
  insert into public.cover_assets (id, src, alt, label) values
    ('cover-typescript-71-rc', '/assets/blog/typescript-71-rc.webp', 'Placa de grafito con módulos de silicio y una pista de cobre iluminada', 'TypeScript 7.1 RC'),
    ('cover-temporal-workers', '/assets/blog/temporal-workers.webp', 'Dos anillos de un instrumento horario con una marca naranja', 'Temporal en Cloudflare Workers'),
    ('cover-figma-chatgpt', '/assets/blog/figma-chatgpt.webp', 'Dos láminas de vidrio con retículas superpuestas y una marca de alineación naranja', 'Figma Design en ChatGPT')
  on conflict (id) do nothing;

  for item in select * from (values
    ($snapshot${
      "title": "TypeScript 7.1 RC: comprobar tipos y ejecutar código son dos contratos",
      "slug": "typescript-71-rc-contrato-compilador-runtime",
      "excerpt": "La versión candidata de TypeScript 7.1 incorpora las bibliotecas de ECMAScript 2026 y da más control sobre la reescritura de imports dinámicos.",
      "category": "Ingeniería frontend",
      "tags": ["TypeScript", "ECMAScript", "compilación"],
      "coverAssetId": "cover-typescript-71-rc",
      "bodyMarkdown": "## El compilador y el entorno de ejecución\n\nMicrosoft publicó la versión candidata de TypeScript 7.1 el 4 de diciembre de 2026. La RC estabiliza `es2026` como opción de `target` y `lib`. Entre las nuevas declaraciones está `Array.fromAsync`. Si declaras esa API en tu configuración, TypeScript puede comprobar que la usas bien. Su disponibilidad sigue dependiendo del navegador o servidor en el que ejecutas el código.\n\n> El chequeo de tipos y la prueba en ejecución responden a preguntas distintas.\n\n## Qué probar antes de actualizar\n\nLa RC también incorpora `disableDynamicImportExtensionRewriting`, que desactiva la reescritura en ejecución de rutas de imports dinámicos. Si el proyecto construye esas rutas a partir de variables y usa una opción que reescribe extensiones, merece la pena ejecutar el artefacto compilado y comprobar que el cargador encuentra el módulo resultante.\n\nLa decisión de actualizar gana precisión si CI conserva ambos controles: comprobar tipos y ejecutar el código en el entorno más antiguo que el proyecto se compromete a soportar.\n\n[Anuncio de TypeScript 7.1 RC en Microsoft DevBlogs](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/)"
    }$snapshot$::jsonb),
    ($snapshot${
      "title": "Temporal llega a Cloudflare Workers: cada fecha necesita su propio contrato",
      "slug": "temporal-cloudflare-workers-fechas-zonas-horarias",
      "excerpt": "Cloudflare Workers incorpora Temporal. Un calendario de reservas muestra por qué conviene separar las fechas civiles de los instantes.",
      "category": "Infraestructura",
      "tags": ["Temporal", "Cloudflare Workers", "zonas horarias"],
      "coverAssetId": "cover-temporal-workers",
      "bodyMarkdown": "## Una fecha de calendario y una hora local\n\nEl 1 de diciembre de 2026 Cloudflare anunció la disponibilidad de Temporal en Workers. La API se activa con una fecha de compatibilidad a partir de ese día. Los Workers con una fecha anterior pueden habilitarla con el indicador `temporal`.\n\nUn calendario de reservas maneja valores distintos. La fecha de cierre de un local se puede expresar con `Temporal.PlainDate`. Para una cita a las nueve en Madrid, `Temporal.ZonedDateTime` conserva la relación entre la hora local y la zona. Un registro de cuándo se creó la reserva puede usar `Temporal.Instant`.\n\n> Guardar la zona horaria conserva una decisión de negocio.\n\n## El cambio de hora como prueba\n\nSi el producto promete enviar un recordatorio mañana a la misma hora local, conviene sumar un día de calendario y verificar qué sucede al cruzar el cambio de hora. Si promete esperar 24 horas exactas, el resultado puede caer a otra hora del reloj. Ese caso de prueba permite comprobar que la API representa el compromiso que entiende la persona que hizo la reserva.\n\n[Anuncio de Temporal en el registro de cambios de Cloudflare](https://developers.cloudflare.com/changelog/post/2026-12-01-temporal-api/)"
    }$snapshot$::jsonb),
    ($snapshot${
      "title": "Figma Design en ChatGPT: qué revisar cuando el lienzo es compartido",
      "slug": "figma-design-chatgpt-lienzo-compartido",
      "excerpt": "Figma lleva el lienzo colaborativo de Design a ChatGPT. La revisión de componentes sigue dependiendo de decisiones que el equipo pueda comprobar.",
      "category": "Sistemas de diseño",
      "tags": ["Figma", "IA", "colaboración"],
      "coverAssetId": "cover-figma-chatgpt",
      "bodyMarkdown": "## Editar sobre el mismo archivo\n\nEl 3 de diciembre de 2026 Figma anunció que su complemento de ChatGPT puede abrir un lienzo activo de Figma Design. El equipo puede ver los cambios en tiempo real y seleccionar elementos concretos como contexto para una petición. La integración admite cambios en marcos, componentes y variantes. Los ajustes de acceso al archivo se siguen gestionando en Figma.\n\n> El equipo necesita saber qué cambió y qué comportamiento debe revisar.\n\n## Un cambio que se pueda validar\n\nPensemos en el estado de error de un campo. Antes de pedir el cambio, conviene identificar el componente, la variante y la variable de color que debe usar. En la revisión del lienzo se comprueba que la variante se aplicó donde corresponde. En el navegador se comprueba además que el mensaje se entiende sin depender del color y que el foco sigue visible.\n\nAsí, la conversación puede acelerar una edición concreta y el equipo puede seguir verificando sus efectos en el producto.\n\n[Documentación de Figma Design en ChatGPT](https://help.figma.com/hc/en-us/articles/45488977986455-Figma-Design-in-ChatGPT)"
    }$snapshot$::jsonb)
  ) as articles(snapshot)
  loop
    insert into public.posts (slug, created_at, updated_at)
    values (item.snapshot ->> 'slug', publication_time, publication_time)
    on conflict (slug) do nothing
    returning id into inserted_post_id;

    if inserted_post_id is null then
      continue;
    end if;

    select revision.id into initial_revision_id
    from private.insert_post_revision(
      (select post from public.posts as post where post.id = inserted_post_id),
      item.snapshot,
      1
    ) as revision;

    update public.posts
    set working_revision_id = initial_revision_id,
      published_revision_id = initial_revision_id,
      published_at = publication_time
    where id = inserted_post_id;
  end loop;
end;
$weekly_posts$;
