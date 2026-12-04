# Immersive 3D Developer Portfolio

A cinematic first-person archery experience that doubles as a developer portfolio. Visitors explore a dark-fantasy forest clearing, shoot project targets with a bow, and unlock project showcases — or browse the same work through a traditional gallery.

## Stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript**
- **Three.js** · **React Three Fiber** · **Drei** · **postprocessing**
- **Motion** (DOM transitions) · **GSAP** (cinematic camera)
- **Zustand** · **Tailwind CSS 4**

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build && npm start   # production
```

## Experience flow

1. **Loading** — procedural world boots behind a branded loader
2. **Intro** — cinematic flythrough + name / headline / CTAs
3. **About** — progressive 4-step profile (journey, skills, craft)
4. **Gameplay** — first-person WASD + mouse look, hold-to-draw archery
5. **Project showcase** — cinematic overlay when a target is hit
6. **Contact shrine** — north of the clearing (press **E** when near)
7. **Gallery** — non-game portfolio browse (also the mobile / no-WebGL path)

### Desktop controls

| Input | Action |
| --- | --- |
| WASD / Arrows | Move |
| Mouse | Look (pointer lock) |
| Hold LMB | Draw bow |
| Release LMB | Shoot |
| Shift | Sprint |
| E | Read shrine (contact) |
| H | Toggle controls guide |
| M | Mute / unmute |
| Esc | Pause (releases pointer lock) |

Touch devices get virtual joysticks + a simplified path; the gallery is always available via **View portfolio**.

## Customize your content

All personal content lives in `src/data/` — edit these without touching gameplay:

| File | Purpose |
| --- | --- |
| `src/data/profile.ts` | Name, title, bio, email, LinkedIn, GitHub, CV path |
| `src/data/projects.ts` | Projects (targets are placed automatically) |
| `src/data/skills.ts` | Skill runestones / About arsenal |
| `src/data/experience.ts` | Timeline, expertise, stats |

### Adding a project

1. Drop preview images into `public/projects/`
2. Append an entry to `projects` in `src/data/projects.ts`
3. Pick a `target.variant`: `wooden` · `runic` · `portal` · `crystal` · `shield`
4. Optionally set `target.position: [x, z]` — otherwise slots are assigned automatically

Replace `public/cv.pdf` and update contact URLs in `profile.ts`.

## Architecture

```
src/
  app/                 # Next.js entry (layout, page, theme)
  components/
    Experience.tsx     # Scene orchestrator + UI shell
    game/              # R3F world, player, bow, targets, FX
    ui/                # Intro, HUD, modals, gallery, touch
  data/                # Editable content
  hooks/               # Controls, bow, arrow physics
  lib/                 # Audio, world math, materials, runtime
  store/gameStore.ts   # Phase machine + discovery state
  types/
```

Heavy 3D is lazy-loaded via `next/dynamic` (`ssr: false`). Mutable sim state lives in `lib/runtime.ts` to avoid React re-renders inside `useFrame`. Shared UI/game phase state uses Zustand.

## Performance notes

- Quality auto-drops on touch / low-core devices; `PerformanceMonitor` adapts DPR
- Instanced trees, grass, arrows; procedural geometry (no external GLBs)
- Soft shadows + post FX only on high quality
- WebGL failure falls back to a painted backdrop + gallery
- `prefers-reduced-motion` short-circuits cinematic timelines
