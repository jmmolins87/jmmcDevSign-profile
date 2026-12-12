do $weekly_posts$
declare
  item record;
  inserted_post public.posts;
  initial_revision public.post_revisions;
  publication_time timestamptz := statement_timestamp();
begin
  insert into public.cover_assets (id, src, alt, label) values
    ('cover-firefox-162-view-transitions', '/assets/blog/firefox-162-view-transitions.webp', 'Dos marcos de grafito vistos uno a través del otro, con un canto iluminado en naranja', 'Firefox 162'),
    ('cover-vercel-workflow-rate-limit', '/assets/blog/vercel-workflow-rate-limit.webp', 'Bolas de acero alineadas en un carril oscuro junto a una pieza de cobre', 'Límites de frecuencia en Workflow SDK'),
    ('cover-figma-variables-movimiento', '/assets/blog/figma-variables-movimiento.webp', 'Placas de grafito grabadas con trazos rectos y una curva de cobre', 'Variables de movimiento en Figma')
  on conflict (id) do nothing;

  for item in select * from (values
    ($snapshot${
      "title": "Firefox 162 incorpora transiciones entre páginas",
      "slug": "firefox-162-transiciones-entre-paginas",
      "excerpt": "Firefox 162 admite transiciones entre documentos. Un catálogo muestra cómo mantener la continuidad visual al pasar de una lista a una ficha.",
      "category": "Ingeniería frontend",
      "tags": ["Firefox", "CSS", "View Transitions"],
      "coverAssetId": "cover-firefox-162-view-transitions",
      "bodyMarkdown": "## Del catálogo a la ficha\n\nMozilla publicó Firefox 162 el 8 de diciembre de 2026 con soporte para las transiciones entre documentos. Para activarlas, las dos páginas deben compartir origen e incluir `@view-transition` con `navigation: auto` en sus estilos. La transición básica funciona con enlaces HTML y CSS, sin JavaScript.\n\nEn un catálogo, la miniatura del producto puede continuar visualmente como imagen principal de su ficha. Para vincularlas, ambas imágenes usan el mismo `view-transition-name`, único dentro de cada página. En el listado, cada miniatura necesita su propio nombre.\n\n> La transición ayuda a reconocer en la ficha el producto que se eligió en el catálogo.\n\n## La navegación también se prueba sin animación\n\nAbre una ficha por teclado, vuelve con el botón Atrás y repite el recorrido con la preferencia de movimiento reducido. Puedes limitar la activación a `prefers-reduced-motion: no-preference`. En ambos casos, comprueba que el enlace lleva a la ficha correcta y que al volver puedes seguir recorriendo el listado.\n\n[Notas de Firefox 162 para desarrolladores en MDN](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/162)\n\n[Guía de View Transitions en MDN](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using#basic_mpa_view_transition)"
    }$snapshot$::jsonb),
    ($snapshot${
      "title": "Workflow SDK permite repartir las llamadas a una API en el tiempo",
      "slug": "vercel-workflow-sdk-limites-frecuencia",
      "excerpt": "Vercel añade un límite de frecuencia compartido entre ejecuciones. Un envío masivo de correo muestra cómo respetar la cuota de un proveedor.",
      "category": "Infraestructura",
      "tags": ["Vercel", "Workflow SDK", "automatización"],
      "coverAssetId": "cover-vercel-workflow-rate-limit",
      "bodyMarkdown": "## Una cuota para todas las ejecuciones\n\nEl 8 de diciembre de 2026 Vercel anunció `experimental_rateLimit()`, disponible desde Workflow SDK 5.8.0. Las ejecuciones de un mismo proyecto y entorno que usen la misma clave comparten el límite. Cuando una llamada tiene que esperar, el flujo se suspende hasta su turno.\n\nImagina un sistema que envía avisos de pedido y cuyo proveedor admite 60 solicitudes por minuto para toda la cuenta. Cada ejecución solicita turno con la misma clave justo antes del paso que envía un correo. Con el valor predeterminado de `burst`, se concede un turno por segundo mientras haya solicitudes pendientes.\n\n> La clave debe representar la cuota real del proveedor.\n\n## Qué ocurre si la espera se alarga\n\nEn una prueba con varios flujos simultáneos, mide tanto el ritmo de envío como el tiempo que espera el último aviso. Si un tipo de aviso pierde valor pasado cierto tiempo, `maxWait` permite rechazar su solicitud de turno cuando la espera prevista supera ese umbral. El flujo puede registrar ese aviso como pendiente y dejarlo disponible para revisión.\n\n[Anuncio de los límites de frecuencia en Vercel](https://vercel.com/changelog/workflow-sdk-adds-durable-rate-limits)\n\n[Documentación de límites de frecuencia de Workflow SDK](https://workflow-sdk.dev/docs/foundations/rate-limits)"
    }$snapshot$::jsonb),
    ($snapshot${
      "title": "Figma lleva las variables de movimiento a los prototipos",
      "slug": "figma-variables-movimiento-prototipos",
      "excerpt": "Figma permite reutilizar la duración, el retardo y la curva de aceleración de las transiciones. Un panel lateral sirve para ponerlo en práctica.",
      "category": "Sistemas de diseño",
      "tags": ["Figma", "prototipado", "variables"],
      "coverAssetId": "cover-figma-variables-movimiento",
      "bodyMarkdown": "## Un ajuste que comparten varios paneles\n\nEl 10 de diciembre de 2026 Figma anunció que los prototipos de Figma Design pueden usar variables para la duración, el retardo y la curva de aceleración de una transición. Una variable de tiempo puede controlar cuántos milisegundos dura la entrada. Una de aceleración controla cómo avanza el movimiento durante ese intervalo.\n\nSi los paneles de filtros y ajustes se abren del mismo modo, pueden usar la misma variable de duración. Al cambiarla de 240 a 200 milisegundos en el prototipo, ambas interacciones se actualizan desde un único punto.\n\n> El nombre de la variable ayuda a decidir qué interacciones deben cambiar juntas.\n\n## Del prototipo al navegador\n\nAl implementar el panel, vincula esa decisión a los tokens de movimiento del producto. Comprueba con teclado que el contenido está disponible al abrirlo y que el foco vuelve al control de apertura al cerrarlo. Repite el recorrido con movimiento reducido y comprueba que el panel se puede usar cuando se omite el desplazamiento.\n\n[Anuncio de las novedades de prototipado en Figma](https://www.figma.com/release-notes/#:~:text=Prototype%20with%20more%20creative%20control)\n\n[Guía para aplicar variables de tiempo y aceleración en Figma](https://help.figma.com/hc/en-us/articles/15343107263511-Apply-variables-to-designs)"
    }$snapshot$::jsonb)
  ) as articles(snapshot)
  loop
    perform private.assert_publishable(item.snapshot);

    insert into public.posts (slug, created_at, updated_at)
    values (item.snapshot ->> 'slug', publication_time, publication_time)
    on conflict (slug) do nothing
    returning * into inserted_post;

    if not found then
      continue;
    end if;

    select * into initial_revision
    from private.insert_post_revision(inserted_post, item.snapshot, 1);

    update public.posts
    set working_revision_id = initial_revision.id,
      published_revision_id = initial_revision.id,
      published_at = publication_time
    where id = inserted_post.id;
  end loop;
end;
$weekly_posts$;
