"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { experience, stats } from "@/data/experience";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skills } from "@/data/skills";
import { useGameStore } from "@/store/gameStore";
import { Diamond, EASE_OUT, Eyebrow, GameButton, GameLink, Icons } from "./primitives";
import { TopBar } from "./TopBar";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const reveal = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE_OUT } },
};

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={reveal}
      className={`mx-auto w-full max-w-6xl px-6 sm:px-12 ${className}`}
    >
      {children}
    </motion.section>
  );
}

export function ProjectGallery() {
  const webgl = useGameStore((s) => s.webgl);
  const force2D = useGameStore((s) => s.force2D);
  const canEnterWorld = webgl === true && !force2D;
  const openProject = useGameStore((s) => s.openProject);
  const enterWorld = useGameStore((s) => s.enterWorld);
  const discovered = useGameStore((s) => s.discovered);

  return (
    <motion.div
      className="fixed inset-0 z-20"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.8 } }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-forest-950/85 to-forest-950/95 backdrop-blur-[2px]" />
      <TopBar onBack={canEnterWorld ? () => useGameStore.getState().setPhase("intro") : undefined} />

      <div className="scrollbar-thin relative h-full overflow-y-auto pb-24 pt-28">
        <Section>
          <Eyebrow>Portfolio</Eyebrow>
          <h1 className="mt-5 font-display text-4xl tracking-[0.04em] text-mist-50 text-glow sm:text-6xl">{profile.name}</h1>
          <p className="mt-3 font-serif text-2xl italic text-gold-300">{profile.title}</p>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-mist-300">{profile.summary}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            {canEnterWorld && (
              <GameButton onClick={enterWorld}>
                Enter the world
                {Icons.arrowRight}
              </GameButton>
            )}
            <GameLink variant="ghost" href={`mailto:${profile.email}`}>
              {Icons.mail}
              Get in touch
            </GameLink>
          </div>
          <div className="mt-12 grid max-w-xl grid-cols-3 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="border-l border-gold-400/30 pl-4">
                <div className="font-display text-3xl text-gold-300">{s.value}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-mist-500">{s.label}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section className="mt-24">
          <div className="flex items-end justify-between gap-6">
            <div>
              <Eyebrow>Selected work</Eyebrow>
              <h2 className="mt-4 font-display text-3xl tracking-[0.05em] text-mist-50">Projects</h2>
            </div>
            <span className="font-display text-xs tracking-[0.3em] text-mist-500">{projects.length} entries</span>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {projects.map((p, i) => (
              <motion.button
                key={p.id}
                onClick={() => openProject(p.id)}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.3 }}
                className="group panel relative overflow-hidden text-left"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image
                    src={p.images[0]?.src ?? ""}
                    alt={p.images[0]?.alt ?? p.title}
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    unoptimized
                    className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <div className="absolute left-5 top-4 font-display text-xs tracking-[0.4em] text-gold-300">
                    {NUMERALS[i] ?? i + 1}
                  </div>
                  <div className="absolute left-4 bottom-4 flex gap-2">
                    {p.githubUrl && !p.liveUrl && (
                      <span className="border border-mist-100/25 bg-black/55 px-2 py-1 text-[10px] uppercase tracking-[0.25em] text-mist-100">
                        GitHub
                      </span>
                    )}
                    {p.liveUrl && (
                      <span className="border border-mist-100/25 bg-black/55 px-2 py-1 text-[10px] uppercase tracking-[0.25em] text-mist-100">
                        Live
                      </span>
                    )}
                  </div>
                  {discovered.includes(p.id) && (
                    <div className="absolute right-4 top-4 flex items-center gap-1.5 border border-gold-400/40 bg-black/50 px-2 py-1 text-[10px] uppercase tracking-[0.25em] text-gold-300">
                      {Icons.check} Discovered
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-xl tracking-[0.05em] text-mist-50">{p.title}</h3>
                    <span className="text-xs text-mist-500">{p.year}</span>
                  </div>
                  <p className="mt-1 font-serif text-lg italic text-gold-300/90">{p.tagline}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.technologies.slice(0, 5).map((t) => (
                      <span key={t} className="border border-mist-100/10 px-2 py-0.5 text-[11px] text-mist-300">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-mist-500 transition-colors group-hover:text-gold-300">
                    {p.githubUrl && !p.liveUrl ? "Open repository" : "View project"} {Icons.arrowRight}
                  </div>
                </div>
                <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 transition-transform duration-700 group-hover:scale-x-100" style={{ background: p.accent }} />
              </motion.button>
            ))}
          </div>
        </Section>

        <Section className="mt-24 grid gap-14 lg:grid-cols-2">
          <div>
            <Eyebrow>Toolkit</Eyebrow>
            <h2 className="mt-4 font-display text-3xl tracking-[0.05em] text-mist-50">Skills</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {skills.map((s) => (
                <div key={s.name}>
                  <div className="flex items-center gap-2 font-display text-[15px] tracking-[0.05em] text-mist-50">
                    <Diamond /> {s.name}
                  </div>
                  <div className="mt-0.5 pl-3.5 text-xs text-mist-500">{s.note}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <Eyebrow>Path</Eyebrow>
            <h2 className="mt-4 font-display text-3xl tracking-[0.05em] text-mist-50">Experience</h2>
            <ol className="mt-8 space-y-6 border-l border-gold-400/20 pl-6">
              {experience.map((e) => (
                <li key={`${e.company}-${e.period}`} className="relative">
                  <span className="absolute -left-[29px] top-1.5 h-2 w-2 rotate-45 border border-gold-400 bg-forest-900" />
                  <div className="text-[11px] uppercase tracking-[0.3em] text-gold-400/80">{e.period}</div>
                  <div className="mt-1 font-display text-lg text-mist-50">{e.role}</div>
                  <div className="font-serif italic text-mist-300">{e.company}</div>
                  <p className="mt-1.5 text-sm leading-relaxed text-mist-300/90">{e.summary}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 border-t border-gold-400/20 pt-6">
              <div className="text-[10px] uppercase tracking-[0.35em] text-mist-500">Education</div>
              <div className="mt-2 font-display text-lg text-mist-50">{profile.education.degree}</div>
              <div className="font-serif italic text-mist-300">{profile.education.school}</div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.3em] text-gold-400/80">{profile.education.period}</div>
              <div className="mt-4 flex flex-wrap gap-3">
                {profile.languages.map((l) => (
                  <span key={l.name} className="border border-mist-100/10 px-3 py-1 text-[12px] text-mist-300">
                    {l.name} · {l.level}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section className="mt-28 text-center">
          <div className="gold-rule mx-auto max-w-md" />
          <h2 className="mt-10 font-display text-3xl tracking-[0.05em] text-mist-50 sm:text-5xl">Let&apos;s build something together</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <GameLink href={`mailto:${profile.email}`}>
              {Icons.mail} {profile.email}
            </GameLink>
            <GameLink variant="ghost" href={profile.linkedin} target="_blank" rel="noreferrer">
              {Icons.linkedin} LinkedIn
            </GameLink>
            <GameLink variant="ghost" href={profile.cvUrl} download>
              {Icons.download} Download CV
            </GameLink>
          </div>
        </Section>
      </div>
    </motion.div>
  );
}
