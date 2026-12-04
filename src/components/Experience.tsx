"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig } from "motion/react";
import { useEffect } from "react";
import { useGameControls } from "@/hooks/useGameControls";
import { detectCapabilities } from "@/lib/capabilities";
import { useGameStore } from "@/store/gameStore";
import { LoadingScreen } from "./ui/LoadingScreen";
import { IntroScreen } from "./ui/IntroScreen";
import { CinematicFrame } from "./ui/CinematicFrame";

function ensureCapabilities() {
  if (typeof window === "undefined") return;
  if (useGameStore.getState().webgl !== null) return;
  useGameStore.getState().setCapabilities(detectCapabilities());
}

const GameCanvas = dynamic(() => import("./game/GameCanvas"), { ssr: false });
const TouchControls = dynamic(() => import("./ui/TouchControls").then((m) => m.TouchControls), {
  ssr: false,
});
const AboutPanel = dynamic(() => import("./ui/AboutPanel").then((m) => m.AboutPanel), { ssr: false });
const ProjectGallery = dynamic(() => import("./ui/ProjectGallery").then((m) => m.ProjectGallery), {
  ssr: false,
});
const ContactPanel = dynamic(() => import("./ui/ContactPanel").then((m) => m.ContactPanel), {
  ssr: false,
});
const GameHUD = dynamic(() => import("./ui/GameHUD").then((m) => m.GameHUD), { ssr: false });
const PauseMenu = dynamic(() => import("./ui/PauseMenu").then((m) => m.PauseMenu), { ssr: false });
const ProjectModal = dynamic(() => import("./ui/ProjectModal").then((m) => m.ProjectModal), {
  ssr: false,
});
const ClickToPlay = dynamic(() => import("./ui/ClickToPlay").then((m) => m.ClickToPlay), {
  ssr: false,
});
const RotatePhoneGate = dynamic(() => import("./ui/RotatePhoneGate").then((m) => m.RotatePhoneGate), {
  ssr: false,
});

const WORLD_PHASES = new Set(["about", "entering", "game"]);

export function Experience() {
  ensureCapabilities();

  const webgl = useGameStore((s) => s.webgl);
  const force2D = useGameStore((s) => s.force2D);
  const phase = useGameStore((s) => s.phase);
  const sceneReady = useGameStore((s) => s.sceneReady);
  const isTouch = useGameStore((s) => s.isTouch);
  const paused = useGameStore((s) => s.paused);
  const inputBlocked = useGameStore((s) => s.inputBlocked);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const use3D = webgl === true && !force2D;
  const inWorld = WORLD_PHASES.has(phase);
  const mountCanvas = use3D && inWorld;

  // Prefetch the 3D chunk on hover intent only — keeps first paint light for Lighthouse.
  useEffect(() => {
    if (!use3D || inWorld) return;
    const warm = () => {
      void import("./game/GameCanvas");
    };
    window.addEventListener("pointerdown", warm, { once: true, passive: true });
    const t = window.setTimeout(warm, 6000);
    return () => {
      window.removeEventListener("pointerdown", warm);
      window.clearTimeout(t);
    };
  }, [use3D, inWorld]);

  // If the R3F canvas never signals ready, fall back to the 2D gallery.
  useEffect(() => {
    if (!mountCanvas) return;
    const id = window.setTimeout(() => {
      const s = useGameStore.getState();
      if (s.sceneReady) return;
      s.setCapabilities({
        webgl: s.webgl ?? false,
        isTouch: s.isTouch,
        reducedMotion: s.reducedMotion,
        weakGpu: true,
        force2D: true,
      });
    }, 12000);
    return () => window.clearTimeout(id);
  }, [mountCanvas]);

  useGameControls();

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
      {mountCanvas && <GameCanvas />}
      {(!mountCanvas || !sceneReady) && webgl !== null && <StaticBackdrop />}

      <CinematicFrame />

      <AnimatePresence mode="wait">
        {phase === "intro" && <IntroScreen key="intro" />}
        {phase === "about" && <AboutPanel key="about" />}
        {phase === "gallery" && <ProjectGallery key="gallery" />}
        {phase === "contact" && <ContactPanel key="contact" />}
      </AnimatePresence>

      <AnimatePresence>{phase === "game" && <GameHUD key="hud" />}</AnimatePresence>
      {phase === "game" && isTouch && !activeProjectId && !paused && !inputBlocked && (
        <TouchControls />
      )}
      <RotatePhoneGate />
      <ClickToPlay />
      <PauseMenu />
      <ProjectModal />
      <LoadingScreen />
    </MotionConfig>
  );
}

/** Painted fallback when WebGL / 3D world is unavailable or still mounting. */
function StaticBackdrop() {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,#5b4a2c_0%,#1d2a21_35%,#070b08_75%)]">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(100deg,transparent_0_80px,rgba(0,0,0,0.25)_80px_120px)] opacity-60" />
    </div>
  );
}
