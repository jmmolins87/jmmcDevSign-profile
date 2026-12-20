"use client";

import { usePublicCopy } from "@/app/lib/use-public-copy";

import { useEffect, useRef, useState } from "react";

import gsap from "gsap";

import { usePrefersReducedMotion } from "@/app/[locale]/_components/use-prefers-reduced-motion";

type Skill = {
  icon: string;
  label: string;
  score: number;
};

type SkillGroup = {
  description: string;
  index: string;
  label: string;
  skills: readonly Skill[];
  stack: string;
};

const skillGroups: readonly SkillGroup[] = [
  {
    description: "Interfaces modernas, accesibles y mantenibles con foco en composición, tipado y sistemas visuales consistentes.",
    index: "01",
    label: "Frontend",
    skills: [
      { icon: "🅰️", label: "Angular", score: 90 },
      { icon: "🔷", label: "TypeScript", score: 90 },
      { icon: "▲", label: "Next.js", score: 90 },
      { icon: "⚛️", label: "React", score: 85 },
      { icon: "🌊", label: "Tailwind", score: 80 },
      { icon: "📝", label: "WordPress", score: 75 },
      { icon: "💲", label: "jQuery", score: 75 },
      { icon: "📖", label: "Storybook", score: 70 },
      { icon: "🧩", label: "Material UI", score: 70 },
      { icon: "🎨", label: "SASS", score: 60 },
    ],
    stack: "ANGULAR / REACT / NEXT.JS",
  },
  {
    description: "Servicios con contratos claros, persistencia fiable y estructuras de backend pensadas para evolucionar sin ruido.",
    index: "02",
    label: "Backend",
    skills: [
      { icon: "💚", label: "Node.js", score: 65 },
      { icon: "🐘", label: "PHP", score: 65 },
      { icon: "🍃", label: "MongoDB Atlas", score: 70 },
      { icon: "◈", label: "GraphQL", score: 60 },
      { icon: "◉", label: "NestJS", score: 55 },
      { icon: "🐘", label: "PostgreSQL", score: 40 },
      { icon: "☕", label: "Spring Boot", score: 30 },
      { icon: "🐍", label: "Python", score: 20 },
    ],
    stack: "NODE / MONGODB / APIS",
  },
  {
    description: "Infraestructura reproducible, entregas automatizadas y operaciones observables para sostener productos en producción.",
    index: "03",
    label: "DevTools",
    skills: [
      { icon: "▲", label: "Vercel", score: 80 },
      { icon: "🔄", label: "CI/CD", score: 65 },
      { icon: "🛡️", label: "reCAPTCHA Enterprise", score: 65 },
      { icon: "🐳", label: "Docker", score: 55 },
    ],
    stack: "VERCEL / DOCKER / DELIVERY",
  },
  {
    description: "IA aplicada a flujos reales: conectar herramientas, reducir trabajo repetitivo y mantener el control sobre cada decisión.",
    index: "04",
    label: "IA y automatizaciones",
    skills: [
      { icon: "✳️", label: "Claude", score: 85 },
      { icon: "🤖", label: "Agentes", score: 80 },
      { icon: "⚡", label: "n8n", score: 80 },
      { icon: "✨", label: "Gemini / OpenAI", score: 75 },
      { icon: "💬", label: "WhatsApp Business", score: 70 },
      { icon: "✉️", label: "Brevo", score: 65 },
    ],
    stack: "CLAUDE / N8N / WHATSAPP",
  },
  {
    description: "Diseño de producto orientado a impacto: research, prototipado y sistemas de diseño que escalan con el desarrollo y reducen retrabajo.",
    index: "05",
    label: "Diseño UX/UI",
    skills: [
      { icon: "🎯", label: "Design Systems", score: 85 },
      { icon: "🖌️", label: "Figma", score: 80 },
      { icon: "🧪", label: "Prototipado", score: 80 },
      { icon: "♿", label: "Accesibilidad WCAG", score: 75 },
      { icon: "🅰️", label: "Adobe Photoshop", score: 75 },
      { icon: "✒️", label: "Adobe Illustrator", score: 70 },
      { icon: "📐", label: "Adobe XD", score: 65 },
    ],
    stack: "FIGMA / ADOBE / DESIGN SYSTEMS",
  },
];

function SkillGroupCard({ group, isVisible, setSkillGroup }: Readonly<{ group: SkillGroup; isVisible: boolean; setSkillGroup: (element: HTMLElement | null, index: string) => void }>) {
  const t = usePublicCopy();
  return (
    <article className="border border-border bg-surface-container p-space-lg" data-skill-group={group.index} ref={(element) => setSkillGroup(element, group.index)}>
      <div className="flex flex-wrap items-start justify-between gap-space-md border-b border-border pb-space-md">
        <div className="max-md:min-w-0 max-md:wrap-anywhere">
          <p className="font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">{group.index} / {group.stack}</p>
          <h3 className="mt-space-sm font-headline text-headline-md uppercase text-primary sm:text-headline-lg">{t(group.label)}</h3>
        </div>
        <span aria-hidden="true" className="font-headline text-headline-xl text-accent">✦</span>
      </div>
      <p className="mt-space-lg text-body-md text-on-surface-variant">{t(group.description)}</p>
      <div className="mt-space-xl grid gap-space-md">
        {group.skills.map((skill) => {
          const label = t(skill.label);
          return (
            <div className="grid gap-space-xs" key={skill.label}>
              <div className="flex items-center justify-between gap-space-md font-mono text-mono-code uppercase text-on-surface-variant">
                <span className="flex min-w-0 items-center gap-space-sm"><span aria-hidden="true" className="text-base normal-case">{skill.icon}</span><span>{label}</span></span>
                <span className="shrink-0 text-accent">{skill.score}%</span>
              </div>
              <div aria-label={`${label}: ${skill.score}%`} aria-valuemax={100} aria-valuemin={0} aria-valuenow={isVisible ? skill.score : 0} className="h-2 border border-border bg-surface-lowest p-px" role="progressbar">
                <span className="block h-full origin-left bg-primary" data-score={skill.score} style={{ width: "0%" }} />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export function LandingCapabilities() {
  const scope = useRef<HTMLDivElement>(null);
  const skillGroupsRef = useRef<Array<HTMLElement | null>>([]);
  const [visibleGroups, setVisibleGroups] = useState<ReadonlySet<string>>(new Set());
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const root = scope.current;
    if (!root) {
      return;
    }

    const groups = skillGroupsRef.current.filter((group): group is HTMLElement => group !== null);
    const getBars = (group: HTMLElement) => Array.from(group.querySelectorAll<HTMLSpanElement>("[data-score]"));
    const resetGroup = (group: HTMLElement) => {
      const bars = getBars(group);
      gsap.killTweensOf(bars);
      gsap.set(bars, { width: "0%" });
    };
    const fillGroup = (group: HTMLElement) => {
      const bars = getBars(group);
      if (prefersReducedMotion) {
        gsap.set(bars, { width: (index, target) => `${target.dataset.score ?? 0}%` });
        return;
      }

      gsap.fromTo(
        bars,
        { width: "0%" },
        {
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.045,
          width: (index, target) => `${target.dataset.score ?? 0}%`,
        },
      );
    };

    groups.forEach(resetGroup);

    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        const group = entry.target as HTMLElement;
        const groupIndex = group.dataset.skillGroup;
        if (!groupIndex) return;

        setVisibleGroups((current) => {
          const next = new Set(current);
          if (entry.isIntersecting) {
            next.add(groupIndex);
            fillGroup(group);
          } else {
            next.delete(groupIndex);
            resetGroup(group);
          }
          return next;
        });
      }),
      { threshold: 0.2 },
    );

    groups.forEach((group) => observer.observe(group));
    return () => {
      observer.disconnect();
      groups.forEach((group) => gsap.killTweensOf(getBars(group)));
    };
  }, [prefersReducedMotion]);

  const setSkillGroup = (element: HTMLElement | null, index: string) => {
    skillGroupsRef.current[Number(index) - 1] = element;
  };

  return (
    <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2" ref={scope}>
      {skillGroups.map((group) => <SkillGroupCard group={group} isVisible={visibleGroups.has(group.index)} key={group.index} setSkillGroup={setSkillGroup} />)}
    </div>
  );
}
