import { create } from "zustand";
import type { Phase, Quality } from "@/types/game";
import { projects } from "@/data/projects";
import { sound } from "@/lib/audio";
import type { Capabilities } from "@/lib/capabilities";
import { clearArrows, resetPlayer, runtime } from "@/lib/runtime";

export const ABOUT_STEPS = 4;
const DISCOVERED_KEY = "portf-discovered-v1";

function loadDiscovered(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DISCOVERED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const ids = new Set(projects.map((p) => p.id));
    return parsed.filter((id): id is string => typeof id === "string" && ids.has(id));
  } catch {
    return [];
  }
}

function saveDiscovered(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DISCOVERED_KEY, JSON.stringify(ids));
  } catch {
    /* private mode / quota */
  }
}

interface GameState {
  phase: Phase;
  /** Where to go when the contact scene is closed. */
  contactReturn: Phase;
  sceneReady: boolean;
  webgl: boolean | null;
  isTouch: boolean;
  reducedMotion: boolean;
  weakGpu: boolean;
  force2D: boolean;
  quality: Quality;

  aboutStep: number;
  discovered: string[];
  activeProjectId: string | null;
  /** Target the player is aiming at or standing next to. */
  focusTargetId: string | null;
  nearShrine: boolean;
  lastDiscovery: { id: string; at: number } | null;

  pointerLocked: boolean;
  paused: boolean;
  /** True while the rotate-phone gate (or similar) blocks touch input. */
  inputBlocked: boolean;
  soundEnabled: boolean;
  showControls: boolean;

  setCapabilities: (c: Capabilities) => void;
  setSceneReady: () => void;
  setInputBlocked: (v: boolean) => void;
  setPhase: (p: Phase) => void;
  enterWorld: () => void;
  viewPortfolio: () => void;
  setAboutStep: (s: number) => void;
  startExploring: () => void;
  exitToPortfolio: () => void;
  openProject: (id: string) => void;
  closeProject: () => void;
  registerHit: (id: string) => boolean;
  setFocusTarget: (id: string | null) => void;
  setNearShrine: (v: boolean) => void;
  openContact: () => void;
  closeContact: () => void;
  setPointerLocked: (v: boolean) => void;
  setPaused: (v: boolean) => void;
  toggleSound: () => void;
  setShowControls: (v: boolean) => void;
}

export const useGameStore = create<GameState>()((set, get) => ({
  phase: "loading",
  contactReturn: "intro",
  sceneReady: false,
  webgl: null,
  isTouch: false,
  reducedMotion: false,
  weakGpu: false,
  force2D: false,
  quality: "high",

  aboutStep: 0,
  discovered: [],
  activeProjectId: null,
  focusTargetId: null,
  nearShrine: false,
  lastDiscovery: null,

  pointerLocked: false,
  paused: false,
  inputBlocked: false,
  soundEnabled: true,
  showControls: true,

  setCapabilities: ({ webgl, isTouch, reducedMotion, weakGpu, force2D }) => {
    const discovered = loadDiscovered();
    const skipWorld = !webgl || force2D;
    set({
      webgl,
      isTouch,
      reducedMotion,
      weakGpu,
      force2D,
      discovered,
      quality: force2D || isTouch || weakGpu || (navigator.hardwareConcurrency ?? 8) <= 4 ? "low" : "high",
      // Intro shell can paint immediately — 3D mounts only when entering the world.
      phase: get().phase === "loading" ? "intro" : get().phase,
      sceneReady: skipWorld ? true : get().sceneReady,
    });
  },

  setSceneReady: () => {
    if (get().sceneReady) return;
    set({ sceneReady: true, phase: get().phase === "loading" ? "intro" : get().phase });
  },

  setInputBlocked: (inputBlocked) => {
    if (get().inputBlocked === inputBlocked) return;
    set({ inputBlocked });
  },

  setPhase: (phase) => set({ phase }),

  enterWorld: () => {
    sound.init();
    sound.playUi("open");
    if (get().force2D || get().webgl === false) {
      set({ phase: "gallery", activeProjectId: null });
      return;
    }
    set({ phase: "about", aboutStep: 0, activeProjectId: null });
  },

  viewPortfolio: () => {
    sound.init();
    sound.playUi("click");
    set({ phase: "gallery", activeProjectId: null });
  },

  setAboutStep: (s) => set({ aboutStep: Math.max(0, Math.min(ABOUT_STEPS - 1, s)) }),

  startExploring: () => {
    sound.init();
    sound.playUi("open");
    if (get().force2D || get().webgl === false) {
      set({ phase: "gallery", paused: false, activeProjectId: null });
      return;
    }
    resetPlayer();
    set({ phase: "entering", paused: false, activeProjectId: null, lastDiscovery: null });
  },

  exitToPortfolio: () => {
    if (document.pointerLockElement) document.exitPointerLock();
    clearArrows();
    const skipWorld = get().force2D || get().webgl === false;
    set({
      phase: "gallery",
      paused: false,
      activeProjectId: null,
      focusTargetId: null,
      // Drop the live world so re-entry remounts cleanly; intro/gallery stay light.
      sceneReady: skipWorld,
    });
  },

  openProject: (id) => {
    if (document.pointerLockElement) document.exitPointerLock();
    sound.playUi("open");
    set({ activeProjectId: id });
  },

  closeProject: () => set({ activeProjectId: null }),

  registerHit: (id) => {
    const { discovered } = get();
    if (discovered.includes(id)) return false;
    const next = [...discovered, id];
    saveDiscovered(next);
    runtime.hud.discoveryFlashAt = performance.now();
    set({ discovered: next, lastDiscovery: { id, at: performance.now() } });
    return true;
  },

  setFocusTarget: (id) => {
    if (get().focusTargetId !== id) set({ focusTargetId: id });
  },

  setNearShrine: (v) => {
    if (get().nearShrine !== v) set({ nearShrine: v });
  },

  openContact: () => {
    const { phase } = get();
    if (phase === "contact") return;
    if (document.pointerLockElement) document.exitPointerLock();
    sound.init();
    sound.playUi("open");
    set({
      // Resume FPS directly — don't replay the enter cinematic every shrine visit.
      contactReturn: phase === "game" || phase === "entering" ? "game" : phase,
      phase: "contact",
      activeProjectId: null,
      paused: false,
    });
  },

  closeContact: () => {
    sound.playUi("click");
    set({ phase: get().contactReturn, paused: false });
  },

  setPointerLocked: (v) => {
    // Unlocking the pointer must NOT slam a dark pause overlay over the world —
    // that read as "broken textures / black cover". Only Esc / pause button pauses.
    set({ pointerLocked: v, paused: v ? false : get().paused });
  },

  setPaused: (paused) => {
    if (paused && document.pointerLockElement) document.exitPointerLock();
    if (paused) {
      // Drop draw / movement so a pause mid-shot can't fire after resume.
      runtime.input.drawHeld = false;
      runtime.input.stickX = 0;
      runtime.input.stickY = 0;
      runtime.input.lookX = 0;
      runtime.input.lookY = 0;
      runtime.input.keys.clear();
      runtime.bow.draw = 0;
    }
    set({ paused });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    sound.setEnabled(next);
    set({ soundEnabled: next });
  },

  setShowControls: (showControls) => set({ showControls }),
}));

export const totalProjects = projects.length;
