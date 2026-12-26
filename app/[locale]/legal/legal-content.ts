import type { Locale } from "@/app/lib/i18n";
import type { LegalPageKey } from "@/app/lib/legal-paths";

export type LegalSection = { heading: string; paragraphs: string[]; list?: string[] };
export type LegalDocument = { eyebrow: string; title: string; updated: string; intro: string; sections: LegalSection[] };

const ownerEs = [
  "Titular: Juan María Molins Cortés.",
  "NIF: 47693391Q.",
  "Domicilio: Calle Daoiz y Velarde 1, 28807 Alcalá de Henares (Madrid), España.",
  "Correo de contacto: hola@jmmcdevsign.com.",
  "Sitio web: https://www.jmmcdevsign.es",
];
const ownerEn = [
  "Owner: Juan María Molins Cortés.",
  "Spanish tax ID (NIF): 47693391Q.",
  "Address: Calle Daoiz y Velarde 1, 28807 Alcalá de Henares (Madrid), Spain.",
  "Contact email: hola@jmmcdevsign.com.",
  "Website: https://www.jmmcdevsign.es",
];

export const legalDocuments: Record<Locale, Record<LegalPageKey, LegalDocument>> = {
  es: {
    legalNotice: {
      eyebrow: "{ LEGAL }",
      title: "Aviso legal",
      updated: "Última actualización: 20 de diciembre de 2026.",
      intro: "Este sitio es el portfolio profesional y blog de tecnología de Juan María Molins Cortés (JMMC DevSign). Al navegar por él aceptas las condiciones de este aviso.",
      sections: [
        { heading: "Titular del sitio", paragraphs: [], list: ownerEs },
        {
          heading: "Objeto y uso",
          paragraphs: [
            "El sitio presenta servicios de desarrollo y diseño de productos digitales y publica artículos de actualidad tecnológica. Su contenido es informativo; no constituye asesoramiento profesional personalizado ni una oferta vinculante. Los precios, plazos o alcances de un proyecto solo serán firmes cuando consten en una propuesta o contrato aceptado por ambas partes.",
            "Te comprometes a usar el sitio conforme a la ley y a no dañar, sobrecargar ni intentar acceder sin autorización a sus sistemas, cuentas o datos.",
          ],
        },
        {
          heading: "Propiedad intelectual",
          paragraphs: [
            "Los artículos del blog se publican bajo licencia Creative Commons CC-BY-4.0, salvo que en el propio artículo se indique otra cosa: puedes compartirlos y adaptarlos citando la autoría y la licencia. El resto de contenidos (diseño, código, marca JMMC DevSign, textos del portfolio e imágenes no incluidas en un artículo) pertenecen a su titular o a sus licenciantes y no pueden reutilizarse sin autorización, salvo los usos permitidos por la ley. Las marcas y contenidos de terceros citados pertenecen a sus respectivos titulares.",
          ],
        },
        {
          heading: "Enlaces y contenidos de terceros",
          paragraphs: [
            "El sitio enlaza a fuentes y servicios de terceros (por ejemplo, las fuentes de cada artículo o vídeos de YouTube). Esos sitios tienen sus propias condiciones y políticas; el titular no responde de su contenido ni de su disponibilidad. Los vídeos incrustados solo se cargan desde YouTube cuando pulsas reproducir o aceptas la categoría correspondiente en el panel de cookies.",
          ],
        },
        {
          heading: "Responsabilidad",
          paragraphs: [
            "Se procura que la información sea exacta y esté actualizada, pero no se garantiza la ausencia de errores ni la disponibilidad ininterrumpida del sitio. En la medida permitida por la ley, el titular no responde de los daños derivados del uso de la información publicada ni de interrupciones o fallos técnicos ajenos a su control.",
          ],
        },
        {
          heading: "Ley aplicable",
          paragraphs: [
            "Este aviso se rige por la legislación española. Para cualquier controversia, las partes se someten a los juzgados y tribunales que correspondan conforme a la normativa vigente, sin perjuicio de los derechos que la ley reconozca a las personas consumidoras.",
          ],
        },
      ],
    },
    privacy: {
      eyebrow: "{ PRIVACIDAD }",
      title: "Política de privacidad",
      updated: "Última actualización: 20 de diciembre de 2026.",
      intro: "Aquí se explica qué datos personales trata este sitio, para qué, con qué base legal y cómo ejercer tus derechos. Solo se tratan los datos necesarios para las finalidades descritas.",
      sections: [
        { heading: "Responsable del tratamiento", paragraphs: [], list: ownerEs },
        {
          heading: "Qué datos se tratan y para qué",
          paragraphs: [],
          list: [
            "Formulario de contacto: nombre, correo electrónico, tipo de proyecto y mensaje, para responder a tu consulta y, si procede, preparar una propuesta. Base legal: tu consentimiento al enviar el formulario y, en su caso, la aplicación de medidas precontractuales a petición tuya.",
            "Cuentas de miembros y acceso editorial: nombre, correo, credenciales cifradas y rol asignado, para gestionar el acceso, la seguridad y la publicación de contenidos. Base legal: ejecución de la relación de acceso y consentimiento en el registro.",
            "Datos técnicos de navegación: dirección IP y registros de servidor generados por el alojamiento, para seguridad, diagnóstico y prevención de abusos. Base legal: interés legítimo en mantener el sitio seguro y operativo.",
            "Medición propia de audiencia: solo si aceptas la categoría de analítica, se cuentan de forma agregada por día las visitas, páginas vistas y clics en enlaces de la web (página, origen agrupado, dispositivo, país e idioma), sin guardar tu IP ni identificadores y sin herramientas de terceros. Se conserva 24 meses. Base legal: tu consentimiento, revocable desde «Configurar cookies».",
            "Cookies y almacenamiento local: solo los descritos en la política de cookies. La categoría de marketing requiere tu consentimiento previo y no hay publicidad activa.",
          ],
        },
        {
          heading: "Proveedores y destinatarios",
          paragraphs: [
            "No se venden datos personales. Para prestar el servicio se utilizan proveedores que actúan como encargados del tratamiento o responsables independientes según el caso:",
          ],
          list: [
            "Vercel: alojamiento y entrega del sitio web.",
            "Supabase: base de datos, autenticación de cuentas y envío de correos del sistema y del formulario de contacto.",
            "Google/YouTube: solo cuando reproduces un vídeo incrustado o aceptas la categoría de marketing y contenido externo; en ese momento Google puede tratar datos conforme a su propia política.",
          ],
        },
        {
          heading: "Transferencias internacionales",
          paragraphs: [
            "Algunos proveedores pueden tratar datos fuera del Espacio Económico Europeo. En esos casos se aplican las garantías previstas en el Reglamento General de Protección de Datos, como cláusulas contractuales tipo o decisiones de adecuación, según el proveedor.",
          ],
        },
        {
          heading: "Conservación",
          paragraphs: [
            "Los mensajes de contacto se conservan mientras dure la conversación y, después, el tiempo necesario para atender responsabilidades legales. Los datos de cuenta se conservan mientras la cuenta esté activa y se eliminan o bloquean tras su cierre conforme a los plazos legales. Los registros técnicos se conservan por periodos cortos con fines de seguridad.",
          ],
        },
        {
          heading: "Tus derechos",
          paragraphs: [
            "Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar tu consentimiento cuando el tratamiento se base en él, escribiendo a hola@jmmcdevsign.com. Es posible que se te pida acreditar tu identidad. Si consideras que el tratamiento no se ajusta a la normativa, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).",
          ],
        },
        {
          heading: "Menores",
          paragraphs: [
            "El sitio no está dirigido a menores de 14 años. Si eres menor de esa edad, no envíes datos personales sin autorización de tu madre, padre o tutor legal.",
          ],
        },
        {
          heading: "Cambios en esta política",
          paragraphs: [
            "Si cambian las finalidades o los proveedores, esta política se actualizará y se indicará la nueva fecha. Si el cambio requiere tu consentimiento, se te pedirá antes de aplicar el nuevo tratamiento.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "{ COOKIES }",
      title: "Política de cookies",
      updated: "Última actualización: 20 de diciembre de 2026.",
      intro: "Este sitio usa solo las cookies y el almacenamiento local necesarios para funcionar, salvo que aceptes otras categorías en la modal de configuración. La analítica es propia y agregada; no hay publicidad ni analítica de terceros.",
      sections: [
        {
          heading: "Qué son y cómo se gestionan",
          paragraphs: [
            "Las cookies y tecnologías similares (como el almacenamiento local del navegador) guardan información en tu dispositivo. Las estrictamente necesarias no requieren consentimiento. La analítica propia y el marketing solo se activan si los aceptas; puedes aceptar, rechazar o configurar cada categoría en la modal inicial y cambiar tu elección en cualquier momento desde «Configurar cookies» en el pie de página. Tu elección se guarda durante 12 meses.",
          ],
        },
        {
          heading: "Cookies y almacenamiento utilizados",
          paragraphs: [],
          list: [
            "jmmc-cookie-consent (cookie propia, necesaria, 12 meses): guarda tu elección de categorías, su versión y la fecha.",
            "Cookies de sesión de Supabase (propias, necesarias, duración de la sesión o hasta cerrar sesión): mantienen tu acceso de miembro o editor cuando inicias sesión.",
            "jmmc-password-recovery (cookie propia, necesaria, 10 minutos): protege el proceso de recuperación de contraseña.",
            "jmmc-theme (almacenamiento local, necesario/preferencia): recuerda el tema visual que eliges.",
            "Almacenamiento local de las demos (propio, funcional): guarda en tu navegador los datos de ejemplo que creas en las demos interactivas; no se envían al servidor.",
            "YouTube/Google (tercero, marketing y contenido externo): solo si pulsas reproducir en un vídeo incrustado o aceptas esa categoría; Google puede instalar cookies conforme a su política. Los vídeos se sirven desde youtube-nocookie.com.",
          ],
        },
        {
          heading: "Analítica propia y publicidad",
          paragraphs: [
            "Si aceptas la categoría de analítica, el sitio cuenta visitas, páginas vistas y clics en enlaces de la web de forma agregada por día (página, origen agrupado, dispositivo, país e idioma), sin guardar tu dirección IP, sin identificadores de visitante y sin herramientas de terceros como Google Analytics. Para saber si es una visita nueva se usa un marcador temporal de sesión en tu navegador que desaparece al cerrarlo. Las cuentas de administración y edición no se cuentan. Los contadores se conservan 24 meses. No hay publicidad activa; si se activara, solo cargaría tras tu consentimiento para la categoría de marketing y esta política se actualizaría antes.",
          ],
        },
        {
          heading: "Cómo revocar o borrar",
          paragraphs: [
            "Puedes cambiar o revocar tu consentimiento desde «Configurar cookies» en el pie de página, con el mismo efecto que al darlo. También puedes borrar las cookies y el almacenamiento local desde los ajustes de tu navegador; al hacerlo, el banner volverá a aparecer y deberás iniciar sesión de nuevo si tenías una cuenta activa.",
          ],
        },
      ],
    },
  },
  en: {
    legalNotice: {
      eyebrow: "{ LEGAL }",
      title: "Legal notice",
      updated: "Last updated: 20 December 2026.",
      intro: "This site is the professional portfolio and technology blog of Juan María Molins Cortés (JMMC DevSign). By browsing it you accept the terms of this notice.",
      sections: [
        { heading: "Site owner", paragraphs: [], list: ownerEn },
        {
          heading: "Purpose and use",
          paragraphs: [
            "The site presents digital product development and design services and publishes technology articles. Its content is for information only; it is not personalised professional advice or a binding offer. Prices, timelines and project scope are only firm when set out in a proposal or contract accepted by both parties.",
            "You agree to use the site lawfully and not to damage, overload or attempt unauthorised access to its systems, accounts or data.",
          ],
        },
        {
          heading: "Intellectual property",
          paragraphs: [
            "Blog articles are published under the Creative Commons CC-BY-4.0 licence unless the article states otherwise: you may share and adapt them with attribution and a licence notice. All other content (design, code, the JMMC DevSign brand, portfolio copy and images not part of an article) belongs to the owner or its licensors and may not be reused without permission, except as allowed by law. Third-party trademarks and content belong to their respective owners.",
          ],
        },
        {
          heading: "Third-party links and content",
          paragraphs: [
            "The site links to third-party sources and services (for example, each article's sources or YouTube videos). Those sites have their own terms and policies; the owner is not responsible for their content or availability. Embedded videos only load from YouTube when you press play or accept the corresponding category in the cookie panel.",
          ],
        },
        {
          heading: "Liability",
          paragraphs: [
            "Information is kept accurate and up to date as far as possible, but freedom from errors and uninterrupted availability are not guaranteed. To the extent permitted by law, the owner is not liable for damages arising from use of the published information or from interruptions or technical failures beyond his control.",
          ],
        },
        {
          heading: "Governing law",
          paragraphs: [
            "This notice is governed by Spanish law. Any dispute will be subject to the courts determined by the applicable regulations, without prejudice to consumer rights recognised by law.",
          ],
        },
      ],
    },
    privacy: {
      eyebrow: "{ PRIVACY }",
      title: "Privacy policy",
      updated: "Last updated: 20 December 2026.",
      intro: "This policy explains what personal data this site processes, why, on what legal basis, and how to exercise your rights. Only data necessary for the purposes described is processed.",
      sections: [
        { heading: "Data controller", paragraphs: [], list: ownerEn },
        {
          heading: "Data processed and purposes",
          paragraphs: [],
          list: [
            "Contact form: name, email address, project type and message, to answer your enquiry and, where relevant, prepare a proposal. Legal basis: your consent when sending the form and, where applicable, pre-contractual steps at your request.",
            "Member and editorial accounts: name, email, encrypted credentials and assigned role, to manage access, security and content publishing. Legal basis: performance of the access relationship and consent at registration.",
            "Technical browsing data: IP address and server logs generated by hosting, for security, diagnostics and abuse prevention. Legal basis: legitimate interest in keeping the site secure and operational.",
            "Our own audience measurement: only if you accept the analytics category, visits, pageviews and website link clicks are counted in daily aggregate form (page, grouped source, device, country and language), with no IP address or identifiers stored and no third-party tools. Kept for 24 months. Legal basis: your consent, withdrawable via “Cookie settings”.",
            "Cookies and local storage: only those described in the cookie policy. The marketing category requires your prior consent and no advertising is enabled.",
          ],
        },
        {
          heading: "Providers and recipients",
          paragraphs: [
            "Personal data is not sold. The following providers are used to deliver the service, acting as processors or independent controllers as applicable:",
          ],
          list: [
            "Vercel: website hosting and delivery.",
            "Supabase: database, account authentication and system/contact-form email delivery.",
            "Google/YouTube: only when you play an embedded video or accept the marketing and external content category; Google may then process data under its own policy.",
          ],
        },
        {
          heading: "International transfers",
          paragraphs: [
            "Some providers may process data outside the European Economic Area. In those cases the safeguards provided for in the General Data Protection Regulation apply, such as standard contractual clauses or adequacy decisions, depending on the provider.",
          ],
        },
        {
          heading: "Retention",
          paragraphs: [
            "Contact messages are kept for the duration of the conversation and afterwards for as long as needed to meet legal responsibilities. Account data is kept while the account is active and deleted or blocked after closure in line with legal periods. Technical logs are kept for short periods for security purposes.",
          ],
        },
        {
          heading: "Your rights",
          paragraphs: [
            "You may exercise your rights of access, rectification, erasure, objection, restriction of processing and portability, and withdraw consent where processing is based on it, by writing to hola@jmmcdevsign.com. You may be asked to verify your identity. If you believe processing does not comply with the law, you may complain to the Spanish Data Protection Agency (www.aepd.es).",
          ],
        },
        {
          heading: "Children",
          paragraphs: [
            "The site is not directed at children under 14. If you are under that age, do not send personal data without authorisation from your parent or legal guardian.",
          ],
        },
        {
          heading: "Changes to this policy",
          paragraphs: [
            "If purposes or providers change, this policy will be updated with a new date. If a change requires your consent, it will be requested before the new processing applies.",
          ],
        },
      ],
    },
    cookies: {
      eyebrow: "{ COOKIES }",
      title: "Cookie policy",
      updated: "Last updated: 20 December 2026.",
      intro: "This site uses only the cookies and local storage needed to work, unless you accept other categories in the settings modal. Analytics is our own and aggregated; there is no advertising or third-party analytics.",
      sections: [
        {
          heading: "What they are and how they are managed",
          paragraphs: [
            "Cookies and similar technologies (such as browser local storage) store information on your device. Strictly necessary ones do not require consent. Our own analytics and marketing are only enabled if you accept them; you can accept, reject or configure each category in the initial modal and change your choice at any time via “Cookie settings” in the footer. Your choice is stored for 12 months.",
          ],
        },
        {
          heading: "Cookies and storage used",
          paragraphs: [],
          list: [
            "jmmc-cookie-consent (first-party cookie, necessary, 12 months): stores your category choice, its version and the date.",
            "Supabase session cookies (first-party, necessary, session duration or until sign-out): keep your member or editor access when you sign in.",
            "jmmc-password-recovery (first-party cookie, necessary, 10 minutes): protects the password recovery process.",
            "jmmc-theme (local storage, necessary/preference): remembers your chosen visual theme.",
            "Demo local storage (first-party, functional): stores sample data you create in the interactive demos in your browser; it is not sent to the server.",
            "YouTube/Google (third party, marketing and external content): only if you press play on an embedded video or accept that category; Google may set cookies under its own policy. Videos are served from youtube-nocookie.com.",
          ],
        },
        {
          heading: "Our own analytics and advertising",
          paragraphs: [
            "If you accept the analytics category, the site counts visits, pageviews and website link clicks in daily aggregate form (page, grouped source, device, country and language), with no IP address stored, no visitor identifiers and no third-party tools such as Google Analytics. A temporary session marker in your browser, deleted when you close it, tells whether it is a new visit. Admin and editor accounts are not counted. Counters are kept for 24 months. No advertising is enabled; if it were, it would only load after your consent to the marketing category and this policy would be updated beforehand.",
          ],
        },
        {
          heading: "How to withdraw or delete",
          paragraphs: [
            "You can change or withdraw your consent via “Cookie settings” in the footer, with the same effect as giving it. You can also delete cookies and local storage in your browser settings; the banner will then appear again and you will need to sign in again if you had an active account.",
          ],
        },
      ],
    },
  },
};
