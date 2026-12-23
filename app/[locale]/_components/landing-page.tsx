"use client";

import { useLocale } from "@/app/lib/locale-context";
import { localePath } from "@/app/lib/i18n";

import { usePublicCopy } from "@/app/lib/use-public-copy";

import Image from "next/image";
import Link from "@/app/components/site-link";

import { ContactForm } from "@/app/[locale]/_components/contact-form";
import { LegalLinks } from "@/app/[locale]/_components/legal-links";
import { LandingCapabilities } from "@/app/[locale]/_components/landing-capabilities";
import { LandingDemos } from "@/app/[locale]/_components/landing-demos";
import { LandingHeroMotion } from "@/app/[locale]/_components/landing-hero-motion";
import { HeroStar, LandingHeroTransition } from "@/app/[locale]/_components/landing-hero-transition";
import { LandingMotionLink } from "@/app/[locale]/_components/landing-motion-link";
import { LandingProjects, type LandingProject } from "@/app/[locale]/_components/landing-projects";
import { LandingCases } from "@/app/[locale]/_components/landing-cases";
import { LandingServices, type LandingService } from "@/app/[locale]/_components/landing-services";
import { LandingTrajectory, type TrajectoryEntry } from "@/app/[locale]/_components/landing-trajectory";
import { LandingUtcClock } from "@/app/[locale]/_components/landing-utc-clock";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardMeta,
  CardTitle,
  LoadingState,
} from "@/app/components/ui";

type LandingSectionId =
  | "presentacion"
  | "demos"
  | "skills"
  | "trayectoria"
  | "proyectos"
  | "servicios"
  | "blog"
  | "contacto";

type LandingSection = {
  id: LandingSectionId;
  index: string;
  eyebrow: string;
  title: string;
};

const landingSections = {
  presentacion: {
    id: "presentacion",
    index: "01",
    eyebrow: "Dossier / perfil profesional",
    title: "Sobre mí",
  },
  demos: {
    id: "demos",
    index: "02",
    eyebrow: "Experimentos / producto",
    title: "Demos interactivas",
  },
  skills: {
    id: "skills",
    index: "03",
    eyebrow: "Matriz / sistemas",
    title: "Capacidades técnicas",
  },
  trayectoria: {
    id: "trayectoria",
    index: "04",
    eyebrow: "Registro / trayectoria",
    title: "Trayectoria",
  },
  proyectos: {
    id: "proyectos",
    index: "05",
    eyebrow: "Archivo / producto",
    title: "Proyectos seleccionados",
  },
  servicios: {
    id: "servicios",
    index: "06",
    eyebrow: "Oferta / colaboración",
    title: "Servicios",
  },
  blog: {
    id: "blog",
    index: "07",
    eyebrow: "Archivo / publicaciones",
    title: "Publicaciones técnicas",
  },
  contacto: {
    id: "contacto",
    index: "08",
    eyebrow: "Canal / contacto directo",
    title: "Construyamos algo que perdure",
  },
} satisfies Record<LandingSectionId, LandingSection>;

const timeline: readonly TrajectoryEntry[] = [
  {
    period: "08/2018 — 11/2019",
    role: "Angular Developer",
    company: "Everis (NTT Data)",
    detail: "Desarrollo y evolución de la plataforma web de Orange con Angular e Ionic, componentes reutilizables y servicios backend con Node.js en un entorno de alta exigencia de producto.",
  },
  {
    period: "11/2019 — 04/2020",
    role: "Frontend Developer | UI Designer",
    company: "Nateevo",
    detail: "Implementación responsive de alta fidelidad a partir de diseños UX/UI con JavaScript, jQuery y Pug, cuidando consistencia visual, accesibilidad y entrega con Git.",
  },
  {
    period: "06/2020 — 06/2021",
    role: "Angular Developer",
    company: "Dimática Software",
    detail: "Desarrollo y mantenimiento de aplicaciones empresariales con Angular, Material UI y Tailwind CSS, priorizando componentes reutilizables, mantenibilidad y calidad de código.",
  },
  {
    period: "06/2021 — 05/2023",
    role: "Angular Developer",
    company: "ViewNext",
    detail: "Desarrollo de la banca online del Banco Santander con Angular 14+ y TypeScript: interfaces seguras y escalables, integración con servicios Node.js y entrega continua con GitHub.",
  },
  {
    period: "05/2023 — ACTUALIDAD",
    role: "Senior Angular Developer",
    company: "Accenture",
    detail: "Desarrollo senior en la banca online del Banco Santander con Angular 14+, TypeScript, Material UI y Tailwind CSS. Creación y mantenimiento de componentes reutilizables documentados en Storybook, con CI/CD en Jenkins.",
  },
  {
    period: "11/2025 — ACTUALIDAD",
    role: "Senior Frontend Developer",
    company: "Custos Mobile",
    detail: "Liderazgo técnico frontend en pasarelas de pago, dashboards de gestión remota y TPV: diseño técnico de producto, revisión de PR, design system en Storybook e integración práctica de IA con MCP, Skills y Agents. CI/CD con GitLab y GitHub.",
  },
];

const projects: readonly LandingProject[] = [
  {
    description: "Banca online para particulares y empresas: cuentas, tarjetas, transferencias, recibos, Bizum y contratación de productos desde la web y la app, con área privada segura, firma digital y componentes reutilizables documentados en Storybook.",
    name: "Banco Santander",
    url: "https://www.bancosantander.es/particulares/banca-online",
    stack: ["Angular 14+", "TypeScript", "Material UI", "Tailwind CSS", "Storybook", "Node.js", "Jenkins CI/CD", "GitHub"],
  },
  {
    description: "Web corporativa de la compañía biofarmacéutica global especializada en dermatología médica: ciencia e I+D, áreas terapéuticas, noticias, inversores y sostenibilidad, con contenidos para profesionales sanitarios y pacientes.",
    name: "Almirall",
    url: "https://www.almirall.es/",
    stack: ["Next.js", "React", "JavaScript"],
  },
  {
    description: "Web oficial del club: actualidad, calendario y resultados, entradas, tienda oficial, Barça One y contenido multimedia para culers de todo el mundo, en varios idiomas.",
    name: "FC Barcelona",
    url: "https://www.fcbarcelona.es/",
    stack: ["Pulselive", "JavaScript", "jQuery", "HTML5"],
  },
  {
    description: "Plataforma del modelo formativo del Barça: residencia de deportistas, programa Masia 360, educación, salud y acompañamiento integral a la cantera dentro y fuera del campo.",
    name: "La Masía FCB",
    url: "https://www.fcbarcelona.es/es/club/identidad/la-masia",
    stack: ["Pulselive", "JavaScript", "jQuery", "HTML5"],
  },
  {
    description: "Portal de seguros para particulares y empresas: coche, moto, hogar, salud, vida, mascotas y viajes, con cálculo de precio online, contratación, área de clientes, gestión de pólizas y Club Mapfre.",
    name: "Mapfre",
    url: "https://www.mapfre.es/",
    stack: ["Angular", "TypeScript", "SASS"],
  },
  {
    description: "Banca digital para particulares: cuentas, tarjetas, Bizum, hipotecas, préstamos, seguros e inversión desde la web y la app, con área privada y contratación online.",
    name: "Unicaja",
    url: "https://www.unicajabanco.es/",
    stack: ["Angular", "TypeScript", "Tailwind"],
  },
  {
    description: "Portal del operador de telecomunicaciones: fibra, móvil 5G y televisión con contratación online, carrito de compra, área de cliente y gigas para compartir y acumular.",
    name: "Jazztel",
    url: "https://www.jazztel.com/",
    stack: ["Next.js", "React", "CoreMedia", "JavaScript"],
  },
  {
    description: "Plataforma educativa digital con gestión de cursos, alumnado y contenido multimedia, panel de administración y experiencia de aprendizaje responsive.",
    name: "Eleia",
    stack: ["Angular", "TypeScript", "Node.js"],
  },
  {
    description: "Sistema de atención inteligente para clínicas veterinarias: triaje con IA y agenda automática por WhatsApp 24/7, recordatorios, correo integrado y dashboard de gestión con autenticación por roles y demo aislada con datos ficticios.",
    name: "Clinvetia",
    stack: ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS", "MongoDB Atlas", "Mongoose", "WhatsApp Business", "n8n", "Gemini / OpenAI", "Brevo", "reCAPTCHA Enterprise", "Google Calendar", "Docker", "Vercel"],
    demo: {
      url: "https://clinvetia.com",
      adminUrl: "https://clinvetia.com/admin",
      user: "demo@clinvetia.com",
      password: "Demo1234!",
    },
  },
  {
    description: "Empresa de desarrollo de software del Grupo Sermicro: servicios IT multidisciplinares, integración de soluciones, portalización y gestión del conocimiento para sector público y privado, con casos en administración, energía y movilidad eléctrica.",
    name: "Dimática",
    url: "https://www.dimaticasoftware.com/",
    stack: ["WordPress", "PHP", "jQuery", "Toolset", "qTranslate-X"],
  },
  {
    description: "Web del centro oficial de educación superior musical de Cataluña: grado y máster en música, agenda de conciertos, admisiones y gestión académica para alumnado y profesorado.",
    name: "ESMUC",
    url: "https://www.esmuc.cat/",
    stack: ["WordPress", "PHP", "WPML", "jQuery"],
  },
  {
    description: "E-commerce de floristería en Segovia con catálogo, pedidos online y contenido gestionado con Storyblok como CMS headless, desplegado en Vercel.",
    name: "Flor de Loto",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Storyblok", "Vercel"],
    url: "https://flor-d-loto-glass.vercel.app",
  },
  {
    description: "Portal corporativo del grupo de servicios TIC: ciberseguridad, desarrollo de software, comunicaciones, despliegues, mantenimiento y soporte para grandes organizaciones.",
    name: "Sermicro",
    url: "https://gruposermicro.com/",
    stack: ["WordPress", "PHP", "jQuery", "Toolset", "qTranslate-X"],
  },
  {
    description: "Web corporativa de imprenta offset y digital: diseño gráfico y web, gran formato, rotulación, papelería e imagen corporativa para empresas.",
    name: "Servegraf",
    stack: ["Angular", "JavaScript", "HTML5"],
  },
];

const services: readonly LandingService[] = [
  {
    description: "Desarrollo frontend senior con Angular, React y Next.js, design systems en Storybook e interfaces accesibles y de alto rendimiento, con capacidad fullstack para llevar el producto a producción.",
    index: "01",
    title: "Desarrollo Web Fullstack",
  },
  {
    description: "Automatización inteligente con Claude, MCP, Skills y Agents. Integro IA en flujos de trabajo reales para optimizar procesos, conectar herramientas y potenciar la productividad de tu negocio.",
    index: "02",
    title: "IA y Automatización",
  },
  {
    description: "Diseño y gestión de infraestructura cloud con Docker, AWS y CI/CD. Automatización de deploys, escalado y monitorización para entornos de producción.",
    index: "03",
    title: "Infraestructura DevOps",
  },
  {
    description: "Acompaño a equipos de producto desde la estrategia técnica hasta la entrega: arquitectura frontend, code review, design systems y decisiones UX orientadas a impacto de negocio.",
    index: "04",
    title: "Consultoría Técnica",
  },
];

function SectionHeader({
  action,
  section,
  aside,
}: Readonly<{
  action?: React.ReactNode;
  aside?: string;
  section: LandingSection;
}>) {
  const t = usePublicCopy();
  return (
    <header className="flex flex-wrap items-end justify-between gap-space-lg border-b border-border pb-space-lg">
      <div>
        <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent-text">
          {`[ SECTION // ${section.index} ]`} {t(section.eyebrow)}
        </p>
        <h2 className="mt-space-sm max-w-4xl font-headline text-headline-xl-mobile uppercase leading-none tracking-[-0.02em] text-primary lg:text-display-hero" id={`${section.id}-title`}>
          {t(section.title)}
        </h2>
      </div>
      {action ?? (
        <span className="font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant">
          {aside ?? t("{ REGISTRO / ACTIVO }")}
        </span>
      )}
    </header>
  );
}

function HeroWarp() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip opacity-80" data-hero-warp>
      <svg className="absolute inset-0 h-full w-full" data-hero-layer="radial-lines" data-hero-parallax="scroll" fill="none" preserveAspectRatio="none" viewBox="0 0 1440 900">
        <defs>
          <linearGradient id="hero-warp-gradient" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#EFEBE3" stopOpacity="0.08" />
            <stop offset="62%" stopColor="#FF5A1F" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0.9" />
          </linearGradient>
          <radialGradient id="hero-warp-glow">
            <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#FF5A1F" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g data-hero-layer="glow" data-hero-parallax="pointer">
          <circle cx="720" cy="450" fill="url(#hero-warp-glow)" r="260" />
        </g>
        <g data-hero-layer="rays" stroke="url(#hero-warp-gradient)">
          <line opacity="0.45" strokeWidth="1.5" x1="0" x2="680" y1="0" y2="430" />
          <line opacity="0.45" strokeWidth="1.5" x1="1440" x2="760" y1="0" y2="430" />
          <line opacity="0.45" strokeWidth="1.5" x1="0" x2="680" y1="900" y2="470" />
          <line opacity="0.45" strokeWidth="1.5" x1="1440" x2="760" y1="900" y2="470" />
          <line opacity="0.7" x1="720" x2="720" y1="0" y2="360" />
          <line opacity="0.7" x1="720" x2="720" y1="900" y2="540" />
          <line opacity="0.7" x1="0" x2="620" y1="450" y2="450" />
          <line opacity="0.7" x1="1440" x2="820" y1="450" y2="450" />
          <line opacity="0.3" x1="180" x2="690" y1="90" y2="435" />
          <line opacity="0.3" x1="1260" x2="750" y1="90" y2="435" />
          <line opacity="0.3" x1="180" x2="690" y1="810" y2="465" />
          <line opacity="0.3" x1="1260" x2="750" y1="810" y2="465" />
        </g>
      </svg>
      <svg className="absolute inset-0 h-full w-full" data-hero-layer="constellation" fill="none" preserveAspectRatio="none" viewBox="0 0 1440 900">
        <g className="stroke-border" data-hero-layer="constellation-lines" opacity="0.45" strokeDasharray="3 3" strokeWidth="0.75">
          <path d="M220 280H310V460L240 470" />
          <path d="M480 480V300L550 390L620 300V480" />
          <path d="M820 480V300L890 390L960 300V480" />
          <path d="M1200 310 1120 380 1130 470 1210 480" />
        </g>
        <g className="fill-accent" data-hero-layer="constellation-nodes">
          <circle cx="220" cy="280" r="3" />
          <circle cx="310" cy="460" r="3" />
          <circle cx="480" cy="480" r="3" />
          <circle cx="620" cy="480" r="3" />
          <circle cx="820" cy="480" r="3" />
          <circle cx="960" cy="480" r="3" />
          <circle cx="1200" cy="310" r="3" />
          <circle cx="1210" cy="480" r="3" />
        </g>
      </svg>
      <svg className="absolute inset-0 h-full w-full" data-hero-layer="guides" fill="none" preserveAspectRatio="none" viewBox="0 0 1440 900">
        <path className="stroke-border" d="M0 450H1440M720 0V900" strokeDasharray="4 12" strokeWidth="1" />
        <path className="stroke-border opacity-60" d="M0 0 720 450 1440 0M0 900 720 450 1440 900" strokeWidth="1" />
        <circle className="fill-background stroke-accent" cx="720" cy="450" r="22" strokeWidth="1" />
        <circle className="fill-none stroke-border" cx="720" cy="450" r="96" strokeWidth="1" />
      </svg>
    </div>
  );
}

function HeroMonogram() {
  return (
    <div className="relative z-10 flex w-full items-center justify-between gap-space-sm px-1 sm:px-space-lg lg:px-space-xl" data-hero-element="monogram">
      <span aria-hidden="true" className="font-headline text-[clamp(5rem,36vw,10rem)] font-light leading-none text-on-surface-variant opacity-40 sm:text-[15rem] lg:text-[21rem]" data-hero-element="bracket-left">
        {"{"}
      </span>
      <div className="flex min-w-0 flex-1 items-center justify-center gap-space-sm sm:gap-space-lg lg:gap-space-xl">
        <span className="font-headline text-[clamp(2.5rem,16vw,4.5rem)] font-bold leading-none tracking-[-0.08em] text-primary sm:text-[8rem] lg:text-[14rem]" data-hero-element="monogram-left">JM</span>
        <span aria-hidden="true" className="block size-[clamp(2.2rem,13vw,10rem)] shrink-0 text-accent" data-hero-star-origin>
          <span className="block size-full" data-hero-element="star"><HeroStar /></span>
        </span>
        <span className="font-headline text-[clamp(2.5rem,16vw,4.5rem)] font-bold leading-none tracking-[-0.08em] text-primary sm:text-[8rem] lg:text-[14rem]" data-hero-element="monogram-right">MC</span>
      </div>
      <span aria-hidden="true" className="font-headline text-[clamp(5rem,36vw,10rem)] font-light leading-none text-on-surface-variant opacity-40 sm:text-[15rem] lg:text-[21rem]" data-hero-element="bracket-right">
        {"}"}
      </span>
    </div>
  );
}

function HeroSection() {
  const locale = useLocale();
  const t = usePublicCopy();
  return (
    <section aria-labelledby="hero-title" className="relative flex min-h-[calc(100svh_-_var(--landing-header-height))] flex-col justify-between overflow-clip border-b border-border bg-surface-container-lowest px-margin py-space-md sm:px-margin-tablet lg:min-h-[max(calc(100svh_-_var(--landing-header-height)),700px)] lg:px-margin-desktop lg:py-space-lg">
      <LandingHeroMotion>
        <HeroWarp />
        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-space-md border-b border-border pb-space-md font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant" data-hero-element="metadata">
          <span className="flex min-w-0 items-center gap-space-sm"><span aria-hidden="true" className="shrink-0 text-accent">✦</span><span className="truncate">{"{ COORD: 40.4168° N, 3.7038° W }"}</span></span>
          <div className="hidden items-center justify-self-center gap-space-lg text-center md:flex"><span>{"{ VELOCITY: C_WARP_0.98 }"}</span><span>{"{ VECTOR: KERNEL_PRODUCTION }"}</span></div>
          <span className="flex min-w-0 items-center justify-self-end gap-space-sm"><span aria-hidden="true" className="size-2 shrink-0 bg-accent motion-safe:animate-pulse" /><LandingUtcClock /></span>
        </div>

        <div className="relative z-10 grid gap-space-md py-space-md text-center max-lg:[@media(max-height:38rem)]:gap-space-sm max-lg:[@media(max-height:38rem)]:py-space-sm lg:gap-space-lg lg:py-space-xl" data-hero-element="stage">
          <p className="font-mono text-mono-code uppercase tracking-[0.18em] text-accent-text" data-hero-element="eyebrow">JMMC // SENIOR FRONTEND DEVELOPER &amp; UX ENGINEER</p>
          <h1 className="sr-only" id="hero-title">{t("Juanma Molins — Senior Frontend Developer, design systems y experiencia de usuario")}</h1>
          <HeroMonogram />
          <p className="mx-auto max-w-2xl text-body-md text-on-surface-variant sm:text-body-lg" data-hero-element="description">
            {t("Ayudo a equipos de producto a lanzar interfaces rápidas, accesibles y escalables con Angular, React y Next.js, design systems en Storybook y criterio UX de principio a fin.")}</p>
          <div className="flex flex-wrap items-center justify-center gap-space-sm" data-hero-element="cta">
            <LandingMotionLink className="inline-flex min-h-12 items-center justify-center border border-primary bg-primary px-space-lg font-headline text-label-caps uppercase tracking-[0.08em] text-primary-foreground" href="#presentacion">{t("Ver casos y proyectos")}</LandingMotionLink>
            <LandingMotionLink className="inline-flex min-h-12 items-center justify-center border border-border-strong px-space-lg font-headline text-label-caps uppercase tracking-[0.08em] text-primary" href={localePath("/es/demos", locale)} variant="outline">{t("Abrir demos interactivas")}</LandingMotionLink>
          </div>
        </div>

        <div className="relative z-10 border-t border-border pt-space-md text-end font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant max-lg:order-last max-lg:mt-space-sm" data-hero-element="rail">
          <span>{"{ ANGULAR / REACT / DESIGN SYSTEMS / UX / MADRID }"}</span>
        </div>
      </LandingHeroMotion>
    </section>
  );
}

function PresentationSection() {
  const t = usePublicCopy();
  const section = landingSections.presentacion;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface px-margin py-space-xl sm:px-margin-tablet lg:px-margin-desktop lg:py-space-2xl">
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-lg lg:gap-space-xl" data-hero-presentation-content>
        <SectionHeader aside="{ AVAILABLE FOR KEY CONTRACTS }" section={section} />
        <div className="grid gap-space-lg lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <div><CardMeta>{t("Juanma Molins / perfil profesional")}</CardMeta><CardTitle className="mt-space-sm text-headline-lg">{t("Senior Frontend Developer especializado en Angular, React y design systems")}</CardTitle></div>
              <Badge variant="active">{t("Disponible")}</Badge>
            </CardHeader>
            <CardContent className="grid gap-space-lg">
              <div className="grid gap-space-md text-body-lg text-on-surface-variant">
                <p className="font-headline text-headline-md uppercase leading-tight text-primary">{t("Convierto requisitos complejos en productos digitales claros, accesibles y listos para producción.")}</p>
                <p>{t("Soy Juanma Molins, desarrollador frontend senior con más de 13 años de experiencia creando productos digitales en banca, telecomunicaciones, salud, deporte y educación. He trabajado en plataformas de gran escala como la banca online del Banco Santander y la web de Orange, especializándome en Angular y TypeScript, React y Next.js, design systems con Storybook, accesibilidad y rendimiento web.")}</p>
                <p>{t("Mi valor diferencial es unir diseño e ingeniería en un mismo perfil: research y UX, prototipado en Figma y Adobe, componentes reutilizables documentados y código mantenible revisado en equipo. Lidero técnicamente el frontend en Custos Mobile y aplico IA con MCP, Skills y Agents solo donde aporta valor medible al producto y al proceso de desarrollo.")}</p>
                <p>{t("Colaboro con equipos que necesitan elevar la calidad de su interfaz y su sistema de diseño sin perder velocidad de entrega, desde Madrid y en remoto. Fuera del trabajo valoro viajar, hacer deporte y estar con mi familia.")}</p>
              </div>
              <div className="grid gap-space-sm border-t border-border pt-space-lg font-mono text-mono-code uppercase tracking-[0.1em] text-on-surface-variant sm:grid-cols-3"><span>{t("Madrid / remoto")}</span><span>Angular · React · Next.js</span><span>{t("UX + design systems")}</span></div>
              <div className="grid grid-cols-3 gap-space-md border-t border-border pt-space-lg">
                <div className="min-w-0"><p className="font-headline text-headline-md text-primary sm:text-headline-xl">+13</p><p className="break-words font-mono text-mono-code uppercase text-on-surface-variant">{t("Años de experiencia")}</p></div>
                <div className="min-w-0"><p className="font-headline text-headline-md text-primary sm:text-headline-xl">40</p><p className="break-words font-mono text-mono-code uppercase text-on-surface-variant">{t("Stories en Storybook")}</p></div>
                <div className="min-w-0"><p className="font-headline text-headline-md text-primary sm:text-headline-xl">{t("IA +")}</p><p className="break-words font-mono text-mono-code uppercase text-on-surface-variant">{t("Automatización aplicada")}</p></div>
              </div>
            </CardContent>
          </Card>

          <Card className="max-lg:order-first lg:col-span-5">
            <CardContent className="grid h-full gap-space-md p-space-md">
              <div className="flex items-center justify-between border-b border-border pb-space-sm font-mono text-mono-code uppercase text-on-surface-variant"><span>{"{ PORTRAIT // ARCHIVE_2025 }"}</span><span className="text-accent">● LIVE</span></div>
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-space-sm">
                <span aria-hidden="true" className="font-headline text-headline-xl text-outline-variant">{"{"}</span>
                <div className="relative aspect-[4/5] overflow-clip bg-surface-container-highest">
                  <Image
                    alt={t("Retrato en blanco y negro de un desarrollador fullstack en un estudio")}
                    className="object-cover grayscale contrast-125"
                    fetchPriority="low"
                    fill
                    loading="eager"
                    sizes="(min-width: 1024px) 28vw, 80vw"
                    src="/assets/landing/Retrato.png"
                  />
                  <span className="absolute inset-be-space-sm start-space-sm bg-background/85 px-space-sm py-space-xs font-mono text-mono-code text-primary">JMMC // FULLSTACK</span>
                </div>
                <span aria-hidden="true" className="font-headline text-headline-xl text-outline-variant">{"}"}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-space-sm font-mono text-mono-code uppercase text-on-surface-variant"><span>HASH: 8F92-C1A0-77B4</span><span className="text-accent">✦ ENCRYPTED SIGNATURE</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function DemosSection() {
  const locale = useLocale();
  const t = usePublicCopy();
  const section = landingSections.demos;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface-container-lowest px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SectionHeader action={<Link className="font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant transition-colors hover:text-primary" href={localePath("/es/demos", locale)}>{t("{ ABRIR REGISTRO COMPLETO → }")}</Link>} section={section} />
        <LandingDemos />
      </div>
    </section>
  );
}

function SkillsSection() {
  const section = landingSections.skills;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl max-md:grid-cols-1">
        <SectionHeader aside="{ 03 / MATRIX / ACTIVE SIGNALS }" section={section} />
        <LandingCapabilities />
      </div>
    </section>
  );
}

function TrajectorySection() {
  const t = usePublicCopy();
  const section = landingSections.trayectoria;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface-container-lowest px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SectionHeader aside="{ INVERSE REGISTER / 08/2018 — NOW }" section={section} />
        <LandingTrajectory entries={timeline.map((entry) => ({ ...entry, period: t(entry.period), detail: t(entry.detail) }))} />
      </div>
    </section>
  );
}

function ProjectsSection() {
  const t = usePublicCopy();
  const section = landingSections.proyectos;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SectionHeader aside="{ ARCHIVE / PRODUCT SURFACES }" section={section} />
        <LandingProjects projects={projects.map((project) => ({ ...project, description: t(project.description) }))} />
        <LandingCases />
      </div>
    </section>
  );
}

function ServicesSection() {
  const t = usePublicCopy();
  const section = landingSections.servicios;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface-container-lowest px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SectionHeader aside="{ CONTRACTS / CLEAR SCOPE / REAL DELIVERY }" section={section} />
        <LandingServices services={services.map((service) => ({ ...service, title: t(service.title), description: t(service.description) }))} />
      </div>
    </section>
  );
}

function BlogSection({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = useLocale();
  const t = usePublicCopy();
  const section = landingSections.blog;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SectionHeader action={<Link className="font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant transition-colors hover:text-accent" href={localePath("/es/blog/editor", locale)}>{t("{ ACCESO MIEMBROS [✦] }")}</Link>} section={section} />
        {children}
      </div>
    </section>
  );
}

function ContactSection() {
  const t = usePublicCopy();
  const section = landingSections.contacto;

  return (
    <section aria-labelledby={`${section.id}-title`} className="border-b border-border bg-surface-container-lowest px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop" id={section.id}>
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <header className="mx-auto grid max-w-4xl gap-space-md text-center">
          <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent-text">{`[ SECTION // ${section.index} // ${t("TRANSMISIÓN DIRECTA")} ]`}</p>
          <h2 className="font-headline text-headline-xl-mobile uppercase leading-none tracking-[-0.02em] text-primary lg:text-display-hero" id={`${section.id}-title`}>{`{ ${t(section.title)} }`}</h2>
          <p className="text-body-lg text-on-surface-variant">{t("Disponible para liderazgo de arquitectura técnica, auditorías de rendimiento crítico y contratos de ingeniería avanzada.")}</p>
        </header>

        <div className="mx-auto grid w-full max-w-5xl items-start gap-gutter-desktop lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-space-xl bg-surface-container p-space-lg lg:col-span-5">
            <div>
              <div className="mb-space-lg border-b border-border pb-space-sm font-mono text-mono-code text-accent">{`{ ${t("TELEMETRÍA DE CONTACTO")} }`}</div>
              <div className="grid gap-space-lg font-mono text-mono-code">
                <div>
                  <p className="text-[0.6875rem] uppercase text-on-surface-variant">Direct dispatch:</p>
                  <a className="break-all font-headline text-headline-md text-primary transition-colors hover:text-accent" href="mailto:hola@jmmcdevsign.com">hola@jmmcdevsign.com</a>
                </div>
                <div>
                  <p className="text-[0.6875rem] uppercase text-on-surface-variant">{t("Localización / horario:")}</p>
                  <p className="text-body-md text-secondary">{t("Madrid, España // local")}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] uppercase text-on-surface-variant">{t("Respuesta promedio:")}</p>
                  <p className="text-body-md text-secondary">{t("< 48 HORAS EN DÍAS HÁBILES")}</p>
                </div>
              </div>
            </div>
            <div className="border-t border-border pt-space-md">
              <p className="mb-space-sm font-mono text-mono-code text-on-surface-variant">{t("[ REDES SIN RUIDO ]")}</p>
              <div className="flex flex-wrap gap-space-sm font-mono text-mono-code">
                <a className="bg-surface-container-high px-space-sm py-space-xs text-on-surface transition-colors hover:bg-surface-container-highest hover:text-primary" href="https://github.com/jmmolins87" rel="noreferrer" target="_blank">[ GITHUB ]</a>
                <a className="cursor-pointer bg-surface-container-high px-space-sm py-space-xs text-on-surface transition-colors hover:bg-surface-container-highest hover:text-primary" href="https://www.linkedin.com/in/juanma-molins-cortes" rel="noreferrer" target="_blank">[ LINKEDIN ]</a>
              </div>
            </div>
          </div>

          <div className="bg-surface-container p-space-lg md:p-space-xl lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  const t = usePublicCopy();
  return (
    <footer className="bg-surface px-margin py-space-lg sm:px-margin-tablet lg:px-margin-desktop">
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] items-center gap-space-md text-center font-mono text-mono-code uppercase tracking-[0.12em] text-on-surface-variant sm:grid-cols-[1fr_auto_1fr] sm:text-start">
        <span>{t("JMMC / entorno editorial brutalista")}</span>
        <span className="sm:justify-self-center">{"{ STATUS: ALL SYSTEMS OPERATIONAL ✦ }"}</span>
        <a className="transition-colors hover:text-primary sm:justify-self-end" href="mailto:hola@jmmcdevsign.com">hola@jmmcdevsign.com</a>
      </div>
      <LegalLinks className="mt-space-md justify-center sm:justify-start" />
    </footer>
  );
}

export function LandingBlogArchiveFallback() {
  const t = usePublicCopy();
  return <LoadingState label={t("Cargando publicaciones…")} />;
}

export function LandingPage({ blog }: Readonly<{ blog: React.ReactNode }>) {
  return (
    <main>
      <LandingHeroTransition hero={<HeroSection />} presentation={<PresentationSection />} presentationId={landingSections.presentacion.id} />
      <DemosSection />
      <SkillsSection />
      <TrajectorySection />
      <ProjectsSection />
      <ServicesSection />
      <BlogSection>{blog}</BlogSection>
      <ContactSection />
      <LandingFooter />
    </main>
  );
}
